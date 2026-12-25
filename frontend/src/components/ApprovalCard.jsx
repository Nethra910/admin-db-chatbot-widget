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
    <div className="shrink-0 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <p className="font-semibold">{approval.reason}</p>
      {approval.requests.map((r, i) => (
        <pre
          key={i}
          className="my-2 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm"
        >
          {r.query ?? `Sample rows from: ${r.table_name}`}
        </pre>
      ))}
      <div className="flex gap-2">
        <button
          onClick={() => decide(true)}
          disabled={busy}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Approve
        </button>
        <button
          onClick={() => decide(false)}
          disabled={busy}
          className="rounded-lg bg-slate-200 px-4 py-2 font-medium hover:bg-slate-300 disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    </div>
  );
}
