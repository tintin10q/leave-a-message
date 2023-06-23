import { acceptHMRUpdate, defineStore } from "pinia";

export const useGui = defineStore("gui", {
  state(): { enabledlocation: boolean } {
    return {
      enabledlocation: false,
    };
  },
});

if (import.meta?.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useGui, import.meta.hot));
}
