<template>
  <nav>
    <van-nav-bar style="margin-bottom: 1rem">
      <template #title >
        <span @click="router.push('/')">Leave a Message</span>
      </template>
      <template v-if="hasToken" #right>
        <van-button size="small" text="Logout" @click="logout" small />
      </template>
      <template #left v-if="hasToken">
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
import { onErrorCaptured } from "#imports";
import { showNotify } from "vant";
import "@vant/touch-emulator";


const router = useRouter();
const hasToken = useCookie("has-token");

const text = ref("");

onErrorCaptured((err) => {
  showNotify({ type: "danger", message: err.message ?? String(err) });
});

function logout() {
  hasToken.value = 'false';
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
