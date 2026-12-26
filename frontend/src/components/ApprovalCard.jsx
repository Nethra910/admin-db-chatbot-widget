import { chatApproval } from "../api/api.js";

export default function ApprovalCard({
  threadId,
  approval,
  busy,
  onStart,
  onResult,
  onError,
}) {
  async function decide(approved) {
    const options = onStart(); // { signal, onEvent } for the stream
    try {
      onResult(await chatApproval(approved, threadId, options));
    } catch (e) {
      onError(e);
    }
  }

  return (
    <div className="transition duration-200 ease-out motion-reduce:transition-none starting:scale-95 starting:opacity-0 w-full shrink-0 overflow-hidden rounded-xl border border-amber-300 dark:border-amber-500/30 bg-white dark:bg-slate-900">
      <div className="border-b border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm font-semibold leading-6 text-amber-950 dark:text-amber-500">
        <span className="mb-1 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-500">
          <span
            aria-hidden="true"
            className="size-2 animate-pulse rounded-full bg-amber-500 motion-reduce:animate-none"
          />
          Approval required
        </span>
        <p>{approval.reason}</p>
      </div>
      <div className="space-y-2 p-4">
        {approval.requests.map((r, i) => (
          <pre
            key={i}
            className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-[#0a0f18] p-3 font-mono text-[13px] leading-5 text-gray-800 dark:text-slate-50"
          >
            {r.query ?? `Sample rows from: ${r.table_name}`}
          </pre>
        ))}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            onClick={() => decide(false)}
            disabled={busy}
            className="flex-1 px-4 py-2 sm:flex-none rounded-lg border border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold text-gray-800 dark:text-slate-50 hover:bg-gray-100 dark:hover:bg-slate-800 active:bg-gray-200 dark:active:bg-slate-700 disabled:opacity-50 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
          >
            Reject
          </button>
          <button
            onClick={() => decide(true)}
            disabled={busy}
            className="flex-1 px-4 py-2 sm:flex-none rounded-lg bg-indigo-600 dark:bg-teal-400 text-sm font-semibold text-white dark:text-[#0a0f18] hover:bg-indigo-700 dark:hover:bg-teal-300 active:bg-indigo-800 dark:active:bg-teal-500 disabled:opacity-50 disabled:hover:bg-indigo-600 dark:disabled:hover:bg-teal-400 cursor-pointer transition duration-150 active:scale-[0.98] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-teal-400 disabled:cursor-default"
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
