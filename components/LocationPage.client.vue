<!--

The client makes it so it runs on the client only

-->

<template>
  <!--  Google maps location import! -->

  <!--  Enable location button -->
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

    <!--    -->

    <van-cell title="Show Location Data" v-show="!!coords?.latitude">
      <template #right-icon>
        <van-switch v-model="showLocation" size="20"></van-switch>
      </template>
    </van-cell>
  </van-cell-group>

  <location-dashboard
      v-show="hasLocation && showLocation"
      :coords="coords"
      :loc-timestamp="locTimestamp"
  />

  <send-message
      v-if="hasLocation"
      :coords="coords"
      @sended="(m:Message) =>  messages.push(m)"
  />

  <van-pull-refresh
      @refresh="getMessages(longitude, latitude)"
      loading-text="Checking messages in this area"
      pulling-text="Pull down to check messages in this area"
      success-text="Refreshed"
      loosing-text="Let go to check messages in this area"
      v-model="loadingGetMessages"
      v-if="hasLocation"
  >
    <van-cell-group v-if="messages.length">
      <template #title>
        <b>{{ messages.length }} Messages around you (30m):</b>
      </template>
      <van-cell
          v-for="(message,index) in messages.sort((message) => message.created_at, 'asc')"
          :key="message.id+index"
      >
        <template #right-icon v-if="message.Human.id === Me.id">
          <van-icon
              name="cross"
              size="15"
              @click="deleteMSG(message.id)"
          ></van-icon>
        </template>
        <template #title>
          {{ message.text }}
          <br/>
          <span style="font-size: smaller">
            By {{ message.Human.name }} for
            {{ receiver_id_to_name(message.receiver_id) }}
            {{ timesince(message.created_at) }}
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
  <br/>
  <br/>
  <div id="map" ref="map"></div>
</template>

<script setup lang="ts">
/**
 * This shows the location of the user on the map,
 * We have to first get the location from the client sensor before we can fetch messages.
 * Then they fetch the messages around the user. As we can not get the location on the server this has to be a .client first
 */

import {computed, ref} from "@vue/reactivity";
import {is_error, NotSupported} from "@/utils/NamedError";
import {showNotify} from "vant";
import {timesince} from "~/utils/time";
import type {Message} from "~/utils/types.d";
import {MessagesValidator} from "~/utils/types.d";

const showLocation = ref<boolean>(false);
const loadingLocation = ref<boolean>(false);

const permission = useLocalStorage("enabledLocation", false);

const location = ref<GeolocationPosition | null>();

const locTimestamp = computed(() => location.value?.timestamp);
const coords = computed(() => location.value?.coords);
const longitude = computed(() => coords.value?.longitude);
const latitude = computed(() => coords.value?.latitude);

const hasLocation = computed(() => !!location);

let MAP: google.maps.Map;

async function deleteMSG(message_id: string) {


  // start deleting request
  const promise = $fetch("/api/message", {method: "DELETE", query: {id: message_id}});

  // find the message to remove from the message list
  const messageIndex = messages.findIndex(({id}) => id === message_id)

  if (messageIndex === -1) return // if not found return

  // remove the message
  const [removedMessage] = messages.splice(messageIndex, 1);

  const result = await promise; // wait for the sever delete to finish

  // if something went wrong put the message back
  if (typeof result === "object" && "error" in result) {
    showNotify({message: result.error, type: "danger"})
    messages.splice(messageIndex, 1, removedMessage);
  }
}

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

onMounted(async () => {
  if (permission.value) {
    location.value = await getLocation(); // this causes a message fetch
  }
});

const locationTimeout = 2000 * 15;

const {pause, resume, isActive} = useIntervalFn(async () => {
  /* your function */
  loadingLocation.value = true;
  location.value = await getLocation();
  loadingLocation.value = false;
}, 10000);

watch(permission, (new_permission, old_permission) => {
  if (new_permission) {
    console.info("Resumed location polling");
    resume();
  } else if (!new_permission) {
    console.info("Paused location polling");
    pause();
  }
});

function receiver_id_to_name(receiver_id: string | undefined | null) {
  if (!receiver_id) return "everyone"
  if (receiver_id === Me.id) return "you";
  return useRepo(LeaveAMessage_Human).find(receiver_id)?.name ?? "NO NAME";
}

async function handleLocationPermissionChange(value: boolean) {
  loadingLocation.value = true;
  console.log("permission change", value);
  if (value) {
    try {
      const location_p = getLocation();
      console.log(location_p);
      location.value = await location_p;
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

/**
 * Fetches messages based on longitude and latitude
 * This could be useAsyncData? with a watcher?
 *
 * @param longitude
 * @param latitude
 */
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
    console.log("got messages", messagesResponse);
    const messages_result = MessagesValidator.parse(messagesResponse);
    const decrypted_messages = await Me.decryptMessages(messages_result);

    console.log("DECRYPTED MESSAGES", decrypted_messages);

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
    if (new_location?.timestamp === old_location?.timestamp) {
      console.log("They did not move!");
      return;
    }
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

/** Map Stuff ****/

import * as pkgmaps from "@googlemaps/js-api-loader";
import {useCookie} from "#app";
import SendMessage from "~/components/sendMessage.vue";
import {useMe} from "~/stores/me";
import LeaveAMessage_Human from "../stores/models/Human";
import {useGui} from "~/stores/gui";
import {useIntervalFn, useLocalStorage} from "@vueuse/core";
import {enabled} from "ansi-colors";

const {Loader} = pkgmaps;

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
    center: {lat: latitude, lng: longitude},
    zoom: 15,
  });

  MAP.zoom = 19;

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
