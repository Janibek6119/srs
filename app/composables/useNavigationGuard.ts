import type { RouteLocationNormalized } from "vue-router";

export const useNavigationGuard = () => {
  const userStore = useUserStore();
  return (to: RouteLocationNormalized) => {
    let permission = to.meta.permission;
    if (permission === undefined) permission = null;
    if (permission === null) return;
    if (permission === false) {
      if (userStore.user) return navigateTo({ path: userStore.user.fallbackHomepage, query: to.query });
      return;
    }
    // ================ Only authenticated users from here on ================
    if (!userStore.user) return navigateTo({ path: "/login", query: to.query });

    if (permission === true) return;
    if (!userStore.user.hasPermission(permission))
      return navigateTo({
        path: userStore.user.fallbackHomepage,
        query: { ...to.query, noPermission: permission },
      });
  };
};
