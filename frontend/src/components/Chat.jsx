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

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-3 p-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Admin Database Assistant</h1>
        {messages.length > 0 && (
          <button
            onClick={handleDelete}
            disabled={busy || loading}
            className="rounded-lg px-3 py-1 text-sm text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Delete chat
          </button>
        )}
      </header>

      <section className="flex flex-1 flex-col gap-3 overflow-y-auto">
        {loading && <Message role="status" content="Loading history…" />}
        {!loading && !messages.length && (
          <Message role="status" content="Ask a question about your data." />
        )}
        {messages.map((m, i) => (
          <Message key={i} role={m.role} content={m.content} />
        ))}
        {streaming && <Message role="assistant" content={streaming} />}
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
      </section>

      {error && <Message role="error" content={error} />}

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
    </main>
  );
}
