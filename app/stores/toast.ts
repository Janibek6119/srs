import type { JToastMsg } from "~/components/JToast.vue";
import { v7 as uuidv7 } from "uuid";

export const useToast = defineStore("toast", () => {
  const messages = reactive(new Map<string, JToastMsg>());

  const add = (msg: JToastMsg) => {
    const id = uuidv7();
    messages.set(id, msg);
    if (msg.life !== undefined)
      setTimeout(() => {
        remove(id);
      }, msg.life);
    return id;
  };
  const remove = (id: string) => {
    messages.delete(id);
  };
  const replace = (id: string, newMsg: JToastMsg) => {
    messages.set(id, newMsg);
    if (newMsg.life !== undefined)
      setTimeout(() => {
        messages.delete(id);
      }, newMsg.life);
  };

  return {
    messages,
    add,
    remove,
    replace,
  };
});
