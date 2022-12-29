<script setup lang="ts">

import { Loader } from "@googlemaps/js-api-loader";

onMounted(async () => {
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
  const map = new google.maps.Map(
    document.getElementById("map") as HTMLElement,
    {
      center: { lat: -25.397, lng: 131.644 },
      zoom: 15,
    }
  );
  console.log(map);
  // }
  // The marker, positioned at Uluru
  const uluru = { lat: -25.344, lng: 131.031 };

  const marker = new google.maps.Marker({
    position: uluru,
    map: map,
  });

});
const map = ref<google.maps.Map>();
</script>

<template>
  <div>
    <div id="map" ref="map"></div>
  </div>
</template>

<style scoped>
/*
Always set the map height explicitly to define the size of the div element
that contains the map.
*/
#map {
  height: 100vh;
  width: 100vw
}

/*
Optional: Makes the sample page fill the window.
*/
html,
body {
  height: 100%;
  margin: 0;
  padding: 0;
}
</style>
