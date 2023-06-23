import { autoAnimatePlugin } from '@formkit/auto-animate/vue'

export default defineNuxtPlugin((nuxt) => {
    console.log("Qr plugin");
    nuxt.vueApp.use(autoAnimatePlugin);
});
