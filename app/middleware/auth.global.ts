export default defineNuxtRouteMiddleware((to) => {
  const navigationGuard = useNavigationGuard();
  return navigationGuard(to);
});
