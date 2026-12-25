import { useState } from "react";
import { sendMessage } from "../api/api.js";

export default function ChatInput({
  threadId,
  busy,
  disabled,
  placeholder,
  onStart,
  onStop,
  onResult,
  onError,
}) {
  const [value, setValue] = useState("");

  async function submit(event) {
    event?.preventDefault();
    const message = value.trim();
    if (!message || disabled) return;
    setValue("");
    const options = onStart(message);
    try {
      onResult(await sendMessage(message, threadId, options));
    } catch (e) {
      // restore the text only if the server never accepted it
      if (!options.signal.aborted && !e.delivered) setValue(message);
      onError(e);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <textarea
        aria-label="Message"
        rows={2}
        maxLength={2000}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2"
      />
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="rounded-lg bg-slate-200 px-4 py-2 font-medium hover:bg-slate-300"
        >
          Stop
        </button>
      ) : (
        <button
          disabled={disabled || !value.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Send
        </button>
      )}
    </form>
  );
}
