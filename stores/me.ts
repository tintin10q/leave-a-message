import { z } from "zod";

const meValidator = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  verified: z.boolean(),
});

export const useMe = defineStore("me", {
  state(): {
    name: string;
    email: string;
    verified: boolean;
    public_key: string | null;
  } {
    return {
      name: "No name yet",
      email: "No email yet",
      verified: false,
      public_key: null,
    };
  },
  actions: {
    async setName(name: string) {
      const r = $fetch("/api/name", { body: { name }, method: "POST" });
      this.name = name;
      return r;
    },
    async downloadMe() {
      const r = await $fetch("/api/me");
      if (r === null) {

      }
      const v = meValidator.parse(r);
      this.name = v.name;
      this.email = v.email;
      this.verified = v.verified;
      // this.public_key = v.public_key;
    },
  },
  getters: undefined,
});
