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
        className="min-w-0 flex-1 resize-none rounded-lg border border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-base leading-6 placeholder:text-gray-500 dark:placeholder:text-slate-400 transition-colors hover:border-gray-400 dark:hover:border-slate-700 focus:border-indigo-600 dark:focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/25 dark:focus:ring-teal-400/25"
      />
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="w-16 shrink-0 sm:w-20 rounded-lg border border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold text-gray-800 dark:text-slate-50 hover:bg-gray-100 dark:hover:bg-slate-800 active:bg-gray-200 dark:active:bg-slate-700 disabled:opacity-50 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
        >
          Stop
        </button>
      ) : (
        <button
          disabled={disabled || !value.trim()}
          className="w-16 shrink-0 sm:w-20 rounded-lg bg-indigo-600 dark:bg-teal-400 text-sm font-semibold text-white dark:text-[#0a0f18] hover:bg-indigo-700 dark:hover:bg-teal-300 active:bg-indigo-800 dark:active:bg-teal-500 disabled:opacity-50 disabled:hover:bg-indigo-600 dark:disabled:hover:bg-teal-400 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
        >
          Send
        </button>
      )}
    </form>
  );
}
