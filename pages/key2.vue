<template>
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
        :name="human.id"
      >
        {{ human.name }}
      </van-checkbox>
    </van-checkbox-group>
  </client-only>
  <van-button @click="generate">Generate key</van-button>
</template>
<script setup lang="ts">
import { Repository, useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { useMe } from "~/stores/me";

const private_message_checked = ref<string[]>([]);

const Me = useMe();

const message = ref<string>("Message");
const ciphtertext = ref<string>("");

const MyPrivateKey = ref<CryptoKey>();
const MyPublicKey = ref<CryptoKey>();

const newmessagecounter = ref<number>(0);

let Humans: Repository<LeaveAMessage_Human>;

if (process.client) {
  Humans = useRepo(LeaveAMessage_Human);
  const HumansWithKey = Humans.query()
    .where("x", (x: string) => x !== null)
    .get();
}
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
</script>
