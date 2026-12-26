import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

function Heading({ children }: { children?: ReactNode }) {
  return <p className="font-semibold">{children}</p>;
}

const COMPONENTS: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="list-decimal space-y-1 pl-5">
      {children}
    </ol>
  ),
  table: ({ children }) => (
    <div tabIndex={0} role="group" aria-label="Table" className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="py-1.5 pr-4 font-medium">{children}</th>,
  td: ({ children }) => (
    <td className="border-t border-zinc-100 py-1.5 pr-4 align-top dark:border-zinc-800">
      {children}
    </td>
  ),
};

/** Links and images are left out, because loading or following one could leak what was asked. */
const ALLOWED = [
  ...["h1", "h2", "h3", "h4", "h5", "h6", "p", "strong", "em", "del", "code", "pre", "br", "hr"],
  ...["ul", "ol", "li", "blockquote", "table", "thead", "tbody", "tr", "th", "td"],
];

// Two spaces at the end of a line ask for a break, but line breaks are kept anyway.
const TRAILING_SPACES = /[ \t]+$/gm;

export default function AnswerMarkdown({ text }: { text: string }) {
  return (
    <div className="space-y-3 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={COMPONENTS}
        allowedElements={ALLOWED}
        unwrapDisallowed
      >
        {text.replace(TRAILING_SPACES, "")}
      </ReactMarkdown>
    </div>
  );
}
