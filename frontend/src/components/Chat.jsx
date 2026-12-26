import { useEffect, useRef, useState } from "react";
import { getHistory, deleteThread } from "../api/api.js";
import { errorMessage } from "../api/errorMessage.js";
import ApprovalCard from "./ApprovalCard.jsx";
import ChatInput from "./ChatInput.jsx";
import Message from "./Message.jsx";

export default function Chat({
  threadId,
  isNew,
  onBusyChange,
  onSaved,
  onDeleted,
  dark,
  onToggleTheme,
  onOpenMenu,
}) {
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [streaming, setStreaming] = useState(""); // answer as it arrives
  const [status, setStatus] = useState("");
  const controller = useRef(null);
  const partial = useRef("");
  const bottom = useRef(null);
  const composer = useRef(null);

  async function loadHistory() {
    try {
      const data = await getHistory(threadId);
      setMessages(data.messages);
      setPending(data.pending);
    } catch (e) {
      if (e.response?.status === 404) {
        setMessages([]);
        setPending(null);
        setError("This chat no longer exists.");
        onSaved(); // refresh the sidebar
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isNew) loadHistory();
  }, []); // Chat is remounted for each thread

  useEffect(() => {
    bottom.current?.scrollIntoView();
  }, [messages, pending, busy, streaming, status]);

  function showPartial(text) {
    partial.current = text;
    setStreaming(text);
  }

  function handleEvent(event) {
    if (event.type === "token") {
      showPartial(partial.current + event.text);
      setStatus("");
    } else if (event.type === "tool") {
      showPartial(""); // text before a query is not the final answer
      setStatus(event.label);
    }
  }

  // Returns the options that the streaming request needs.
  function start() {
    controller.current = new AbortController();
    setBusy(true);
    onBusyChange(true);
    setError("");
    setStatus("Thinking…");
    showPartial("");
    return { signal: controller.current.signal, onEvent: handleEvent };
  }

  function finish() {
    setBusy(false);
    onBusyChange(false);
    setStatus("");
    showPartial("");
  }

  const addMessage = (role, content) =>
    setMessages((list) => [...list, { role, content }]);

  function handleSend(text) {
    addMessage("user", text);
    return start();
  }

  function handleResult(result) {
    if (result.status === "approval_required") {
      setPending(result.details);
    } else {
      setPending(null);
      addMessage("assistant", result.answer);
    }
    finish();
    onSaved();
  }

  async function handleError(e, { sending }) {
    if (controller.current.signal.aborted) {
      // Stop button: keep what arrived
      if (partial.current)
        addMessage("assistant", `${partial.current}\n\n_(stopped)_`);
      finish();
      onSaved();
      return;
    }
    if (e.response?.status === 409)
      await loadHistory(); // our view was out of date
    else if (sending && !e.delivered) setMessages((list) => list.slice(0, -1));
    setError(e.delivered ? e.message : errorMessage(e));
    finish();
  }
  async function handleDelete() {
    if (!window.confirm("Delete this chat? This cannot be undone.")) return;
    setBusy(true);
    onBusyChange(true);
    setError("");
    try {
      await deleteThread(threadId);
      onBusyChange(false);
      onDeleted(threadId); // App opens a new chat
    } catch (e) {
      setError(errorMessage(e));
      finish();
    }
  }

  // The streaming answer shares a key with the final one, so it animates only once.
  const shown = streaming
    ? [...messages, { role: "assistant", content: streaming, streaming: true }]
    : messages;

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-white dark:bg-[#0a0f18]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-gray-200 dark:border-slate-800 px-4 sm:px-6">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="-ml-2 size-10 shrink-0 cursor-pointer rounded-lg text-xl transition duration-150 hover:bg-gray-100 active:scale-[0.98] motion-reduce:transition-none lg:hidden dark:hover:bg-slate-800"
        >
          ☰
        </button>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight sm:text-base">
          Admin Database Assistant
        </h1>
        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={handleDelete}
              disabled={busy || loading}
              className="shrink-0 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-50 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
            >
              Delete chat
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="grid size-9 place-items-center rounded-lg text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5"
            >
              <g
                className={`origin-center transition duration-300 motion-reduce:transition-none ${dark ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"}`}
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
              </g>
              <path
                className={`origin-center transition duration-300 motion-reduce:transition-none ${dark ? "rotate-90 opacity-0" : "rotate-0 opacity-100"}`}
                d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
              />
            </svg>
          </button>
        </div>
      </header>

      <section className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 py-6">
          {loading && <Message role="status" content="Loading history…" />}
          {!loading && !messages.length && (
            <div className="my-auto flex flex-col items-center gap-2 text-center">
              <h2 className="transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none text-2xl font-semibold tracking-tight">
                Hello
              </h2>
              <p
                role="status"
                className="transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none delay-150 motion-reduce:delay-0 text-base leading-7 text-gray-600 dark:text-slate-400"
              >
                Ask a question about your data.
              </p>
              <div className="transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none delay-300 motion-reduce:delay-0">
                <button
                  type="button"
                  onClick={() =>
                    composer.current.querySelector("textarea").focus()
                  }
                  className="mt-3 px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold text-gray-800 dark:text-slate-50 hover:bg-gray-100 dark:hover:bg-slate-800 active:bg-gray-200 dark:active:bg-slate-700 disabled:opacity-50 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
                >
                  Get started
                </button>
              </div>
            </div>
          )}
          {shown.map((m, i) => (
            <Message
              key={i}
              role={m.role}
              content={m.content}
              streaming={m.streaming}
            />
          ))}
          {pending && (
            <ApprovalCard
              threadId={threadId}
              approval={pending}
              busy={busy}
              onStart={start}
              onResult={handleResult}
              onError={(e) => handleError(e, { sending: false })}
            />
          )}
          {status && <Message role="status" content={status} />}
          <div ref={bottom} />
        </div>
      </section>

      <div
        ref={composer}
        className="shrink-0 border-t border-gray-200 dark:border-slate-800 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-4 dark:bg-slate-900"
      >
        {error && (
          <div className="mx-auto mb-3 w-full max-w-3xl">
            <Message role="error" content={error} />
          </div>
        )}
        <ChatInput
          threadId={threadId}
          busy={busy}
          onStop={() => controller.current.abort()}
          disabled={busy || loading || !!pending}
          placeholder={
            pending
              ? "Approve or reject the request first"
              : "Ask about your data"
          }
          onStart={handleSend}
          onResult={handleResult}
          onError={(e) => handleError(e, { sending: true })}
        />
      </div>
    </main>
  );
}
