<template>
  <br/>
  <hi-there></hi-there>
  <!--  Others public keys you have -->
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
  <van-field label="Message" colon type="textarea" autosize v-model="message"/>
  <van-field label="iv" disabled colon type="textarea" autosize v-model="iv"/>

  <van-field
      label="Ciphertext"
      colon
      type="textarea"
      autosize
      v-model="ciphtertext"
      disabled
  />

  <van-field
      label="Decrypted Ciphertext"
      colon
      type="textarea"
      autosize
      v-model="decryptedciphertexttext"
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
  >
    Send
  </van-button>
  {{ MyPublicKey }}
  <br/>
  <van-field label="Message" colon type="textarea" autosize v-model="message"/>
  <van-field
      label="Ciphertext"
      disabled
      colon
      type="textarea"
      autosize
      v-model="encodedrawciphertext"
  />
  <van-field
      label="base64"
      disabled
      colon
      type="textarea"
      autosize
      v-model="cipertext_base64"
  />
  <van-field
      label="base64URL"
      disabled
      colon
      type="textarea"
      autosize
      v-model="cipertext_base64url"
  />
  <van-field
      label="back to base64"
      disabled
      colon
      type="textarea"
      autosize
      v-model="cipertext_base642"
  />
  <van-field
      label="back to ciphertext"
      disabled
      colon
      type="textarea"
      autosize
      v-model="ciphertext2encoded"
  />
</template>

<script setup lang="ts">
import {Repository, useRepo} from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import {useMe} from "~/stores/me";
import {
  encode as base64encode,
  decode as base64decode,
} from "base64-arraybuffer";


let Humans: Repository<LeaveAMessage_Human>;

const encodedrawciphertext = computed(() => {
  return new TextDecoder().decode(ciphtertextraw.value);
});

const cipertext_base64 = computed(() =>
    ciphtertextarray ? base64encode(ciphtertextarray.value) : ""
);
const cipertext_base64url = computed(() =>
    base64toBase64Url(cipertext_base64.value)
);
const cipertext_base642 = computed(() =>
    base64UrlToBase64(cipertext_base64url.value)
);
const ciphertext2 = computed(() => base64decode(cipertext_base642.value));
const ciphertext2encoded = computed(() =>
    new TextDecoder().decode(ciphertext2.value)
);

onMounted(() => {
  generate();
});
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
const ciphtertextraw = ref<ArrayBuffer | undefined>();
const ciphtertextarray = ref<ArrayBuffer | undefined>();
const decryptedciphertext = ref<ArrayBuffer | undefined>();

const utf8_decoder = new TextDecoder('utf-8');

const decryptedciphertexttext = computed(() => {
  if (decryptedciphertext.value) {
    // Decode the ArrayBuffer into a string
    const decodedString = utf8_decoder.decode(decryptedciphertext.value);


    return decodedString
  } else return "No ciphertext"
})

const MyPrivateKey = ref<CryptoKey>();
const MyPublicKey = ref<CryptoKey>();

const newmessagecounter = ref<number>(0);

const iv = ref<string>();

