import { createPersistedStatePlugin } from "pinia-plugin-persistedstate-2";
import { Pinia } from "pinia";
//
export default function (options: { $pinia: Pinia }) {
  if (process.client) {
    console.log(options);
    options.$pinia.use(createPersistedStatePlugin());
  }
}
