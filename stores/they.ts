import { useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { z } from "zod";

export const useThey = defineStore("they", {
  actions: {
    /**
     * Downloads the email and name of human with the given id.
     * @param {string} human_id
     */
    async downloadThey(human_id: string) {
      const url = new URL("/api/they", window.location.href);
      url.searchParams.set("id", human_id);
      const r = await fetch(url.toString());
      if (r === null) {
        throw "invalid response";
      }
      return z
        .object({ name: z.string(), email: z.string().email() })
        .parse(await r.json());
    },
    async downloadPublicKey(human_id: string) {
      const r = await $fetch("/api/public_key", { query: { human_id } });
      if (r === null) {
        throw "invalid response";
      }
      const v = z.object({ x: z.string(), y: z.string() }).parse(r);
    },
  },
});
