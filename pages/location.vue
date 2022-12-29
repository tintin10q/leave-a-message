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
      <van-cell v-if="coords?.altitude" title="Altitude:">{{
        coords.altitude
      }}</van-cell>
      <van-cell v-if="coords?.heading" title="Heading:">{{
        coords.heading
      }}</van-cell>
      <van-cell v-if="coords?.speed" title="Speed:">{{
        coords.speed
      }}</van-cell>
      <van-cell v-if="coords?.accuracy" title="Accuracy:">{{
        coords.accuracy
      }}</van-cell>
      <van-cell v-if="coords?.altitudeAccuracy" title="Altitude Accuracy:">
        {{ coords.altitudeAccuracy }}
      </van-cell>
      <van-cell v-if="locTimestamp" title="Recorded at:">{{
        locTimestamp
      }}</van-cell>
    </div>
  </van-cell-group>
  <van-divider />
  <van-cell-group title="Leave a message:" round>
    <van-cell
      :title="`Private Message ${private_message ? '🔒' : '🔓'}`"
      :border="false"
    >
      <template #right-icon>
        <van-switch v-model="private_message"></van-switch>
      </template>
    </van-cell>
    <van-checkbox-group
      v-show="private_message && LamHuman.all().length > 0"
      direction="horizontal"
      v-model="private_message_checked"
      style="
        margin-inline: 1rem;
        border-bottom: #3a3a3c 1px solid;
        padding-bottom: 0.5rem;
      "
    >
      <van-checkbox
        v-for="human in LamHuman.all()"
        :key="human.id"
        :name="human.id"
      >
        {{ human.name }}
      </van-checkbox>
    </van-checkbox-group>
    <van-row
      justify="center"
      v-show="private_message && LamHuman.all().length === 0"
    >
      <span style="color: gray; font-size: smaller">
        <i>No public keys on keychain</i>
      </span>
    </van-row>
    <van-form>
      <van-field
        :disabled="loadingMsgSend"
        label-align="top"
        colon
        v-model="message"
        type="textarea"
        autosize
        rows="2"
        placeholder="What is happening around you? (message)"
      ></van-field>
    </van-form>
    <van-row justify="center">
      <van-button
        loading-text="Saving message"
        :loading="loadingMsgSend"
        type="primary"
        v-show="message"
        native-type="submit"
        @click="sendMessage"
        block
      >
        Leave your message
      </van-button>
    </van-row>
  </van-cell-group>
  <van-divider />
  <!--    v-model="loadingGetMessages"-->
  <!--  <van-pull-refresh loading-text="Loading messages" @refresh="getMessages">-->
  <van-pull-refresh
    @refresh="handleLocationPermissionChange(true)"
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
        </template>
        <template #value>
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

  <!--    <van-button @click="getMessages" :loading="loadingGetMessages">-->
  <!--      refresh messages-->
  <!--    </van-button>-->
  <!--  <van-button-->
  <!--    @click="handleLocationPermissionChange(true)"-->
  <!--    :loading="loadingLocation"-->
  <!--  >-->
  <!--    refresh location-->
  <!--  </van-button>-->
  <!--  </van-pull-refresh>-->
  <div id="map" ref="map"></div>
</template>

<script setup lang="ts">
import { computed, ref } from "@vue/reactivity";
import { is_error, NotSupported } from "@/utils/NamedError";
import { showNotify } from "vant";
import { z } from "zod";
import { timesince } from "~/utils/time";

const private_message = ref<boolean>(false);
const private_message_checked = ref<string[]>([]);

const showLocation = ref<boolean>(false);
const loadingLocation = ref<boolean>(false);
const permission = ref<boolean>(false);
const location = ref<GeolocationPosition | null>();

const locTimestamp = computed(() => location.value?.timestamp);
const coords = computed(() => location.value?.coords);

const hasLocation = ref<boolean>(false);
const message = ref<string>("");
let first = true;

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
const loadingMsgSend = ref<boolean>(false);
const router = useRouter();

const hastokenCookie = useCookie("has-token");
onBeforeMount(async () => {
  if (!hastokenCookie.value) {
    await router.push("/");
  }
});

const Me = useMe();
async function sendMessage() {
  console.log(location.value);
  loadingMsgSend.value = true;

  console.log("sending message", private_message_checked.value);

  if (private_message.value && private_message_checked.value.length === 0) {
    showNotify({
      message:
        "You need to select at least one person to send a private message to",
      type: "warning",
    });
    loadingMsgSend.value = false;
    return;
  }
  // private message
  else if (private_message.value && private_message_checked.value.length > 0) {
    showNotify({
      message: "Send message to " + private_message_checked.value.join(", "),
      type: "success",
    });

    const message_p = await Me.sendPrivateMessages(
      message.value,
      {
        lati: location.value?.coords.latitude,
        long: location.value?.coords.longitude,
      },
      private_message_checked.value
    );
    console.log(message_p)

    loadingMsgSend.value = false;
    return;
    // public message
  } else {
    try {
      const r = await $fetch("/api/message", {
        method: "POST",
        body: JSON.stringify({
          text: message.value,
          location: {
            lati: coords.value?.latitude,
            long: coords.value?.longitude,
          },
        }),
      });
      showNotify({
        message: r?.message ?? "Message sent",
        type: "success",
      });
      message.value = "";
    } catch {
      showNotify({
        message: `Something went wrong while saving your message, try again`,
        type: "danger",
      });
    } finally {
      loadingMsgSend.value = false;
    }
  }
  await getMessages();
}

const messageValidator = z.object({
  id: z.string().uuid(),
  text: z.string().min(1).max(1000),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.array(z.number().min(-200).max(200)),
  }),
  created_at: z.number().int(),
  Human: z.object({
    name: z.string(),
    id: z.string(),
    verified: z.boolean(),
  }),
});
const MessagesValidator = z.array(messageValidator);
type Message = z.infer<typeof messageValidator>;

const messages = reactive<Message[]>([]);

const loadingGetMessages = ref<boolean>(false);

async function getMessages() {
  loadingGetMessages.value = true;
  try {
    const messagesResponse = await $fetch("/api/message", {
      method: "GET",
      query: {
        lati: location.value?.coords.latitude,
        long: location.value?.coords.longitude,
      },
    });
    const messages_result = MessagesValidator.parse(messagesResponse);
    messages.length = 0;
    messages.push(...messages_result);
    // if (first) {
    first = false;
    MAP = await createMap(
      location.value?.coords.latitude,
      location.value?.coords.longitude
    );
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
      await getMessages();
    }
  } finally {
    loadingGetMessages.value = false;
  }
});

import * as pkgmaps from "@googlemaps/js-api-loader";
import { useCookie } from "#app";
import { useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { useMe } from "~/stores/me";
const { Loader } = pkgmaps;

async function createMap(lati: number, long: number) {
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
    center: { lat: lati, lng: long },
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

  // const marker = new google.maps.Marker({
  //   position: uluru,
  //   map: map,
  // });
}

const LamHuman = useRepo(LeaveAMessage_Human);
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
