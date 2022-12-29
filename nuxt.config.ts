// https://v3.nuxtjs.org/api/configuration/nuxt.config
export default defineNuxtConfig({
  experimental: {
    externalVue: true,
  },
  build: {
    transpile: ["/vant/"],
  },
  nitro: {
    esbuild: {
      options: {
        target: "esnext",
      },
    },
  },
});

// --https --ssl-cert ./cert/localhost.pem --ssl-key ./cert/localhost-key.pem",
