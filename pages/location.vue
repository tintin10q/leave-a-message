<template>
  <van-cell-group title="Location">
    <van-cell title="Enable ">
      <template #right-icon>
        <van-switch
            v-model="permission"
            size="20"
            :loading="loadingLocation"
            :disabled="loadingLocation"
            @change="handleLocationPermissionChange"
        />
      </template>
    </van-cell>
    <van-cell title="Show Location Data" v-if="hasLocation">
      <template #right-icon>
        <van-switch v-model="showLocation" size="20"></van-switch>
      </template>
    </van-cell>
    <div v-show="hasLocation && showLocation">
      <van-cell v-if="coords?.latitude" title="Latitude:">{{ coords.latitude }}</van-cell>
      <van-cell v-if="coords?.longitude" title="Longitude:">{{ coords.longitude }}</van-cell>
      <van-cell v-if="coords?.altitude" title="Altitude:">{{ coords.altitude }}</van-cell>
      <van-cell v-if="coords?.heading" title="Heading:">{{ coords.heading }}</van-cell>
      <van-cell v-if="coords?.speed" title="Speed:">{{ coords.speed }}</van-cell>
      <van-cell v-if="coords?.accuracy" title="Accuracy:">{{ coords.accuracy }}</van-cell>
      <van-cell v-if="coords?.altitudeAccuracy" title="Altitude Accuracy:">
        {{ coords.altitudeAccuracy }}
      </van-cell>
      <van-cell v-if="locTimestamp" title="Recorded at:">{{ locTimestamp }}</van-cell>
    </div>
  </van-cell-group>
  <van-divider/>
  <van-cell-group inset title="Leave a message:">
    <van-form>
      <van-field label-align="top" colon v-model="message" type="textarea" autosize placeholder="What is happening around you?"></van-field>
    </van-form>
    <van-row justify="center">
      <van-button type="primary" v-show="message" native-type="submit">Leave your message</van-button>
    </van-row>
  </van-cell-group>
  <van-divider/>
  <van-cell-group title="Messages around you:">

  </van-cell-group>

</template>

<script setup lang="ts">
import {computed, ref} from "@vue/reactivity";
import {is_error, NotSupported} from "@/utils/NamedError";
import {showNotify} from "vant";

const showLocation = ref<boolean>(false)
const loadingLocation = ref<boolean>(false);
const permission = ref<boolean>(false);
const location = ref<GeolocationPosition | null>();

const locTimestamp = computed(() => location.value?.timestamp);
const coords = computed(() => location.value?.coords);

const hasLocation = ref<boolean>(false);
const message = ref<string>("")

async function getLocation(): Promise<GeolocationPosition> {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
          (loc: GeolocationPosition) => {
            console.log(loc);
            resolve(loc);
          },
          reject,
          {timeout: locationTimeout, maximumAge: 3600000, enableHighAccuracy: true}
      );
    } else reject(new NotSupported("Geolocation"));
  });
}

const locationTimeout = 2000 * 15;

async function handleLocationPermissionChange(value: boolean) {
  loadingLocation.value = true;
  console.log("permission change", value);
  if (value) {
    try {
      const location_p = getLocation();
      console.log(location_p);
      location.value = await location_p;
      hasLocation.value = true;
    } catch (e) {
      loadingLocation.value = false;
      console.log("Error happened", e);
      if (is_error(e)) {
        switch (e.name) {
          case "not-supported!":
            showNotify({message: "Location is not supported", type: "danger"});
            break;
          default:
            showNotify({message: `Something went wrong, ${e.name ?? e}`, type: "danger"});
        }
      }

      if (e instanceof GeolocationPositionError) {
        switch (e.code) {
          case 1: // permission denied
            showNotify({
              message: "You did not give permission for your location",
              type: "warning",
            });
            permission.value = false;
            break;
          case 2:
            showNotify({
              message: `Could not acquire position for some reason because of ${e.message}`,
              type: "warning",
            });
            break;
          case 3:
            showNotify({
              message: `Getting location timed out after ${locationTimeout} ms`,
              type: "warning",
            });
            break;
          default:
            showNotify({
              message: `An unknown error happened with code ${e.code}} and message ${e.message}`,
              type: "danger",
            });
            break;
        }
      }
    } finally {
      loadingLocation.value = false;
    }
    console.log(location.value);
  }
  loadingLocation.value = false;
}
</script>

<style scoped></style>
