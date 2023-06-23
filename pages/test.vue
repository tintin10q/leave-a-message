<script setup lang="ts">
import {useMe} from "~/stores/me";

const key = {
  "id": "0b8201ee-805f-4a48-a7ac-95767be06f36",
  "name": "Dunker-giddy-151",
  "email": "quinten.cabo@ru.nl",
  "x": "c0kpoK09Hk0cl5Ubuwpk1SZWf8BMgVu_NTxRjvsgWPU",
  "y": "wInbBSVJIPhuMqQ1wPbQU7g3RjLuoQzsOtRbcwKghiA"
}


async function go() {
  const me = useMe()
  const their_public_key = await crypto.subtle.importKey(
      "jwk",
      {
        kty: "EC",
        crv: "P-256",
        ext: true,
        x: key.x,
        y: key.y,
      }, // the public key just doesn't have usages
      {name: "ECDH", namedCurve: "P-256"},
      true,
      [] // the public key just doesn't have usages
  );

  const our_private_key = await crypto.subtle.importKey(
      "jwk",
      {
        kty: "EC",
        crv: "P-256",
        ext: true,
        x: me.x,
        y: me.y,
        d: me.d
      }, // the public key just doesn't have usages
      {name: "ECDH", namedCurve: "P-256"},
      true,
      ["deriveKey"] // derive key
  );
  console.log(their_public_key)
  console.log(our_private_key)

  const aeskey = await crypto.subtle.deriveKey(
      {
        name: "ECDH",
        public: their_public_key,

      },
      our_private_key,
      {name: "AES-GCM", length: 256},
      true,
      ["encrypt"]
  )

  const r = await crypto.subtle.exportKey("jwk", aeskey,)
  console.log(r.k)


}

</script>

<template>
  hi
  <van-button @click="go">go</van-button>
</template>

<style scoped>

</style>