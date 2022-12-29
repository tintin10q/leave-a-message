import {
  QrcodeStream,
  QrcodeDropZone,
  QrcodeCapture,
} from "qrcode-reader-vue3";

import QRCodeVue3 from "qrcode-vue3";

export default defineNuxtPlugin((nuxt) => {
  console.log("Qr plugin");
  nuxt.vueApp.component("qr-code-stream", QrcodeStream);
  // nuxt.vueApp.component("QrcodeDropZone", QrcodeDropZone);
  // nuxt.vueApp.component("QrCodeCapture", QrcodeCapture);

  //https://github.com/scholtz/qrcode-vue3/
  nuxt.vueApp.component("qr-code", QRCodeVue3);
});
