import { createPersistedStatePlugin } from "pinia-plugin-persistedstate-2";
//
export default function (options) {
  if (process.client) {
    console.log(options);
    options.$pinia.use(createPersistedStatePlugin());
  }
}
