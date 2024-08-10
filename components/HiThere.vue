<script setup lang="ts">

let count = ref(0);

const a = () => count.value + 1
const countplusone = computed(a)



</script>

<template>
<b @click="count++" >
  Hi there  {{countplusone}}
</b>

  <input v-model="count" type="number">

</template>

<style scoped>

</style>