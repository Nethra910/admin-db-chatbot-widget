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
    <form
      onSubmit={submit}
      className="mx-auto flex w-full max-w-3xl items-stretch gap-2"
    >
      <textarea
        aria-label="Message"
        rows={2}
        maxLength={2000}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        className="min-w-0 flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-base leading-6 placeholder:text-gray-500 dark:placeholder:text-gray-400 transition-colors hover:border-gray-400 dark:hover:border-gray-500 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/25"
      />
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="w-16 shrink-0 sm:w-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 disabled:opacity-50 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
        >
          Stop
        </button>
      ) : (
        <button
          disabled={disabled || !value.trim()}
          className="w-16 shrink-0 sm:w-20 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 disabled:hover:bg-indigo-600 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
        >
          Send
        </button>
      )}
    </form>
  );
}
