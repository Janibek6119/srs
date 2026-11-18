import { AUTH_COOKIE } from "~~/shared/constants";

export default defineNuxtPlugin(async () => {
  const userStore = useUserStore();
  const sessionCookie = useCookie(AUTH_COOKIE, { secure: process.env.NODE_ENV === "production", readonly: true });

  if (import.meta.server) {
    try {
      if (sessionCookie.value) await userStore.fetch();
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  }

  return {
    provide: {
      user: computed(() => userStore.user),
    },
  };
});
