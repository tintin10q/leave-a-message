<template>
  <br />
  <client-only>
    <van-checkbox-group
      v-show="Humans.all().length > 0"
      direction="horizontal"
      v-model="private_message_checked"
      style="
        margin-inline: 1rem;
        border-bottom: #3a3a3c 1px solid;
        padding-bottom: 0.5rem;
      "
    >
      <van-checkbox
        v-for="human in Humans.all()"
        :key="human.id"
        :name="JSON.stringify({ id: human.id, x: human.x, y: human.y })"
      >
        {{ human.name }}
      </van-checkbox>
    </van-checkbox-group>
  </client-only>
  <van-field label="Message" colon type="textarea" autosize v-model="message" />
  <van-field label="iv" disabled colon type="textarea" autosize v-model="iv" />
  <van-field
    label="Ciphertext"
    colon
    type="textarea"
    autosize
    v-model="ciphtertext"
    disabled
  />
  <van-button @click="generate">Generate key</van-button>
  <van-button
    @click="
      sendPrivateMessages(
        message,
        { lati: 32.32, long: 21.32 },
        private_message_checked.map(JSON.parse)
      )
    "
    >Send</van-button
  >
</template>

<script setup lang="ts">
import { Repository, useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { useMe } from "~/stores/me";
let Humans: Repository<LeaveAMessage_Human>;

if (process.client) {
  Humans = useRepo(LeaveAMessage_Human);
  const HumansWithKey = Humans.query()
    .where("x", (x: string) => x !== null)
    .get();
}
const private_message_checked = ref<{ id: string; y: string; x: string }[]>([]);

const Me = useMe();

const message = ref<string>("Message");
const ciphtertext = ref<string>("");

const MyPrivateKey = ref<CryptoKey>();
const MyPublicKey = ref<CryptoKey>();

const newmessagecounter = ref<number>(0);

const iv = ref<string>();

async function generate() {
  console.log("New key");
  const { publicKey, privateKey } = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"]
  );
  MyPrivateKey.value = privateKey;
  MyPublicKey.value = publicKey;
  newmessagecounter.value++;
}

// onMounted(() => {
//   generate();
//   message.value = "message";
// });

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  var binary = "";
  var bytes = new Uint8Array(buffer);
  var len = bytes.byteLength;
  for (var i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

watch(message, async () => {
  console.log("message changed");
  if (!Me.secret_key) throw new Error("No secret key");
  if (!Me.public_key) throw new Error("No public key");

  const ciphertext = await encrypt(message.value, {
    their_public_key: {
      x: Me.public_key.x,
      y: Me.public_key.y,
    },
    my_secret_key: {
      x: Me.secret_key.x,
      y: Me.secret_key.y,
      d: Me.secret_key.d,
    },
  });
  ciphtertext.value = arrayBufferToBase64(ciphertext.c);
  iv.value = arrayBufferToBase64(ciphertext.iv);
});

/**
 * Encrypts a message
 * @param text
 * @param keys
 */
async function encrypt(
  text: string,
  keys: {
    their_public_key: { x: string; y: string };
    my_secret_key: { x: string; y: string; d: string };
  }
): Promise<{ c: ArrayBuffer; iv: ArrayBuffer }> {
  console.log("encrypting", text, "with", keys);
  const their_public_key = await crypto.subtle.importKey(
    "jwk",
    {
      crv: "P-256",
      ext: true,
      key_ops: ["deriveKey"],
      kty: "EC",
      x: keys.their_public_key.x,
      y: keys.their_public_key.y,
    },

    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey"]
  );
  console.log("Imported public key!");
  const my_secret_key = await crypto.subtle.importKey(
    "jwk",
    {
      crv: "P-256",
      ext: true,
      key_ops: ["deriveKey"],
      kty: "EC",
      x: keys.my_secret_key.x,
      y: keys.my_secret_key.y,
      d: keys.my_secret_key.d,
    },
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey"]
  );
  // deriving key
  console.log("IMPORTED KEYS!");
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: their_public_key,
    },
    my_secret_key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
  const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits https://crypto.stackexchange.com/questions/41601/aes-gcm-recommended-iv-size-why-12-bytes
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    new TextEncoder().encode(text)
  );
  return { c: ciphertext, iv };
}

async function encrypt_with_own_iv(
  text: string,
  iv: Uint8Array,
  keys: {
    their_public_key: { x: string; y: string };
    my_private_key: { x: string; y: string; d: string };
  }
): Promise<ArrayBuffer> {
  console.log("encrypting", text);
  if (!MyPrivateKey.value) {
    await generate();
  }
  if (!MyPrivateKey.value) {
    throw new Error("no private key");
  }
  console.log("importing key");
  // const a_public_key = await crypto.subtle.exportKey("jwk", MyPublicKey.value);
  // a_public_key.key_ops.push("deriveKey", "deriveBits");
  // console.log(a_public_key.x.length, Me.public_key.x.length);
  const their_public_key = await crypto.subtle.importKey(
    "jwk",
    {
      crv: "P-256",
      ext: true,
      key_ops: ["deriveKey"],
      kty: "EC",
      x: keys.their_public_key.x,
      y: keys.their_public_key.y,
    },

    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey"]
  );
  const my_private_key = await crypto.subtle.importKey(
    "jwk",
    {
      crv: "P-256",
      ext: true,
      key_ops: ["deriveKey"],
      kty: "EC",
      x: keys.my_private_key.x,
      y: keys.my_private_key.y,
      d: keys.my_private_key.d,
    },

    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey"]
  );
  console.log("their_public_key", their_public_key);
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: MyPublicKey.value,
    },
    my_private_key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
  // const iv = crypto.getRandomValues(new Uint8Array(128));
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    new TextEncoder().encode(text)
  );
  return ciphertext;
}

async function sendPrivateMessages(
  text: string,
  location: { lati: number; long: number },
  receivers: { id: string; x: string; y: string }[]
) {
  const send_promises = receivers.map(async ({ x, y, id }) => {
    if (!Me.secret_key)
      throw "No private key, generate a key in the profile screen";
    const { c, iv } = await encrypt(text, {
      my_secret_key: Me.secret_key,
      their_public_key: { y, x },
    });

    const c_str = arrayBufferToBase64(c);
    const iv_str = arrayBufferToBase64(iv);

    // save messages
  });

  return send_promises;
}
</script>

<style scoped></style>
