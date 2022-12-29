<template>
  <nav>
    <van-nav-bar title="Leave a Message" style="margin-bottom: 1rem">
      <template v-if="hasToken" #right>
        <van-button size="small" text="Logout" @click="logout" small />
      </template>
      <template #left>
        <van-icon
          name="user-circle-o"
          @click="gogoProfile"
          size="20"
          style="border: 1px solid; border-radius: 50%; padding: 0.2rem"
        />
      </template>
    </van-nav-bar>
  </nav>
  <main>
    <nuxt-page />
  </main>
</template>

<script setup lang="ts">
const router = useRouter();
const hasToken = useCookie("has-token");
function logout() {
  hasToken.value = false;
  const token = useCookie("token");
  token.value = "";
  const Router = useRouter();
  Router.replace("/");
}

function gogoProfile() {
  if (router.currentRoute.value.path === "/profile") {
    router.back();
  } else {
    router.push("/profile");
  }
}
</script>

<style>
body {
  background: rgba(240, 240, 240, 0.9);
}
</style>
