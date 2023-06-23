<template>
  <van-cell-group title="Leave a message:" round>
    <van-cell
      clickable
      title="Set expiration time"
      @click="show_experiation_date = true"
    >
      <!--     todo vant also has date range! For planning messages in the future -->
      <template #right-icon>
        <div>
          <span v-if="experiation_date">
            <van-icon
              name="cross"
              style="margin-right: 1rem"
              @click.stop="
                experiation_date = null;
                show_experiation_time = false;
              "
            />
            {{ time_formatter.format(experiation_date) }} -
            {{ experiation_time[0] }}:{{ experiation_time[1] }}
          </span>
          <span v-else style="color: gray; font-size: small">Never</span>
        </div>
      </template>
    </van-cell>
    <van-calendar
      title="Set expiration"
      teleport="body"
      allow-same-day
      v-model:show="show_experiation_date"
      @confirm="onConfirmExperationDate"
      @cancel="show_experiation_date = false"
      :confirm-text="`Choose this day`"
    />
    <van-popup v-model:show="show_experiation_time" round position="bottom">
      <van-time-picker
        v-model="experiation_time"
        title="Choose Time"
        cancel-button-text="Set date"
        confirm-button-text="Confirm"
        @confirm="show_experiation_time = false"
        @cancel="
          show_experiation_time = false;
          show_experiation_date = true;
        "
        :min-hour="min_hour"
        :min-minute="min_minute"
      />
    </van-popup>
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
        v-show="Humans.all().length > 0 && private_message"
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
import { Ref } from "vue";
import { isToday } from "~/utils/time";

let time_formatter = new Intl.DateTimeFormat("en");

const private_message = ref<boolean>(false);
const private_message_checked = ref<string[]>([]);
const message = ref<string>("");

const experiation_time = ref<[string, string]>(["12", "00"]);
const experiation_date = ref<Date | null>();
const min_hour = ref<number>(0);
const min_minute = ref<number>(0);
const show_experiation_date = ref<boolean>(false);
const show_experiation_time = ref<boolean>(false);

function onConfirmExperationDate(date: Date) {
  experiation_date.value = date;
  show_experiation_date.value = false;

  if (isToday(date)) {
    console.log("today");
    experiation_time.value[0] = String(new Date().getHours());
    min_hour.value = new Date().getHours();
    min_minute.value = new Date().getMinutes() + 2;
  } else {
    min_hour.value = 0;
    min_minute.value = 0;
    experiation_time.value[0] = "12";
    experiation_time.value[1] = "00";
  }
  show_experiation_time.value = true;
}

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

const props = defineProps<{
  coords: { latitude: number; longitude: number };
}>();

const emit = defineEmits<{
  (e: "sended", msg: Message): void;
}>();

let Humans: Repository<LeaveAMessage_Human>;
if (process.client) {
  Humans = useRepo(LeaveAMessage_Human);
  const HumansWithKey = Humans.query()
    .where("x", (x: string) => x !== null)
    .get();
}

async function send_public_message(
  text: string,
  coords: { latitude: number; longitude: number }
): Promise<string | undefined> {
  if (!Me.id) throw new Error("You are not logged in");
  let expires_at: number | undefined = undefined;
  if (experiation_date.value) {
    expires_at =
      new Date(
        experiation_date.value.getFullYear(),
        experiation_date.value.getMonth(),
        experiation_date.value.getDate(),
        Number(experiation_time.value[0]),
        Number(experiation_time.value[1])
      ).getTime() / 1000;
  }
  try {
    const r = await $fetch("/api/message", {
      method: "POST",
      body: JSON.stringify({
        text,
        coords: {
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
        expires_at,
      }),
    });
    if ("error" in r) {
      showNotify({ message: r.error, type: "danger" });
      return;
    } else if ("message" in r && r.message === "Message saved!") {
      showNotify({
        message: r.message ?? "Message sent",
        type: "success",
      });
      return r.id;
    }
  } catch (e) {
    try {
      const errorParser = z.object({
        data: z.object({ error: z.string() }),
      });
      const p_e = errorParser.parse(e);
      showNotify({ message: p_e.data.error, type: "danger" });
      return;
    } catch (e) {
      showNotify({
        message: `Something went wrong while saving your message, try again`,
        type: "danger",
      });
    }
  } finally {
    loadingMsgSend.value = false;
  }
}

const ReceiverValidator = z.object({
  id: z.string(),
  x: z.string(),
  y: z.string(),
});
type Reciever = z.infer<typeof ReceiverValidator>;

/**
 * Returns message id of creator if send
 * @param text
 * @param coords
 */
async function send_private_message(
  text: string | Ref<string>,
  coords: { latitude: number; longitude: number }
): Promise<string | undefined> {
  // if we don't have recipients, complain about it
  if (private_message.value && private_message_checked.value.length === 0) {
    showNotify({
      message:
        "You need to select at least one person to send a private message to",
      type: "warning",
    });
    loadingMsgSend.value = false;
    return;
  }
  // if we have recipients, send the message to them
  // Add yourself to the recipients list

  const parsed_receivers: Reciever[] = private_message_checked.value.map(
    JSON.parse
  );
  // if (!parsed_receivers.find((item) => item.id === Me.id)) {
  //   console.log("Adding yourself into list of receivers!");
  //   parsed_receivers.push({ id: Me.id, x: Me.x, y: Me.y });
  // }

  console.log("parsed receivers", parsed_receivers);

  const ids = await Me.sendPrivateMessages(
    message.value,
    { longitude: props.coords.longitude, latitude: props.coords.latitude },
    parsed_receivers // validate
  );
  console.log("ids", ids)

  loadingMsgSend.value = false;
  showNotify({
    message:
      "Send message to " + private_message_checked.value.length + " people",
    type: "success",
  });

  let i = 0;
  for (const parsed_receiver of parsed_receivers) {
    const message_id = ids[i++];
    if (message_id) {
      emit("sended", {
        id: ids[i++],
        created_at: utcsec(),
        text: message.value,
        location: {
          type: "Point",
          coordinates: [props.coords.latitude, props.coords.longitude],
        },
        receiver_id: parsed_receiver.id,
        Human: { id: Me.id, name: Me.name, verified: Me.verified },
      });
    }
  }
}

async function sendMessage() {
  loadingMsgSend.value = true;

  if (!Me.id) {
    showNotify({
      message: "You need to be logged in to send a message",
      type: "warning",
    });
    loadingMsgSend.value = false;
    return;
  }

  console.log("sending message", private_message_checked.value);

  // private message
  let id: string | undefined;
  if (private_message.value) {
    // public message
    await send_private_message(message, props.coords);
    message.value = "";
  } else {
    const id = await send_public_message(message.value, props.coords);
    if (id) {
      emit("sended", {
        id,
        created_at: utcsec(),
        text: message.value,
        location: {
          type: "Point",
          coordinates: [props.coords.latitude, props.coords.longitude],
        },
        Human: { id: Me.id, name: Me.name, verified: Me.verified },
      });
      message.value = "";
    }
  }
}

const Me = useMe();

const loadingMsgSend = ref<boolean>(false);
</script>
