export class AsyncQueue {
  arr = [] as Array<() => Promise<void>>;
  onFinish: () => void;
  _launched = false;
  async _launch() {
    if (this._launched) return;
    this._launched = true;
    while (true) {
      if (!this.arr.length) break;
      await this.arr[0]!();
      this.arr.shift();
    }
    this._launched = false;
    this.onFinish();
  }
  constructor(onFinish: () => void) {
    this.onFinish = onFinish;
  }
  call<T>(asyncfn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.arr.push(async () => {
        try {
          const result = await asyncfn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this._launch();
    });
  }
}
