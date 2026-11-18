<script setup lang="ts">
definePageMeta({ permission: true });
const userStore = useUserStore();
const user = computed(() => {
  if (!userStore.user) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  return userStore.user;
});
</script>

<template>
  <div class="flex-stack items-center gap-4">
    <h1>{{ $t("profile") }}</h1>
    <b>@{{ user.username }}</b>
    <p v-if="user.isAdmin">({{ $t("isAdmin") }})</p>
  </div>
</template>
