import { computed, onScopeDispose, ref, watch } from "vue";
import { api_http, pathWithId } from "../lib/http.js";
import { showEntryDeleteFlash, showFlash } from "../lib/flash.js";
import { interface_language, translate } from "../lib/translations.js";
import { useAuthStore } from "../stores/auth.js";

export function canModifyEntry(entry) {
  return [0, 1, "0", "1"].includes(entry.status_id);
}

const text = (key, fallback) =>
  translate(key, fallback, interface_language.value);

export function useEntryActions(entries) {
  const auth = useAuthStore();
  const selected = ref(null);
  const editing = ref(false);
  const draft = ref("");
  const busy = ref(false);
  const error = ref("");
  const canSave = computed(
    () => !!selected.value && canModifyEntry(selected.value) &&
      !!draft.value.trim() && draft.value !== selected.value.description,
  );
  let request;

  function open(id, action) {
    if (selected.value || !auth.token || !Number.isSafeInteger(id) || id < 1)
      return;
    const entry = entries.value.find((row) => Number(row.entry_id) === id);
    if (!entry || !["edit", "delete"].includes(action)) return;
    if (!canModifyEntry(entry)) return;
    selected.value = entry;
    editing.value = action === "edit";
    draft.value = editing.value ? (entry.description ?? "") : "";
  }

  function close() {
    request?.abort();
    request = null;
    selected.value = null;
    busy.value = false;
    error.value = "";
    draft.value = "";
  }

  watch(() => auth.token, close, { flush: "sync" });
  onScopeDispose(close);

  function beginRequest() {
    busy.value = true;
    error.value = "";
    request = new AbortController();
    return {
      headers: {
        Authorization: `Bearer ${auth.token}`,
        Accept: "application/json",
      },
      signal: request.signal,
      timeout: 15000,
    };
  }

  async function saveDescription() {
    const entry = selected.value;
    if (!entry || !editing.value || busy.value || !auth.token || !canSave.value)
      return;
    const config = beginRequest();
    const description = draft.value;
    try {
      const path = pathWithId(import.meta.env.VITE_ENTRY_PATH, entry.entry_id);
      const response = await api_http.put(path, { description }, config);
      if (config.signal.aborted) return;
      const updated = response.data?.data ?? response.data;
      if (
        response.data?.success === false ||
        (updated?.entry_id != null &&
          Number(updated.entry_id) !== Number(entry.entry_id)) ||
        (response.status !== 204 &&
          (!updated || typeof updated !== "object" || Array.isArray(updated)))
      ) {
        throw new Error("Unexpected update response");
      }
      entry.description =
        typeof updated?.description === "string"
          ? updated.description
          : description;
      close();
      showFlash("success", text("entry_edit_success", "Description saved."));
    } catch (failure) {
      if (config.signal.aborted) return;
      if (failure.response?.status === 401) return close();
      busy.value = false;
      error.value =
        failure.response?.data?.errors?.description?.[0] ??
        text(
          "entry_edit_error",
          "Could not save the description. Please try again.",
        );
    }
  }

  async function confirmDelete() {
    const entry = selected.value;
    if (!entry || editing.value || busy.value || !auth.token) return;
    if (!canModifyEntry(entry)) {
      close();
      showEntryDeleteFlash("warning");
      return;
    }

    const config = beginRequest();
    const id = Number(entry.entry_id);
    try {
      const confirmPath = pathWithId(
        import.meta.env.VITE_ENTRY_DELETE_CONFIRMATION_PATH,
        id,
      );
      const path = pathWithId(import.meta.env.VITE_ENTRY_DELETE_PATH, id);
      const confirmation = await api_http.post(
        confirmPath,
        { confirm: true },
        config,
      );
      if (config.signal.aborted) return;
      if (!canModifyEntry(entry) || Number(entry.entry_id) !== id) {
        close();
        showEntryDeleteFlash("warning");
        return;
      }
      const proof = confirmation.data?.confirmation_token;
      if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) {
        throw new Error("Invalid deletion confirmation");
      }

      const { data } = await api_http.post(
        path,
        undefined,
        {
          ...config,
          headers: { ...config.headers, "X-Delete-Confirmation": proof },
        },
      );
      if (config.signal.aborted) return;
      if (data?.entry_id !== id || data.status_id !== 6) {
        throw new Error("Unexpected deletion response");
      }
      entry.status_id = data.status_id;
      showEntryDeleteFlash("success");
    } catch (failure) {
      if (config.signal.aborted) return;
      const status = failure.response?.status;
      if (status === 429) {
        showFlash(
          "warning",
          text(
            "entry_delete_limit",
            "Too many attempts. Please try again later.",
          ),
          5000,
        );
      } else if (status !== 401) {
        // The shared Axios handler already handles expired sessions.
        showEntryDeleteFlash(
          [403, 404, 409, 422].includes(status) ? "warning" : "fatal",
        );
      }
    }
    close();
  }

  return {
    selected,
    editing,
    draft,
    busy,
    canSave,
    error,
    open,
    close,
    saveDescription,
    confirmDelete,
  };
}
