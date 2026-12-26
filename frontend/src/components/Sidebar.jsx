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
  open,
  onClose,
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
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-72 max-w-[85vw] flex-col transition-[translate,visibility] duration-200 ease-out motion-reduce:transition-none lg:visible lg:static lg:shrink-0 lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"} border-r border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900`}
    >
      <div className="flex gap-2 p-3">
        <button
          onClick={onNew}
          disabled={disabled}
          className="w-full px-3 py-2 rounded-lg bg-indigo-600 dark:bg-teal-400 text-sm font-semibold text-white dark:text-[#0a0f18] hover:bg-indigo-700 dark:hover:bg-teal-300 active:bg-indigo-800 dark:active:bg-teal-500 disabled:opacity-50 disabled:hover:bg-indigo-600 dark:disabled:hover:bg-teal-400 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
        >
          New chat
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="size-10 shrink-0 cursor-pointer rounded-lg text-gray-600 transition duration-150 hover:bg-gray-200 active:scale-[0.98] motion-reduce:transition-none lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          ✕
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
            className={`flex shrink-0 items-center rounded-lg border border-transparent transition-colors duration-150 motion-reduce:transition-none hover:border-gray-300 dark:hover:border-slate-700 ${
              t.id === activeId
                ? "bg-indigo-100 dark:bg-teal-400/15 font-medium text-indigo-950 dark:text-teal-400"
                : "text-gray-700 dark:text-slate-400 hover:bg-gray-200/70 dark:hover:bg-slate-800"
            }`}
          >
            <button
              onClick={() => (t.id === activeId ? onClose() : onSelect(t.id))}
              disabled={disabled && t.id !== activeId}
              aria-current={t.id === activeId ? "page" : undefined}
              title={t.title}
              className="min-w-0 flex-1 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 truncate rounded-lg py-2.5 pl-3 pr-1 lg:py-2 text-left text-sm leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
            >
              {t.title}
            </button>
            <button
              onClick={() => remove(t)}
              disabled={disabled}
              aria-label={`Delete ${t.title}`}
              className="mr-1 size-9 lg:size-7 shrink-0 rounded-md text-xs text-gray-500 dark:text-slate-400 hover:bg-red-100 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
            >
              ✕
            </button>
          </div>
        ))}
      </nav>
    </aside>
  );
}
