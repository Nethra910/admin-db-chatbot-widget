import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Tailwind resets default HTML styles, so Markdown elements are styled here.
const markdownStyles = {
  p: ({ node, ...props }) => <p className="my-1" {...props} />,
  ul: ({ node, ...props }) => <ul className="my-1 list-disc pl-5" {...props} />,
  ol: ({ node, ...props }) => (
    <ol className="my-1 list-decimal pl-5" {...props} />
  ),
  table: ({ node, ...props }) => (
    <table className="my-2 border-collapse" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="border border-slate-300 px-3 py-1 text-left" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="border border-slate-300 px-3 py-1" {...props} />
  ),
  pre: ({ node, ...props }) => (
    <pre
      className="my-2 overflow-x-auto rounded-lg bg-slate-100 p-3 text-sm"
      {...props}
    />
  ),
};

/** role: "user" | "assistant" | "status" | "error" */
export default function Message({ role, content }) {
  if (role === "status" || role === "error") {
    return (
      <p
        role={role === "error" ? "alert" : "status"}
        className={`text-center text-sm ${role === "error" ? "text-red-700" : "text-slate-500"}`}
      >
        {content}
      </p>
    );
  }

  const mine = role === "user";
  return (
    <div
      data-role={role}
      className={`max-w-[85%] shrink-0 overflow-x-auto rounded-xl px-4 py-2 ${
        mine
          ? "self-end whitespace-pre-wrap bg-blue-600 text-white"
          : "self-start bg-white shadow-sm"
      }`}
    >
      {mine ? (
        content
      ) : (
        <Markdown remarkPlugins={[remarkGfm]} components={markdownStyles}>
          {content}
        </Markdown>
      )}
    </div>
  );
}
