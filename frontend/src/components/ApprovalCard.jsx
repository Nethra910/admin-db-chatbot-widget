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
    <div className="transition duration-300 ease-out motion-reduce:transition-none starting:scale-95 starting:opacity-0 w-full shrink-0 overflow-hidden rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-gray-900">
      <p className="border-b border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 px-4 py-3 text-sm font-semibold leading-6 text-amber-950 dark:text-amber-100">
        {approval.reason}
      </p>
      <div className="space-y-2 p-4">
        {approval.requests.map((r, i) => (
          <pre
            key={i}
            className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3 font-mono text-[13px] leading-5 text-gray-800 dark:text-gray-200"
          >
            {r.query ?? `Sample rows from: ${r.table_name}`}
          </pre>
        ))}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            onClick={() => decide(false)}
            disabled={busy}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 disabled:opacity-50 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
          >
            Reject
          </button>
          <button
            onClick={() => decide(true)}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 disabled:hover:bg-indigo-600 cursor-pointer transition active:scale-95 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default"
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
