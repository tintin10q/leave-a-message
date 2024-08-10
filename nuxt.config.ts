// https://v3.nuxtjs.org/api/configuration/nuxt.config
export default defineNuxtConfig({
  modules: [
    [
      "@pinia/nuxt",
      {
        autoImports: [
          // automatically imports `defineStore`
          "defineStore", // import { defineStore } from 'pinia'
          // automatically imports `defineStore` as `definePiniaStore`
          ["defineStore", "definePiniaStore"], // import { defineStore as definePiniaStore } from 'pinia'
        ],
      },
    ],
    '@pinia-orm/nuxt'
  ],

  experimental: {
    externalVue: true,
  },

  build: {
    transpile: ["/vant/"],
  },

  devServer: {
    port:4000
  },

  nitro: {
    esbuild: {
      options: {
        target: "esnext",
      },
    },
  },

  devtools: {
    enabled: true,
  },
});

// --https --ssl-cert ./cert/localhost.pem --ssl-key ./cert/localhost-key.pem",
