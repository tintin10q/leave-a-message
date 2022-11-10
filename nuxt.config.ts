// https://v3.nuxtjs.org/api/configuration/nuxt.config
export default defineNuxtConfig({
    experimental: {
        externalVue: true
    },
    build:{
        transpile: ["/vant/"]

    },
    buildModules: [
        ['nuxt-storm', {nested: true}]
    ]
})
