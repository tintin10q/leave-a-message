<template>
  <van-cell-group title="Leave a message:" round>
    <van-cell
      :title="`Private Message ${private_message ? '🔒' : '🔓'}`"
      :border="false"
    >
      <template #right-icon>
        <van-switch v-model="private_message"></van-switch>
      </template>
    </van-cell>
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
    <van-row
      justify="center"
      v-show="private_message && Humans.all().length === 0"
    >
      <span style="color: gray; font-size: smaller">
        <i>No public keys on keychain</i>
      </span>
    </van-row>
    <van-form>
      <van-field
        :disabled="loadingMsgSend"
        label-align="top"
        colon
        v-model="message"
        type="textarea"
        autosize
        rows="2"
        placeholder="What is happening around you? (message)"
      ></van-field>
    </van-form>
    <van-row justify="center">
      <van-button
        loading-text="Saving message"
        :loading="loadingMsgSend"
        type="primary"
        v-show="message"
        native-type="submit"
        @click="sendMessage"
        block
      >
        Leave your message
      </van-button>
    </van-row>
  </van-cell-group>
</template>

<script setup lang="ts">
import { ref } from "@vue/reactivity";
import { Repository, useRepo } from "pinia-orm";
import LeaveAMessage_Human from "~/stores/models/Human";
import { showNotify } from "vant";
import { useMe } from "~/stores/me";
import { z } from "zod";

const private_message = ref<boolean>(false);
const private_message_checked = ref<string[]>([]);
const message = ref<string>("");

let Humans: Repository<LeaveAMessage_Human>;
if (process.client) {
  Humans = useRepo(LeaveAMessage_Human);
  const HumansWithKey = Humans.query()
    .where("x", (x: string) => x !== null)
    .get();
}
async function sendMessage() {
  console.log(location.value);
  loadingMsgSend.value = true;

  console.log("sending message", private_message_checked.value);

  if (private_message.value && private_message_checked.value.length === 0) {
    showNotify({
      message:
        "You need to select at least one person to send a private message to",
      type: "warning",
    });
    loadingMsgSend.value = false;
    return;
  }
  // private message
  else if (private_message.value && private_message_checked.value.length > 0) {
    showNotify({
      message: "Send message to " + private_message_checked.value.join(", "),
      type: "success",
    });

    const message_p = await Me.sendPrivateMessages(
      message.value,
      {
        lati: location.value?.coords.latitude,
        long: location.value?.coords.longitude,
      },
      private_message_checked.value
    );
    console.log(message_p);

    loadingMsgSend.value = false;
    return;
    // public message
  } else {
    try {
      const r = await $fetch("/api/message", {
        method: "POST",
        body: JSON.stringify({
          text: message.value,
          location: {
            lati: coords.value?.latitude,
            long: coords.value?.longitude,
          },
        }),
      });
      showNotify({
        message: r?.message ?? "Message sent",
        type: "success",
      });
      message.value = "";
    } catch {
      showNotify({
        message: `Something went wrong while saving your message, try again`,
        type: "danger",
      });
    } finally {
      loadingMsgSend.value = false;
    }
  }
  await getMessages();
}

const Me = useMe();

const messageValidator = z.object({
  id: z.string().uuid(),
  text: z.string().min(1).max(1000),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.array(z.number().min(-200).max(200)),
  }),
  created_at: z.number().int(),
  Human: z.object({
    name: z.string(),
    id: z.string(),
    verified: z.boolean(),
  }),
});
const MessagesValidator = z.array(messageValidator);
type Message = z.infer<typeof messageValidator>;





const loadingMsgSend = ref<boolean>(false);
</script>