async function generate() {
  console.log("New key");
  const {publicKey, privateKey} = await crypto.subtle.generateKey(
      {name: "ECDH", namedCurve: "P-256"},
      true,
      ["deriveKey", "deriveBits"]
  );
  MyPrivateKey.value = await crypto.subtle.exportKey("jwk", privateKey);
  MyPublicKey.value = await crypto.subtle.exportKey("jwk", publicKey);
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

const decryptedmessage = watch(message, async () => {

      console.log("message changed");

      if (!Me.d) throw new Error("No secret key");
      if (!Me.x) throw new Error("No public key");
      if (!Me.y) throw new Error("No public key");

      const ciphertext = await encrypt(message.value, {
        their_public_key: {
          x: MyPublicKey.value.x,
          y: MyPublicKey.value.y,
        },
        my_secret_key: {
          x: MyPrivateKey.value.x,
          y: MyPrivateKey.value.y,
          d: MyPrivateKey.value.d,
        },
      });

      console.log("watch got cipehrtext", ciphertext)
      ciphtertext.value = arrayBufferToBase64(ciphertext.c);
      ciphtertextraw.value = ciphertext.c;
      ciphtertextarray.value = ciphertext.c;
      iv.value = arrayBufferToBase64(ciphertext.iv);

      decryptedciphertext.value = await decrypt(ciphertext, {
        their_public_key: {
          x: MyPublicKey.value.x,
          y: MyPublicKey.value.y,
        },
        my_secret_key: {
          x: MyPrivateKey.value.x,
          y: MyPrivateKey.value.y,
          d: MyPrivateKey.value.d,
        }
      })
    });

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

/**
 * Encrypts a message
 * @param message
 * @param keys
 *     their_public_key: { x: string; y: string };
 *     my_secret_key: { x: string; y: string; d: string };
 *   } keys
 */
async function encrypt(
    message: Uint8Array | string,
    keys: {
      their_public_key: { x: string; y: string };
      my_secret_key: { x: string; y: string; d: string };
    }
): Promise<{ c: ArrayBuffer; iv: ArrayBuffer }> {

  console.group("Encryption")
  try {
    console.log("encrypting", message, "with", keys);

    if (typeof message === 'string') {
      console.log("encoding message as uint8array")
      message = new TextEncoder().encode(message)
    }


    console.log("Importing private key");
    const my_secret_key = await crypto.subtle.importKey(
        "jwk",
        {
          crv: "P-256",
          ext: false,
          key_ops: ["deriveKey"],
          kty: "EC",
          x: keys.my_secret_key.x,
          y: keys.my_secret_key.y,
          d: keys.my_secret_key.d,
        },
        {name: "ECDH", namedCurve: "P-256"},
        false,
        ["deriveKey"]
    );
    console.log("Imported private key");
    console.log(
        "importing public key key",
        keys.their_public_key,
        keys.their_public_key.x.length
    );
    const their_public_key = await crypto.subtle.importKey(
        "jwk",
        {
          kty: "EC",
          crv: "P-256",
          ext: true,
          x: "mRBuuxrvM7xy2oc4xZkw_i0JyIiIp_b0Zmnb1RYKZcg",
          y: "emhIhswnvIHICDtkWx4LLWy3HcN-is2l1oN9-r4_ChQ",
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
          public: their_public_key,
        },
        my_secret_key,
        {name: "AES-GCM", length: 256},
        true,
        ["encrypt"]
    );

    const extractedkey = await crypto.subtle.exportKey("jwk", aesKey)
    console.log("AES KEY:", extractedkey.k)

    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96 bits https://crypto.stackexchange.com/questions/41601/aes-gcm-recommended-iv-size-why-12-bytes
    const ciphertext = await crypto.subtle.encrypt(
        {
          name: "AES-GCM",
          iv,
        },
        aesKey,
        message,
    );

    console.log(ciphertext)

    return {c: ciphertext, iv};
  } finally {
    console.groupEnd()
  }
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

      {name: "ECDH", namedCurve: "P-256"},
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

      {name: "ECDH", namedCurve: "P-256"},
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
      {name: "AES-GCM", length: 256},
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
  const send_promises = receivers.map(async ({x, y, id}) => {
    if (!Me.hasSecretKey)
      throw "No private key, generate a key in the profile screen";

    const {c, iv} = await encrypt(text, {
      my_secret_key: {x: Me.x, y: Me.y, d: Me.d},
      their_public_key: {y, x},
    });

    const c_str = arrayBufferToBase64(c);
    const iv_str = arrayBufferToBase64(iv);

    // save messages
  });

  return send_promises;
}


async function decrypt(
    ciphertext: { c: ArrayBuffer, iv: ArrayBuffer },
    keys: {
      their_public_key: { x: string; y: string };
      my_secret_key: { x: string; y: string; d: string };
    }
): Promise<ArrayBuffer> {

  console.group("Decryption")
  try {

    console.log("Importing private key");

    const my_secret_key = await crypto.subtle.importKey(
        "jwk",
        {
          crv: "P-256",
          ext: false,
          key_ops: ["deriveKey"],
          kty: "EC",
          x: keys.my_secret_key.x,
          y: keys.my_secret_key.y,
          d: keys.my_secret_key.d,
        },
        {name: "ECDH", namedCurve: "P-256"},
        false,
        ["deriveKey"]
    );
    console.log("Imported private key");
    console.log(
        "importing public key key",
        keys.their_public_key,
        keys.their_public_key.x.length
    );
    const their_public_key = await crypto.subtle.importKey(
        "jwk",
        {
          kty: "EC",
          crv: "P-256",
          ext: true,
          x: "mRBuuxrvM7xy2oc4xZkw_i0JyIiIp_b0Zmnb1RYKZcg",
          y: "emhIhswnvIHICDtkWx4LLWy3HcN-is2l1oN9-r4_ChQ",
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
          public: their_public_key,
        },
        my_secret_key,
        {name: "AES-GCM", length: 256},
        true,
        ["decrypt"]
    );

    const extractedkey = await crypto.subtle.exportKey("jwk", aesKey)
    console.log("AES KEY:", extractedkey.k)
    console.log("decrypting buffer", ciphertext)


    const plaintext = await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: ciphertext.iv,
        },
        aesKey,
        ciphertext.c,
    );
    return plaintext
  } finally {
    console.groupEnd()
  }
}

</script>

<style scoped></style>
