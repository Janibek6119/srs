import argon2 from "argon2";
import { createHash, timingSafeEqual } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import type { H3Event } from "h3";
import { db } from "~~/prisma/db";
import { MODELS } from "~~/shared/models";
import { RpcErrorCode, RpcHandlerError } from "~~/shared/schema";
import { v7 as uuidv7 } from "uuid";
import { AUTH_COOKIE } from "~~/shared/constants";

export const ComfyAuth = {
  JWT_SECRET: (() => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
    return new TextEncoder().encode(secret);
  })(),
  AUTH_COOKIE,
  JWT_ROTATION_SECONDS: (() => {
    const raw = Number(process.env.JWT_ROTATION_SECONDS ?? 3600);
    if (!Number.isFinite(raw) || raw <= 0) return 3600;
    return Math.floor(raw);
  })(),
  COOKIE_LIFESPAN_SECONDS: (() => {
    const _30Days = 30 * 24 * 60 * 60;
    const raw = Number(process.env.JWT_LIFESPAN_SECONDS ?? _30Days);
    if (!Number.isFinite(raw) || raw <= 0) return _30Days;
    return Math.floor(raw);
  })(),
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
  JWT_ROTATED_GRACE_PERIOD_MS: 5000,
  _sidQueues: new Map<string, AsyncQueue>(),
  sidQueue<T>(sessionId: string, asyncfn: () => Promise<T>): Promise<T> {
    if (!this._sidQueues.has(sessionId))
      this._sidQueues.set(sessionId, new AsyncQueue(() => this._sidQueues.delete(sessionId)));
    return this._sidQueues.get(sessionId)!.call(asyncfn);
  },
  _indulgeExpired: {
    // 5-sec grace period for any expired cookies to be counted as their reincarnations
    // session id : [timestamp of reincarnation, new token]
    _recentlyRotated: new Map<string, { when: number; into: string }>(),
    cleanup() {
      const _oldestAllowed = Date.now() - ComfyAuth.JWT_ROTATED_GRACE_PERIOD_MS;
      for (const [sessionId, { when }] of this._recentlyRotated)
        if (when < _oldestAllowed) this._recentlyRotated.delete(sessionId);
    },
    tryIndulge(sessionId: string): null | string {
      const _oldestAllowed = Date.now() - ComfyAuth.JWT_ROTATED_GRACE_PERIOD_MS;
      const canIndulge = this._recentlyRotated.get(sessionId);
      if (!canIndulge || canIndulge.when < _oldestAllowed) return null;
      return canIndulge.into;
    },
    remember(sessionId: string, token: string) {
      this._recentlyRotated.set(sessionId, { when: Date.now(), into: token });
    },
  },
  async hashPassword(password: string): Promise<string> {
    return await argon2.hash(password);
  },
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await argon2.verify(hash, password);
  },
  async mintSessionToken(sid: string, sub: string): Promise<string> {
    const exp = Math.floor(Date.now() / 1000) + this.JWT_ROTATION_SECONDS;
    const token = await new SignJWT({ sid, sub })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(exp)
      .sign(this.JWT_SECRET);
    return token;
  },
  async readSessionToken(token: string): Promise<{ sid: string; exp: number; sub: string; expired: boolean } | null> {
    try {
      const { payload } = await jwtVerify(token, this.JWT_SECRET, { algorithms: ["HS256"] });
      if (typeof payload.sid !== "string" || typeof payload.sub !== "string" || typeof payload.exp !== "number")
        return null;
      return { sid: payload.sid, exp: payload.exp, sub: payload.sub, expired: false };
    } catch (error) {
      if (
        error instanceof errors.JWTExpired &&
        typeof error.payload?.sid === "string" &&
        typeof error.payload.sub === "string" &&
        typeof error.payload.exp === "number"
      )
        return { sid: error.payload.sid, exp: error.payload.exp, sub: error.payload.sub, expired: true };
      return null;
    }
  },
  async getSessionToken(event: H3Event) {
    const token = this.getCookie(event);
    if (!token) return null;
    return await this.readSessionToken(token);
  },
  setCookie(event: H3Event, token: string) {
    setCookie(event, this.AUTH_COOKIE, token, {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax" as const,
      maxAge: this.COOKIE_LIFESPAN_SECONDS,
      path: "/",
      domain: this.COOKIE_DOMAIN,
    });
  },
  deleteCookie(event: H3Event) {
    deleteCookie(event, this.AUTH_COOKIE, {
      path: "/",
      domain: this.COOKIE_DOMAIN,
    });
  },
  getCookie(event: H3Event) {
    return getCookie(event, this.AUTH_COOKIE);
  },
  hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  },
  tokenHashesMatch(storedHex: string, presentedToken: string): boolean {
    const actual = this.hashToken(presentedToken);
    const left = Buffer.from(storedHex);
    const right = Buffer.from(actual);
    return left.length === right.length && timingSafeEqual(left, right);
  },
  async tryAuthenticate(event: H3Event): Promise<InstanceType<typeof MODELS.User.DEEP> | null> {
    const _now_seconds = Date.now() / 1000;
    const token = this.getCookie(event);
    if (!token) return null; // Just no cookie. Peace.
    const claims = await this.readSessionToken(token);
    if (!claims) return null; // Just invalid cookie. Misfortunes happen. Peace.

    const [session, userDeep] = await Promise.all([
      db.orm.public.Session.first({ id: claims.sid }),
      db.orm.public.User.include("sessions").first({ id: claims.sub }),
    ]);
    if (!session) return null; // We signed jwt, but session deleted from db. Might happen. Peace.
    if (!userDeep) throw TypeError("DB_INTEGRITY_VIOLATION"); // Session exists but user doesnt? Constraint violation.
    const sessionBoundToCurrentToken = this.tokenHashesMatch(session.tokenHash, token);

    if (!claims.expired) {
      // below: jwt not expired but session.tokenHash is new? No way.
      if (!sessionBoundToCurrentToken) throw Error("JWT_EXPIRATION_ANACHRONISM");
      this.setCookie(event, token); // just postpone the cookie's expiration
    } else {
      // below: Jwt must rotate but is TOO old. (Browser must've deleted it btw!). Peace.
      if (_now_seconds > claims.exp + this.COOKIE_LIFESPAN_SECONDS) return null;
      await this.sidQueue(session.id, async () => {
        const tokenMintedRecently = this._indulgeExpired.tryIndulge(session.id);
        if (tokenMintedRecently) {
          // below: jwt rotated just recently, but session bound to current token? Impossible, race.
          if (sessionBoundToCurrentToken) throw Error("JWT_EXPIRATION_RACE");
          // below: jwt rotated just recently, but session bound to neither current nor newer token? Impossible.
          if (!this.tokenHashesMatch(session.tokenHash, tokenMintedRecently)) throw Error("JWT_SESSION_TOKEN_MISMATCH");
          // Just repeat the set-cookie because why not ...
          this.setCookie(event, tokenMintedRecently);
        } else {
          const mintedToken = await this.mintSessionToken(claims.sid, claims.sub);
          const updated = await db.orm.public.Session.where({ id: claims.sid }).update({
            tokenHash: this.hashToken(mintedToken),
          });
          if (!updated) throw TypeError("DB_INTEGRITY_VIOLATION");
          this.setCookie(event, mintedToken);
          this._indulgeExpired.remember(session.id, mintedToken);
        }
      });
    }
    return new MODELS.User.DEEP(userDeep);
  },
  async authenticate(event: H3Event, errType: "http" | "rpc") {
    const user = await this.tryAuthenticate(event);
    if (!user) {
      if (errType === "http") throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
      else throw new RpcHandlerError(RpcErrorCode.Unauthorized, "Unauthorized");
    }
    return user;
  },
  async createAndSetSession(event: H3Event, userId: string) {
    const sid = uuidv7();
    const mintedToken = await this.mintSessionToken(sid, userId);
    const newSession = await db.orm.public.Session.create({ id: sid, userId, tokenHash: this.hashToken(mintedToken) });
    this.setCookie(event, mintedToken);
    return newSession;
  },
};
