import { MODELS } from "~~/shared/models";
import { RpcMethod } from "~~/shared/schema";

export const useUserStore = defineStore("user", () => {
  const user = ref<InstanceType<typeof MODELS.User.DEEP> | null>(null);
  const rpcClient = useRpcClient();
  const navigationGuard = useNavigationGuard();
  const currentroute = useRoute();
  const fetch = async () => {
    const info = await rpcClient.request(RpcMethod.Me, undefined);
    user.value = info ? new MODELS.User.DEEP(info) : null;
    return info;
  };
  const login_loading = ref(false);
  const login = async (username: string, password: string) => {
    login_loading.value = true;
    try {
      const userDeep = await rpcClient.request(RpcMethod.Login, { username, password });
      user.value = new MODELS.User.DEEP(userDeep);
      await navigationGuard(currentroute);
    } finally {
      login_loading.value = false;
    }
  };
  const register_loading = ref(false);
  const register = async (username: string, password: string, isAdmin: boolean) => {
    register_loading.value = true;
    try {
      const userDeep = await rpcClient.request(RpcMethod.Register, { username, password, isAdmin });
      user.value = new MODELS.User.DEEP(userDeep);
      await navigationGuard(currentroute);
    } finally {
      register_loading.value = false;
    }
  };
  const logout_loading = ref(false);
  const logout = async () => {
    logout_loading.value = true;
    try {
      await rpcClient.request(RpcMethod.Logout, undefined);
      user.value = null;
      await navigationGuard(currentroute);
    } finally {
      logout_loading.value = false;
    }
  };
  return { user, fetch, login, logout, register, logout_loading };
});
