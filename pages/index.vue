<script setup lang="ts">
import { useCookie } from "#imports";
import { z } from "zod";
import { showNotify } from "vant";
import { useMe } from "~/stores/me";

const emailValidator = z.string().email();
const emailCheck = (email: string) => {
  const r = emailValidator.safeParse(email);
  return r.success;
};

const emailcookie = useCookie("email");
const hastokencookie = useCookie("has-token");

const email = ref<string>(emailcookie.value ?? "");

const loadingEmail = ref<boolean>(false);

async function onSubmit() {
  loadingEmail.value = true;
  emailcookie.value = email.value;
  try {
    const r = await $fetch("/api/startverify", {
      query: { email: email.value },
      method: "PUT",
    });

    showNotify({
      message: r?.message ?? r?.msg,
      type: "success",
    });
  } catch (e) {
    showNotify({
      message: "Something went wrong pls try again",
      type: "danger",
    });
  } finally {
    loadingEmail.value = false;
  }
}

onBeforeMount(() => {
  if (!!hastokencookie.value) {
    const Me = useMe();
    Me.downloadMe();
    Me.generateKey(false);
    const Router = useRouter();
    Router.replace("/location");
  }
});
</script>

<template>
  <van-form @submit="onSubmit">
    <van-cell-group inset>
      <van-field
        v-model="email"
        name="email"
        label="Email"
        placeholder="Email"
        type="email"
        :disabled="loadingEmail"
        :rules="[
          { required: true, message: 'Email is required' },
          {
            validator: emailCheck,
            message: 'Email is invalid',
            required: true,
          },
        ]"
      />
    </van-cell-group>
    <div style="margin: 10px">
      <van-button
        round
        block
        type="primary"
        native-type="submit"
        size="small"
        :loading="loadingEmail"
        loading-text="Sending email"
      >
        Submit
      </van-button>
    </div>
  </van-form>
  {{ emailcookie }}
</template>

<style scoped></style>
