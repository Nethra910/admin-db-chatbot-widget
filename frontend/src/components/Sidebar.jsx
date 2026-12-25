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
    <aside className="flex w-36 shrink-0 flex-col border-r border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 sm:w-64">
      <div className="p-3">
        <button
          onClick={onNew}
          disabled={disabled}
          className="w-full px-3 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 disabled:hover:bg-indigo-600 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
        >
          New chat
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mx-3 mb-2 text-sm leading-5 text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      )}

      <nav
        aria-label="Chats"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-3"
      >
        {threads.map((t) => (
          <div
            key={t.id}
            className={`flex shrink-0 items-center rounded-lg transition-colors ${
              t.id === activeId
                ? "bg-indigo-100 dark:bg-indigo-950 font-medium text-indigo-950 dark:text-indigo-100"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800"
            }`}
          >
            <button
              onClick={() => onSelect(t.id)}
              disabled={disabled || t.id === activeId}
              title={t.title}
              className="min-w-0 flex-1 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 truncate rounded-lg py-2 pl-3 pr-1 text-left text-sm leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
            >
              {t.title}
            </button>
            <button
              onClick={() => remove(t)}
              disabled={disabled}
              aria-label={`Delete ${t.title}`}
              className="mr-1 size-7 shrink-0 rounded-md text-xs text-gray-500 dark:text-gray-400 hover:bg-red-100 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
            >
              ✕
            </button>
          </div>
        ))}
      </nav>
    </aside>
  );
}
