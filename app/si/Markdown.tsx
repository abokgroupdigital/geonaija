"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSanitize from "rehype-sanitize";
import { markdownSchema, normalizeMath } from "@/lib/si/markdown-schema";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

/**
 * Renders the model's Markdown the way a chat product does: headings, lists, tables, quotes, code, links and maths.
 * Security: raw HTML is dropped (react-markdown default), the HAST tree is sanitised, only http/https/mailto links
 * survive (opened with rel=noopener noreferrer nofollow), and Markdown images are NOT rendered at all — pictures only
 * appear through the verified, credited image blocks, so a model can never hot-link a tracking pixel or an invented URL.
 */
const SAFE_HREF = /^(https?:|mailto:)/i;

const components: Components = {
  h1: (p) => <h2 className="mb-2 mt-5 font-display text-xl font-bold text-si-ink first:mt-0" {...strip(p)} />,
  h2: (p) => <h2 className="mb-2 mt-5 font-display text-lg font-bold text-si-ink first:mt-0" {...strip(p)} />,
  h3: (p) => <h3 className="mb-1.5 mt-4 font-display text-base font-semibold text-si-ink first:mt-0" {...strip(p)} />,
  h4: (p) => <h4 className="mb-1 mt-3 text-sm font-semibold text-si-ink first:mt-0" {...strip(p)} />,
  p: (p) => <p className="my-2 leading-7 first:mt-0 last:mb-0" {...strip(p)} />,
  ul: (p) => <ul className="my-2 list-disc space-y-1 pl-6 marker:text-si-emerald" {...strip(p)} />,
  ol: (p) => <ol className="my-2 list-decimal space-y-1 pl-6 marker:font-semibold marker:text-si-emerald" {...strip(p)} />,
  li: (p) => <li className="leading-7" {...strip(p)} />,
  strong: (p) => <strong className="font-semibold text-si-ink" {...strip(p)} />,
  hr: () => <hr className="my-4 border-si-line" />,
  blockquote: (p) => <blockquote className="my-3 border-l-4 border-si-emerald/40 bg-si-soft py-1 pl-4 pr-2 text-si-body [&>p]:my-1" {...strip(p)} />,
  a: ({ href, children }) =>
    href && SAFE_HREF.test(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-si-emerald underline decoration-si-emerald/40 underline-offset-2 hover:decoration-si-emerald">{children}</a>
    ) : (
      <span>{children}</span>
    ),
  img: () => null,
  table: (p) => (
    <div className="my-3 max-w-full overflow-x-auto rounded-lg border border-si-line" tabIndex={0} role="region" aria-label="Table (scrolls sideways on small screens)">
      <table className="w-full min-w-max border-collapse text-sm" {...strip(p)} />
    </div>
  ),
  thead: (p) => <thead className="bg-si-soft text-si-ink" {...strip(p)} />,
  th: (p) => <th className="border-b border-si-line px-3 py-2 text-left font-semibold" {...strip(p)} />,
  td: (p) => <td className="border-b border-si-line px-3 py-2 align-top" {...strip(p)} />,
  pre: (p) => <pre className="my-3 max-w-full overflow-x-auto rounded-lg bg-slate-900 p-3 text-[13px] leading-6 text-slate-100" tabIndex={0} {...strip(p)} />,
  code: ({ className, children, ...rest }) => {
    const isBlock = /language-|math-/.test(className ?? "");
    return isBlock ? <code className={className} {...strip(rest)}>{children}</code> : <code className="rounded bg-si-line px-1.5 py-0.5 text-[0.85em] text-si-ink" {...strip(rest)}>{children}</code>;
  },
};

/** react-markdown passes the hast `node` prop; it must not reach the DOM. */
function strip<T extends object>(props: T): Omit<T, "node"> {
  const { node: _node, ...rest } = props as T & { node?: unknown };
  void _node;
  return rest;
}

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="break-words text-[15px] text-si-body">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[[rehypeSanitize, markdownSchema], rehypeKatex]} components={components}>
        {normalizeMath(children)}
      </ReactMarkdown>
    </div>
  );
}
