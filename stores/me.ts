import {z} from "zod";
import {useCookie} from "#imports";
import {
    encode as base64encode,
    decode as base64decode,
} from "base64-arraybuffer";
import {showNotify} from "vant";
import type {Message} from "~/utils/types.d";
import {useRepo} from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import {acceptHMRUpdate, defineStore} from "pinia";

function base64UrlToBase64(base64Url: string): string {
    // Replace characters according to the base64 character set
    base64Url = base64Url.replace(/-/g, "+");
    base64Url = base64Url.replace(/_/g, "/");

    // Add padding characters
    const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
    base64Url = base64Url + padding;

    return base64Url;
}

function base64toBase64Url(base64: string): string {
    // Remove padding characters
    base64 = base64.replace(/=+$/, "");

    // Replace characters according to the base64url character set
    base64 = base64.replace(/\+/g, "-");
    base64 = base64.replace(/\//g, "_");

    return base64;
}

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
        x: string | null;
        y: string | null;
        d: string | null;
    } {
        return {
            id: null,
            name: "No name yet",
            email: "No email yet",
            verified: false,
            x: null,
            y: null,
            d: null,
        };
    },
    actions: {
        async setName(name: string) {
            const r = await fetch("/api/name", {
                body: JSON.stringify({name}),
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
            // this.verified = v.verified;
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
                const secret_key = PrivateKeyValidator.parse(secret_k);
                this.d = secret_key.d;
                this.x = secret_key.x;
                this.y = secret_key.y;
            }
        },
        async uploadPublicKey() {
            if (this.hasPublicKey) {
                return await fetch("/api/public_key", {
                    method: "POST",
                    body: JSON.stringify({x: this.x, y: this.y}),
                });
            }
        },
        /**
         * Filters out messages that can't be decrypted because we don't have their key
         * @param {Message[]} messages
         */
        async decryptMessages(messages: Message[]): Promise<Message[]> {
            const hopefully_decrypted = await Promise.all(
                messages.map(this.decryptMessage)
            );
            const decrypted = [];
            for (const m of hopefully_decrypted) if (m !== null) decrypted.push(m);
            return decrypted;
        },
        async decryptMessage<T extends Message>(message: T): Promise<T | null> {
            console.log("decrypting?");
            if (!this.x || !this.y || !this.d) throw "no me key";
            if (message.iv === null) return message;
            if (message.receiver_id === null) return message;
            console.log("actually decrypting we have receiver id and iv");
            // we have an iv so its encrypted

            // look if we have the public key

            // Look at the receiver id, if we are the receiver id, then someone else sent me this message, we use the public key of the author of the message and our private key
            // if I am not the receiver, but I am the creator then this is a message I send to someone else, but I can read. In that case we use the public key of the receiver and our secret key

            const their_id =
                message.receiver_id === this.id
                    ? message.Human.id
                    : message.receiver_id;

            const them = useRepo(LeaveAMessage_Human).find(their_id);

            if (them) {
                console.log("Using saved public key from them", them);
                message.text = await this.decrypt(message.text, message.iv, {
                    x: them.x,
                    y: them.y,
                });
                return message;
            } else if (
                message.Human.x &&
                message.Human.y &&
                message.receiver_id === this.id
            ) {
                // If we don't have their public key saved but we were the receiver we can use the public key from the author
                console.log("using public key in message");
                message.text = await this.decrypt(message.text, message.iv, {
                    x: message.Human.x,
                    y: message.Human.y,
                });
                return message;
            }
            return null;
        },
        async decrypt(
            ciphertext: string,
            iv: string,
            their_public_key: { x: string; y: string }
        ): Promise<string> {
            if (!this.x || !this.y || !this.d) throw "No key pair";

            const my_secret_key = await crypto.subtle.importKey(
                "jwk",
                {
                    crv: "P-256",
                    ext: false,
                    key_ops: ["deriveKey"],
                    kty: "EC",
                    x: this.x,
                    y: this.y,
                    d: this.d,
                },
                {name: "ECDH", namedCurve: "P-256"},
                false,
                ["deriveKey"]
            );

            console.log("Imported private key");
            const their_imported_public_key = await crypto.subtle.importKey(
                "jwk",
                {
                    kty: "EC",
                    crv: "P-256",
                    ext: false,
                    x: their_public_key.x,
                    y: their_public_key.y,
                }, // the public key just doesn't have usages
                {name: "ECDH", namedCurve: "P-256"},
                false,
                [] // the public key just doesn't have usages
            );
            console.log("Imported public key!");
            // deriving key
            console.log("IMPORTED KEYS!");
            const aesKey = await crypto.subtle.deriveKey(
                {
                    name: "ECDH",
                    public: their_imported_public_key,
                },
                my_secret_key,
                {name: "AES-GCM", length: 256},
                false,
                ["decrypt"]
            );
            console.log("Derived key");

            const c_bytes = base64decode(base64UrlToBase64(ciphertext));
            const iv_bytes = base64decode(base64UrlToBase64(iv));

            console.log("Decrypting!");
            console.log("c_bytes", c_bytes);
            console.log("iv_bytes", iv_bytes);

            // check here if key and iv is the same as what we sent before
            // if not then we have the wrong key

            // const key = await crypto.subtle.exportKey("jwk", aesKey);
            // console.log("Using key:", key);

            try {
                const r = await crypto.subtle.decrypt(
                    {name: "AES-GCM", iv: iv_bytes},
                    aesKey,
                    c_bytes
                );
                console.log("decrypted");
                return new TextDecoder().decode(r);
            } catch (e) {
                console.dir(e);
                console.log("Could not decrypt", String(e));
                console.error(e);
                return "COULD NOT DECRYPT";
            }
        },

        async startverify() {
            try {
                const r = await $fetch("/api/startverify", {
                    method: "PUT",
                    query: {email: this.email},
                });
                console.log(r);
                showNotify({message: String(r), type: "success"});
            } catch (e) {
                if (typeof e === "object" && e && "data" in e) {
                    showNotify({message: JSON.parse(e.data), type: "danger"});
                } else {
                    showNotify({message: String(e), type: "danger"});
                }
            }
        },
        /**
         * Encrypts a message
         * @param {string} text
         * @param their_public_key
         *      x: string; y: string
         *   } keys
         */
        async encrypt(
            text: string,
            their_public_key: { x: string; y: string }
        ): Promise<{ c: ArrayBuffer; iv: ArrayBuffer }> {
            console.log("encrypting", text, "with", their_public_key.x);
            if (!this.x || !this.y || !this.d) throw "no me key";

            console.log("Importing private key");
            const my_secret_key = await crypto.subtle.importKey(
                "jwk",
                {
                    crv: "P-256",
                    ext: false,
                    key_ops: ["deriveKey"],
                    kty: "EC",
                    x: this.x,
                    y: this.y,
                    d: this.d,
                },
                {name: "ECDH", namedCurve: "P-256"},
                false,
                ["deriveKey"]
            );
            console.log("Imported private key");
            console.log("importing public key key", their_public_key);
            const their_imported_public_key = await crypto.subtle.importKey(
                "jwk",
                {
                    kty: "EC",
                    crv: "P-256",
                    ext: false,
                    x: their_public_key.x,
                    y: their_public_key.y,
                }, // the public key just doesn't have usages
                {name: "ECDH", namedCurve: "P-256"},
                false,
                [] // the public key just doesn't have usages
            );
            console.log("Imported public key!");
            // deriving key
            console.log("IMPORTED KEYS!");
            const aesKey = await crypto.subtle.deriveKey(
                {
                    name: "ECDH",
                    public: their_imported_public_key,
                },
                my_secret_key,
                {name: "AES-GCM", length: 256},
                false,
                ["encrypt"]
            );

            // in the db this is a unique key but we should make it unique with [receiver_id author_id iv]
            const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits https://crypto.stackexchange.com/questions/41601/aes-gcm-recommended-iv-size-why-12-bytes

            const ciphertext = await crypto.subtle.encrypt(
                {
                    name: "AES-GCM",
                    iv,
                },
                aesKey,
                new TextEncoder().encode(text)
            );
            console.log("encrypted value!", ciphertext);
            console.log("IV!", iv);
            // const key = await crypto.subtle.exportKey("jwk", aesKey);
            // console.log("Using key:", key);
            return {c: ciphertext, iv};
        },
        /**
         * Encrypts a message with the current user's keypair for all the recipients
         * and sends it off
         * Currently this does not send to the creator so it would seem that the message does not exist?
         * We should also send to the creator always.
         *
         * @param {string} text
         * @param { latitude: number; longitude: number } coords
         * @param {{ id: string; x: string; y: string }[]} receivers
         */
        async sendPrivateMessages(
            text: string,
            coords: { latitude: number; longitude: number },
            receivers: { id: string; x: string; y: string }[]
        ): Promise<(string | null)[]> {
            if (!this.d || !this.x || !this.y) throw "no key pair";

            const my_secret_key = {x: this.x, y: this.y, d: this.d} as const;

            console.log("lets go");
            const result = await Promise.allSettled([
                ...receivers.map(async ({id, x, y}) => {
                    const {c, iv} = await this.encrypt(text, {x, y});

                    console.log("ciphertext", c);
                    const c_b64url = base64toBase64Url(base64encode(c));
                    const iv_b64url = base64toBase64Url(base64encode(iv));

                    return $fetch("/api/message", {
                        method: "POST",
                        body: JSON.stringify({
                            text: c_b64url,
                            coords,
                            receiver_id: id,
                            iv: iv_b64url,
                        }),
                    });
                }),
            ]);
            console.log("result of send private messages", result);
            return result.map(({status, value}) => {
                if (status === "fulfilled") return value.id;
                else return null;
            });
        },
    },

    getters: {
        hasKeyPair(): boolean {
            return this.hasPublicKey && this.hasSecretKey;
        },
        hasPublicKey(): boolean {
            return this.x !== null && this.y !== null;
        },
        hasSecretKey(): boolean {
            return this.d !== null;
        },
    },
});

if (import.meta?.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useMe, import.meta.hot));
}
