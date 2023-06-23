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
  <location-page />
</template>
