<script setup lang="ts">
import { useMe } from "~/stores/me";

const Me = useMe();
</script>

<template>
  {{ Me.$state }}
  <van-button @click="Me.downloadMe">Download</van-button>
</template>

<style scoped></style>
