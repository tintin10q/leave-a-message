<template>
  secret: {{ Me.secret_key }}
  <br />
  <br />
  public: {{ Me.public_key }}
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
  <van-button @click="sendPrivateMessages">Send</van-button>
  <van-button @click="changeIv">ChangeIv</van-button>
  {{ Me.public_key }}
</template>

<script setup lang="ts">
import { useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { useMe } from "~/stores/me";
import { Ref } from "vue";

const Me = useMe();

const message = ref<string>("Message");
const ciphtertext = ref<string>("");

const MyPrivateKey = ref<CryptoKey>();
const MyPublicKey = ref<CryptoKey>();

const newmessagecounter = ref<number>(0);

const Humans = useRepo(LeaveAMessage_Human);
const HumansWithKey = Humans.query()
  .where("x", (x: string) => x !== null)
  .get();

const iv = ref<Uint8Array>();

function changeIv() {
  iv.value = crypto.getRandomValues(new Uint8Array(16));
}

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

// watch(newmessagecounter, async () => {
//   console.log("message changed");
//   const ciphertext = await encrypt(message);
//   ciphtertext.value = arrayBufferToBase64(ciphertext);
// });

watch(message, async () => {
  console.log("message changed");
  if (!iv.value) {
    iv.value = crypto.getRandomValues(new Uint8Array(16));
  }
  iv.value = crypto.getRandomValues(new Uint8Array(16));
  if (!Me.secret_key) throw new Error("No secret key");
  if (!Me.public_key) throw new Error("No public key");
  const ciphertext = await encrypt(message.value, {
    their_public_key: {
      x: Me.public_key.x,
      y: Me.public_key.y,
    },
    my_private_key: {
      x: Me.secret_key.x,
      y: Me.secret_key.y,
      d: Me.secret_key.d,
    },
  });
  ciphtertext.value = arrayBufferToBase64(ciphertext);
});
async function encrypt(
  text: string,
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
  // deriving key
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
  const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits https://crypto.stackexchange.com/questions/41601/aes-gcm-recommended-iv-size-why-12-bytes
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
  receiver_ids: string[]
) {
  const Humans = useRepo(LeaveAMessage_Human);

  const send_promises = receiver_ids.map(async (recipient_id) => {
    const human = Humans.find(recipient_id);
    if (human === null) return null;
    if (human.x === null) return "No x key on human";
    if (human.y === null) return "No y key on human";

    const [their_key, my_key] = await Promise.all([
      crypto.subtle.importKey(
        "jwk",
        {
          kty: "EC",
          crv: "P-384",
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
    console.log("ciphertext", ciphertext);
    // return $fetch("/api/message", {
    //   method: "POST",
    //   body: JSON.stringify({
    //     text: ciphertext,
    //     location,
    //     recipient_id,
    //     iv: new TextDecoder().decode(iv),
    //   }),
    // });
  });

  return send_promises;
}
</script>

<style scoped></style>
