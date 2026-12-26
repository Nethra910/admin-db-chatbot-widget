import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Tailwind resets default HTML styles, so Markdown elements are styled here.
const style =
  (Tag, className) =>
  ({ node, ...props }) => <Tag {...props} className={className} />;

const markdownStyles = {
  h1: style("h2", "mb-2 mt-4 text-lg font-semibold first:mt-0"),
  h2: style("h3", "mb-2 mt-4 text-base font-semibold first:mt-0"),
  h3: style("h4", "mb-1 mt-3 font-semibold first:mt-0"),
  p: style("p", "my-2 first:mt-0 last:mb-0"),
  ul: style("ul", "my-2 list-disc space-y-1 pl-5"),
  ol: style("ol", "my-2 list-decimal space-y-1 pl-5"),
  a: style(
    "a",
    "font-medium text-indigo-700 dark:text-teal-400 underline underline-offset-2 transition-colors hover:text-indigo-900 dark:hover:text-teal-300",
  ),
  code: style(
    "code",
    "rounded bg-gray-200 dark:bg-slate-800 px-1 py-0.5 font-mono text-[13px]",
  ),
  table: style(
    "table",
    "my-3 border-collapse bg-white dark:bg-slate-900 text-sm leading-6",
  ),
  th: style(
    "th",
    "border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900 px-3 py-1.5 text-left font-semibold",
  ),
  td: style(
    "td",
    "border border-gray-200 dark:border-slate-800 px-3 py-1.5 tabular-nums",
  ),
  pre: style(
    "pre",
    "my-3 overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-[13px] leading-5 [&_code]:bg-transparent [&_code]:p-0",
  ),
};

/** role: "user" | "assistant" | "status" | "error" */
export default function Message({ role, content, streaming }) {
  if (role === "status" || role === "error") {
    return (
      <p
        role={role === "error" ? "alert" : "status"}
        className={
          role === "error"
            ? "rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 px-3 py-2 text-center text-sm text-red-800 dark:text-red-200"
            : "text-center text-sm text-gray-500 dark:text-slate-400"
        }
      >
        {content}
        {role === "status" && (
          <span aria-hidden="true" className="ml-2 inline-flex gap-1">
            {["", "[animation-delay:150ms]", "[animation-delay:300ms]"].map(
              (delay) => (
                <span
                  key={delay}
                  className={`size-1.5 animate-bounce rounded-full bg-[#2dd4bf] motion-reduce:animate-none ${delay}`}
                />
              ),
            )}
          </span>
        )}
      </p>
    );
  }

  const mine = role === "user";
  return (
    <div
      data-role={role}
      className={`transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0 max-w-[90%] shrink-0 overflow-x-auto break-words rounded-2xl px-4 py-3 text-[15px] leading-7 sm:max-w-[85%] ${
        mine
          ? "self-end whitespace-pre-wrap rounded-br-md bg-indigo-600 dark:bg-teal-400 text-white dark:text-[#0a0f18]"
          : "self-start rounded-bl-md bg-gray-100 dark:bg-slate-900 text-gray-900 dark:text-slate-50"
      }`}
    >
      {mine ? (
        content
      ) : (
        <div
          className={
            streaming
              ? "[&>:last-child]:after:ml-1 [&>:last-child]:after:inline-block [&>:last-child]:after:h-4 [&>:last-child]:after:w-1.5 [&>:last-child]:after:align-middle [&>:last-child]:after:bg-[#2dd4bf] [&>:last-child]:after:content-[''] [&>:last-child]:after:animate-blink motion-reduce:[&>:last-child]:after:animate-none"
              : undefined
          }
        >
          <Markdown remarkPlugins={[remarkGfm]} components={markdownStyles}>
            {content}
          </Markdown>
        </div>
      )}
    </div>
  );
}
