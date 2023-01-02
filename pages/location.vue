<template>
  <head>
    <title>Location</title>
  </head>
  <component
    :is="'script'"
    ref="https://maps.googleapis.com/maps/api/js?key=AIzaSyB41DRUbKWJHPxaFjMAwdrzWzbVKartNGg&callback=initMap&v=weekly"
    defer
  >
  </component>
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
    </div>
  </van-cell-group>

  <send-message
    v-if="hasLocation"
    :coords="coords"
    @sended="(m:Message) =>  messages.push(m)"
  />
  <van-pull-refresh
    @refresh="getMessages(coords.longitude, coords.latitude)"
    loading-text="Checking messages in this area"
    pulling-text="Pull down to check messages in this area"
    success-text="Refreshed"
    loosing-text="Let go to check messages in this area"
    v-model="loadingGetMessages"
    v-if="hasLocation"
  >
    <van-cell-group
      title="Messages around you (30m):"
      :style="{ height: `${messages.length * 3 + 5}rem` }"
      v-if="messages.length"
    >
      <van-cell
        v-for="message in messages.sort((message) => message.created_at, 'asc')"
        :key="message.id"
      >
        <template #title>
          {{ message.text }}
          <br />
          <span style="font-size: smaller">
            By {{ message.Human.name }} {{ timesince(message.created_at) }}
          </span>
        </template>
      </van-cell>
    </van-cell-group>
    <van-cell
      style="text-align: center; background: transparent; margin-bottom: 5rem"
      v-else
    >
      <i>No messages yet around here</i>
    </van-cell>
  </van-pull-refresh>
  <div id="map" ref="map"></div>
</template>

<script setup lang="ts">
import { computed, ref } from "@vue/reactivity";
import { is_error, NotSupported } from "@/utils/NamedError";
import { showNotify } from "vant";
import { timesince } from "~/utils/time";
import type { Message } from "~/utils/types.d";
import { MessagesValidator } from "~/utils/types.d";

const showLocation = ref<boolean>(false);
const loadingLocation = ref<boolean>(false);
const permission = ref<boolean>(false);
const location = ref<GeolocationPosition | null>();

const locTimestamp = computed(() => location.value?.timestamp);
const coords = computed(() => location.value?.coords);

const hasLocation = ref<boolean>(false);

let MAP: google.maps.Map;

async function getLocation(): Promise<GeolocationPosition> {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (loc: GeolocationPosition) => {
          console.log(loc);
          resolve(loc);
        },
        reject,
        {
          timeout: locationTimeout,
          maximumAge: 3,
          enableHighAccuracy: true,
        }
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
            showNotify({
              message: "Location is not supported",
              type: "danger",
            });
            break;
          default:
            showNotify({
              message: `Something went wrong, ${e.name ?? e}`,
              type: "danger",
            });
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
  } else {
    location.value = null;
    hasLocation.value = false;
    loadingLocation.value = false;
  }
  loadingLocation.value = false;
}

const router = useRouter();

const hastokenCookie = useCookie("has-token");
onBeforeMount(async () => {
  if (!hastokenCookie.value) {
    await router.push("/");
  }
});

const loadingGetMessages = ref<boolean>(false);

const messages = reactive<Message[]>([]);
const Me = useMe();

async function getMessages(longitude: number, latitude: number) {
  loadingGetMessages.value = true;
  try {
    const messagesResponse = await $fetch("/api/message", {
      method: "GET",
      query: {
        latitude,
        longitude,
      },
    });
    if ("error" in messagesResponse) {
      throw new Error(messagesResponse.error);
    }
    const messages_result = MessagesValidator.parse(messagesResponse);
    const decrypted_messages = await Me.decryptMessages(messages_result);

    messages.length = 0;

    messages.push(...decrypted_messages);
    // if (first) {

    if (!location.value) {
      throw new Error("Location is not set");
    }

    MAP = await createMap(latitude, longitude);
    console.log("map created", MAP);
    // }
    addMarkers(MAP, messages);
  } finally {
    loadingGetMessages.value = false;
  }
}

watch(location, async (new_location, old_location) => {
  console.log("location changed", new_location, old_location);
  try {
    if (!new_location) return;
    console.log(1);
    if (!new_location?.coords) return;
    console.log(2);
    if (!new_location.coords?.longitude) return;
    console.log(3);
    if (!new_location.coords?.latitude) return;
    console.log(4);
    if (new_location?.timestamp === old_location?.timestamp) return;
    console.log(5);
    if (
      new_location.coords.longitude !== old_location?.coords.longitude ||
      new_location.coords.latitude !== old_location?.coords.latitude
    ) {
      console.log(6);
      console.log("location changed");
      await getMessages(
        new_location.coords.longitude,
        new_location.coords.latitude
      );
      console.log("Got messages");
    }
  } finally {
    loadingGetMessages.value = false;
  }
});

import * as pkgmaps from "@googlemaps/js-api-loader";
import { useCookie } from "#app";
import SendMessage from "~/components/sendMessage.vue";
import { useMe } from "~/stores/me";
const { Loader } = pkgmaps;

async function createMap(latitude: number, longitude: number) {
  console.log("mounted", process.client);
  // if (process.client) {
  const loader = new Loader({
    apiKey: "AIzaSyBduioBdxW9mz8ImNpTjqGx5ckjAY59GOI",
    version: "weekly",
    retries: 3,
    // ...additionalOptions,
  });

  const element = document.getElementById("map") as HTMLElement;
  console.log(element);

  await loader.load();
  MAP = new google.maps.Map(document.getElementById("map") as HTMLElement, {
    center: { lat: latitude, lng: longitude },
    zoom: 15,
  });

  return MAP;
}

function addMarkers(map: google.map.Map, messages: Message[]) {
  messages.forEach((message, index) => {
    const infoWindow = new google.maps.InfoWindow();

    console.log(message.location.coordinates);
    const marker = new google.maps.Marker({
      position: {
        lat: message.location.coordinates[0] /*+ index /1000*/,
        lng: message.location.coordinates[1] /*+ index /1000*/,
      },
      map,
      title: message.text,
      label: `${index + 1}`,
    });
    marker.addListener("click", () => {
      infoWindow.close();
      infoWindow.setContent(marker.getTitle());
      infoWindow.open(marker.getMap(), marker);
    });
  });
}
</script>

<style scoped>
/*
Always set the map height explicitly to define the size of the div element
that contains the map.
*/
#map {
  height: 100vh;
  width: 100vw;
}
</style>
