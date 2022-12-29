<template>
  <van-field
    v-model="firstname"
    label="Your Name"
    placeholder="Your new name"
    :size="String(maxlength)"
    :maxlength="maxlength"
    :rules="nameRules"
    :show-word-limit="nameChanged"
    colon
    :error="invalidName"
    :input-align="nameChanged ? 'left' : 'right'"
    @start-validate="startValidation"
    @end-validate="endValidation"
  >
    <template #button v-if="nameChanged">
      <van-button
        size="small"
        type="primary"
        :loading="loadingNameChange"
        loading-text="Saving name"
        :disabled="invalidName"
        @click="sync_name"
      >
        Save
      </van-button>
    </template>
  </van-field>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

const Me = useMe();

onMounted(() => {
  firstname.value = Me.name;
  oldFirstname.value = Me.name;
});
const startValidation = () => {
  invalidName.value = false;
  console.log("Start validation");
};

const endValidation = ({
  status,
  passed,
}: {
  status: FieldValidationStatus;
  passed: boolean;
}) => {
  if (status === "failed" && !passed) {
    invalidName.value = true;
  }
};
const firstname = ref("");
const oldFirstname = ref("");
const invalidName = ref(false);
const loadingNameChange = ref(false);
const nameChanged = computed(() => !(firstname.value === oldFirstname.value));

const maxlength = 22;
import { FieldRule, FieldValidationStatus, showNotify } from "vant";
import { useMe } from "~/stores/me";
import username_blacklist from "~/server/utils/username_blacklist";
const nameRules: FieldRule[] = [
  {
    validator(value: any, rule: FieldRule) {
      if (typeof value !== "string") return "You can only have string names";
      if (!value.length) return "You can not have an empty name";
      if (value.length > 22) return "Name is too long";
      if (value.includes("\n")) "Name cannot contain newlines";
      if (/[	                　]+/.test(value)) return "Invalid name";

      if (username_blacklist.has(value)) return "Invalid name";

      return true;
    },
  },
];

async function sync_name() {
  loadingNameChange.value = true;
  try {
    const r = await Me.setName(firstname.value);
    if (r.ok) {
      oldFirstname.value = firstname.value;
    } else {
      if (r.status === 422) {
        showNotify({
          message: "You can't use this name",
          type: "danger",
        });
      }
      if (r.status === 400) {
        showNotify({
          message: "Invalid name",
          type: "danger",
        });
      }
    }
  } finally {
    loadingNameChange.value = false;
  }
}
</script>

<style>
van-field {
  margin-bottom: 16px;
}
van-field__input {
  font-size: 14px;
  color: #333;
}
van-field__label {
  font-size: 14px;
  color: #999;
}
van-field__error-text {
  font-size: 12px;
  color: #f44;
}
van-button {
  margin-left: 8px;
}
</style>
