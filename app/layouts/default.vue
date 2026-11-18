<script setup lang="ts">
const userStore = useUserStore();
</script>

<template>
  <div class="flex-stack min-h-screen gap-6">
    <JHello class="flex-center" />
    <JSelect
      class="mx-auto w-40"
      :model-value="$i18n.locale"
      :options="$i18n.locales.value.map((l) => l.code)"
      :option-label="(locale) => $t('_thisLanguage', {}, { locale })"
      @update:model-value="$event && $i18n.setLocale($event)"
    />
    <JButtonGroup class="mx-auto">
      <JButton :label="$t('home')" to="/" />
      <JButton :label="$t('posts')" to="/posts" />
      <JButton :label="$t('postsRpc')" to="/posts-rpc" />
      <JButton v-if="!userStore.user" :label="$t('login')" to="/login" />
      <JButton v-if="!userStore.user" :label="$t('register')" to="/register" />
      <JButton v-if="userStore.user" :label="$t('profile')" to="/profile" />
      <JButton
        v-if="userStore.user"
        :label="$t('logout')"
        :loading="userStore.logout_loading"
        @click="userStore.logout"
      />
    </JButtonGroup>
    <slot />
  </div>
</template>
