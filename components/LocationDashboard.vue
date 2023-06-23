<script setup lang="ts">
const props = defineProps<{
  locTimestamp?: number,
  coords: GeolocationCoordinates | undefined
}>()


</script>

<template>
  <van-cell-group>
    <van-cell v-if="coords?.latitude" title="Latitude:">
      {{ coords.latitude }}
    </van-cell>
    <van-cell v-if="coords?.longitude" title="Longitude:">
      {{ coords.longitude }}
    </van-cell>
    <van-cell v-if="coords?.altitude" title="Altitude:">
      {{ coords.altitude }}
    </van-cell>
    <van-cell v-if="coords?.heading" title="Heading:">
      {{ coords.heading }}
    </van-cell>
    <van-cell v-if="coords?.speed" title="Speed:">
      {{ coords.speed }}
    </van-cell>
    <van-cell v-if="coords?.accuracy" title="Accuracy:">
      {{ coords.accuracy }}
    </van-cell>
    <van-cell v-if="coords?.altitudeAccuracy" title="Altitude Accuracy:">
      {{ coords.altitudeAccuracy }}
    </van-cell>
    <van-cell v-if="locTimestamp" title="Recorded at:">
      {{ locTimestamp }}
    </van-cell>
  </van-cell-group>
</template>

<style scoped>

</style>