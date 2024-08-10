<template>
  <head>
    <title>Location</title>
  </head>
  <component
      :is="'script'"
      ref="https://maps.googleapis.com/maps/api/js?key=AIzaSyAXKCPQKt92KSPmpLZvtYm9JEA9CvzbDy8&callback=initMap&v=weekly"
      defer
  >
  </component>
  <location-page />
</template>
