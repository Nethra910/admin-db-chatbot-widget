import { useEffect, useState } from "react";
import { deleteThread, listThreads } from "../api/api.js";
import { errorMessage } from "../api/errorMessage.js";

export default function Sidebar({
  activeId,
  disabled,
  refreshKey,
  onSelect,
  onNew,
  onDeleted,
}) {
  const [threads, setThreads] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listThreads()
      .then((data) => {
        if (cancelled) return;
        setThreads(data.threads);
        setError("");
      })
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function remove(thread) {
    if (!window.confirm(`Delete "${thread.title}"? This cannot be undone.`))
      return;
    try {
      await deleteThread(thread.id);
      setThreads((list) => list.filter((t) => t.id !== thread.id));
      setError("");
      onDeleted(thread.id);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <aside className="flex w-36 shrink-0 flex-col gap-2 overflow-y-auto bg-slate-200 p-3 sm:w-64">
      <button
        onClick={onNew}
        disabled={disabled}
        className="rounded-lg bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        New chat
      </button>

      {error && <p className="text-sm text-red-700">{error}</p>}

      {threads.map((t) => (
        <div
          key={t.id}
          className={`flex shrink-0 items-center rounded-lg ${
            t.id === activeId ? "bg-white shadow-sm" : "hover:bg-slate-300"
          }`}
        >
          <button
            onClick={() => onSelect(t.id)}
            disabled={disabled || t.id === activeId}
            className="min-w-0 flex-1 truncate px-3 py-2 text-left"
          >
            {t.title}
          </button>
          <button
            onClick={() => remove(t)}
            disabled={disabled}
            aria-label={`Delete ${t.title}`}
            className="px-3 py-2 text-slate-400 hover:text-red-600 disabled:opacity-50"
          >
            ✕
          </button>
        </div>
      ))}
    </aside>
  );
}
