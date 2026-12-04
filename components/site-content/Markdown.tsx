import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { safeHref } from "@/lib/site-content/read";

// Blog bodies are stored as raw Markdown (AKK-322 decision log) and rendered
// here only. Defence in depth:
// 1. skipHtml: raw HTML in the Markdown is dropped, never parsed.
// 2. rehype-sanitize (GitHub schema, no `class`/`style`/event handlers).
// 3. urlTransform: links and images keep only safe protocols, so
//    `javascript:`, `vbscript:` and `data:` URLs are removed.

const schema = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto", "tel"],
    src: ["http", "https"],
  },
};

export function markdownUrlTransform(url: string, key: string): string | null {
  const safe = safeHref(url);
  if (!safe) return null;
  if (key === "src" && /^(mailto|tel):/i.test(safe)) return null;
  return safe;
}

const components: Components = {
  a: ({ href, children }) => {
    const external = typeof href === "string" && /^https?:\/\//i.test(href);
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
        {children}
      </a>
    );
  },
  img: ({ src, alt }) =>
    typeof src === "string" && src ? (
      // eslint-disable-next-line @next/next/no-img-element -- arbitrary hosts from content
      <img src={src} alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />
    ) : null,
};

export default function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className ?? "markdown-body"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, schema]]}
        skipHtml
        urlTransform={markdownUrlTransform}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
