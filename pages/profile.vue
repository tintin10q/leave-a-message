<script setup lang="ts">
import { useMe } from "~/stores/me";
import { showConfirmDialog, showNotify } from "vant";
import { useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { z } from "zod";
import { useThey } from "~/stores/they";
import { loading } from "@nuxt/ui-templates";

const Me = useMe();
const They = useThey();

async function Gen() {
  const k1 = await Me.generateKey();
  const k2 = await Me.generateKey();
  // derive an aes key from the two keys
  console.log(k1);
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: k2.publicKey,
    },
    k1.privateKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt", "encrypt"]
  );
  //
  // // encrypt some data
  const message = "Hello World";
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    new TextEncoder().encode(message)
  );
  console.log("encrypted", encrypted);
  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
    },
    aesKey,
    encrypted
  );
  console.log("decrypted", new TextDecoder().decode(decrypted));
}

const showing = ref<"qr" | "scan" | false>(false);

const Human = useRepo(LeaveAMessage_Human);

const QrResultValidator = z.object({
  x: z.string(),
  y: z.string(),
  id: z.string().uuid(),
});

const onScan = async (result: string) => {
  console.log("result!", result);
  showing.value = false;
  try {
    const parsed = QrResultValidator.parse(JSON.parse(result));
    console.log("parsed", parsed);
    try {
      await crypto.subtle.importKey(
        "jwk",
        {
          kty: "EC",
          crv: "P-256",
          x: parsed.x,
          y: parsed.y,
        },
        {
          name: "ECDH",
          namedCurve: "P-256",
        },
        false,
        []
      );
      console.log("checked", parsed);

      try {
        const they = await They.downloadThey(parsed.id);

        Human.insert({
          id: parsed.id,
          x: parsed.x,
          y: parsed.y,
          name: they.name,
          email: they.email,
        });

        showNotify({
          type: "success",
          message: `Saved Public key of ${they.name}`,
        });
      } catch (e) {
        showNotify({
          type: "danger",
          message: "Failed to download information" + parsed.id,
        });
      }
    } catch (e) {
      console.log(e);
      showNotify({
        type: "danger",
        message: "Failed to check public key",
      });
    }
  } catch (e) {
    showNotify({
      type: "danger",
      message: "Invalid QR Code",
    });
  } finally {
    showing.value = false;
  }
};
const loadingSendEmail = ref<boolean>(false);
function startverify() {
  showConfirmDialog({
    title: "Start Verification",
    message: "Are you sure you want to start verification?",
    confirmButtonText: "Yes",
    cancelButtonText: "No",
  }).then(async () => {
    loadingSendEmail.value = true;
    await Me.startverify();
    loadingSendEmail.value = false;
  });
}

const storedHumans = computed(() => Human.all());
const hasOneHuman = computed(() => {
  return storedHumans.value.length ?? 0 > 0;
});
</script>

<template>
  <div style="justify-content: space-around; display: flex">
    <client-only>
      <div v-if="!showing">
        <van-icon
          name="qr"
          size="100"
          @click="showing = 'qr'"
          v-if="Me.hasPublicKey"
        />
        <van-icon name="scan" size="100" @click="showing = 'scan'" />
      </div>
      <div
        style="
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          align-content: center;
          width: 100vw;
          margin-inline: 2rem;
        "
        v-if="showing === 'scan'"
      >
        <qr-code-stream @decode="onScan" />
        <van-button block style="margin-top: 1rem" @click="showing = false">
          Close Camera
        </van-button>
      </div>
      <div
        v-if="showing === 'qr'"
        style="
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          align-content: center;
          width: 100vw;
          margin-inline: 2rem;
        "
      >
        <qr-code
          :width="300"
          :height="300"
          :value="
            JSON.stringify({
              x: Me.x,
              y: Me.y,
              id: Me.id,
            })
          "
          style="padding: 1rem; background: white"
          :backgroundOptions="{ color: '#ffffff' }"
          :dotsOptions="{
            type: 'dots',
            color: '#26249a',
            gradient: {
              type: 'linear',
              rotation: 0,
              colorStops: [
                { offset: 0, color: '#26249a' },
                { offset: 1, color: 'rgb(176,24,24)' },
              ],
            },
          }"
          myclass="my-qur"
          imgclass="img-qr"
        />

        <van-button block style="margin-top: 1rem" @click="showing = false">
          Close QRCode
        </van-button>
      </div>
    </client-only>
  </div>

  <van-cell-group title="Your information" inset>
    <update-name />
    <van-cell title="Email:">
      <span style="font-size: smaller">
        {{ Me.email }}
      </span>
    </van-cell>
    <van-cell
      title="ID:"
      clickable
      @click="copyTextToClipboard(Me.id)"
      value-class="long-value"
    >
      <template #value>
        <span
          style="overflow: hidden; white-space: nowrap; font-size: smaller"
          >{{ Me.id }}</span
        >
      </template>
    </van-cell>
    <van-cell
      title="Download Your data"
      is-link
      clickable
      @click="Me.downloadMe()"
    />
    <client-only>
      <van-cell title="Stored public keys:">
        {{ storedHumans.length }}
      </van-cell>
    </client-only>
  </van-cell-group>

  <van-cell-group title="Management" inset>
    <van-cell
      title="Send authentication email"
      :clickable="!loadingSendEmail"
      @click="loadingSendEmail ? null : startverify()"
    >
      <template #right-icon>
        <van-loading v-if="loadingSendEmail" />
        <van-icon v-else name="arrow" />
      </template>
    </van-cell>
  </van-cell-group>
  <van-cell-group title="Danger Zone" inset>
    <van-cell
      clickable
      is-link
      title="Sign Out"
      title-style="color:darkred"
      @click="Me.logout()"
    />
    <van-cell
      clickable
      is-link
      title="Generate Keypair"
      @click="
        Me.hasKeyPair
          ? showConfirmDialog({
              title: 'Are you sure?',
              message: 'This will delete your current keypair',
              confirmButtonText: 'Yes',
              cancelButtonText: 'No',
            })
              .then(() => Me.generateKey(true))
              .catch(() => {})
          : Me.generateKey(true)
      "
    />
    <van-cell
      clickable
      is-link
      title="Upload Public Key"
      @click="Me.uploadPublicKey()"
      v-if="Me.hasPublicKey"
    />
    <van-cell
      v-if="hasOneHuman"
      clickable
      is-link
      title="Delete all stored public keys"
      @click="
        showConfirmDialog({
          title: 'Are you sure?',
          message: 'This will delete all stored public keys',
          confirmButtonText: 'Yes',
          cancelButtonText: 'No',
        })
          .then(() => Human?.flush())
          .catch(void 0)
      "
    />
  </van-cell-group>
</template>

<style scoped>
.long-value {
  width: 70rem;
  white-space: nowrap;
}
</style>
