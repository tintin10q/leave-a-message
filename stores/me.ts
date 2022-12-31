import { z } from "zod";
import { useCookie } from "#imports";
import { useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
const PublicKeyValidator = z.object({
  crv: z.literal("P-256"),
  ext: z.literal(true),
  key_ops: z.array(z.literal("deriveKey")),
  kty: z.literal("EC"),
  x: z.string(), // do length
  y: z.string(),
});
const PrivateKeyValidator = z.object({
  crv: z.literal("P-256"),
  ext: z.literal(true),
  key_ops: z.array(z.literal("deriveKey")),
  kty: z.literal("EC"),
  x: z.string(), // do length
  y: z.string(),
  d: z.string(), // the private thing I think?
});
const meValidator = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  // verified: z.boolean(),
  // x: z.optional(z.string()),
  // y: z.optional(z.string()),
});

type EcPublicKey = z.infer<typeof PublicKeyValidator>;
type EcPrivateKey = z.infer<typeof PrivateKeyValidator>;

export const useMe = defineStore("me", {
  state(): {
    id: string | null;
    name: string;
    email: string;
    verified: boolean;
    public_key: EcPublicKey | null;
    secret_key: EcPrivateKey | null;
  } {
    return {
      id: null,
      name: "No name yet",
      email: "No email yet",
      verified: false,
      public_key: null,
      secret_key: null,
    };
  },
  actions: {
    async setName(name: string) {
      const r = await fetch("/api/name", {
        body: JSON.stringify({ name }),
        method: "POST",
      });
      if (r.ok) {
        this.name = name;
      }
      console.log("reting r");
      return r;
    },
    async downloadMe() {
      const r = await fetch("/api/me");
      if (r === null) {
        throw "invalid response";
      }
      const v = meValidator.parse(await r.json());
      this.name = v.name;
      this.email = v.email;
      this.verified = v.verified;
      this.id = v.id;
      // this.public_key = v.public_key;
    },
    logout() {
      console.log("logout");
      const hastokencookie = useCookie("has-token");
      const token = useCookie("token");
      hastokencookie.value = "false";
      token.value = "";
      const router = useRouter();
      router.push("/");
    },
    async generateKey(replace: boolean = false) {
      if (!this.hasKeyPair || replace) {
        console.log("generating key");
        const key = await window.crypto.subtle.generateKey(
          {
            name: "ECDH",
            namedCurve: "P-256",
          },
          true,
          ["deriveKey"]
        );
        const public_k = await window.crypto.subtle.exportKey(
          "jwk",
          key.publicKey
        );
        const secret_k = await window.crypto.subtle.exportKey(
          "jwk",
          key.privateKey
        );
        console.log(public_k, secret_k, public_k === secret_k);
        this.public_key = PublicKeyValidator.parse(public_k);
        this.public_key.key_ops.push("deriveKey");
        console.log("secret_k", secret_k);
        this.secret_key = PrivateKeyValidator.parse(secret_k);
        this.secret_key.key_ops.push("deriveKey");
      }
    },
    async uploadPublicKey() {
      if (this.hasPublicKey) {
        return await fetch("/api/public_key", {
          method: "POST",
          body: JSON.stringify(this.public_key),
        });
      }
    },
    async sendPrivateMessages(
      text: string,
      location: { lati: number; long: number },
      reciever_ids: string[]
    ) {
      if (!this.hasKeyPair) {
        throw "no key pair";
      }

      const Humans = useRepo(LeaveAMessage_Human);

      const send_promises = reciever_ids.map(async (recipient_id) => {
        const human = Humans.find(recipient_id);
        if (human === null) return null;
        if (human.x === null) return "No x key on human";
        if (human.y === null) return "No y key on human";

        const [their_key, my_key] = await Promise.all([
          crypto.subtle.importKey(
            "jwk",
            {
              kty: "EC",
              crv: "P-256",
              x: human.x,
              y: human.y,
            },
            {
              name: "ECDH",
              namedCurve: "P-384",
            },
            false,
            ["deriveKey"]
          ),
          crypto.subtle.importKey(
            "jwk",
            this.secret_key,
            { name: "ECDH", namedCurve: "P-384" },
            false,
            ["deriveKey"]
          ),
        ]);

        console.log(their_key, my_key);

        const aesKey = await crypto.subtle.deriveKey(
          {
            name: "ECDH",
            public: their_key,
          },
          my_key,
          { name: "AES-GCM", length: 256 },
          false,
          ["encrypt"]
        );
        const iv = crypto.getRandomValues(new Uint8Array(16));
        const ciphertext = await crypto.subtle.encrypt(
          {
            name: "AES-GCM",
            iv,
          },
          aesKey,
          new TextEncoder().encode(text)
        );
        return $fetch("/api/message", {
          method: "POST",
          body: JSON.stringify({
            text: ciphertext,
            location,
            recipient_id,
            iv: new TextDecoder().decode(iv),
          }),
        });
      });

      return send_promises;
    },
  },

  getters: {
    hasKeyPair(): boolean {
      return this.public_key !== null && this.secret_key !== null;
    },
    hasPublicKey(): boolean {
      return this.public_key !== null;
    },
    hasSecretKey(): boolean {
      return this.secret_key !== null;
    },
  },
});
