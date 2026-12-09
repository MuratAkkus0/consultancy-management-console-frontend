import type { ReactNode } from "react";
import { list, str } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { ContentBanner } from "./common";

// impressum / datenschutz / agb: `{ header, sections: [{ title, content }] }`.
// `content` is plain text with a small, safe subset of Markdown: lines starting
// with "- " become a bulleted list, lines starting with "1. ", "2. " … a numbered
// list, consecutive lines starting with "|" a table (the
// "|---|" separator row is skipped), `**bold**` and `` `code` `` are styled, and
// email addresses become mailto links (wrapped in Cloudflare's `email_off`
// markers so they stay readable text instead of being obfuscated) and
// https:// URLs become links. A blank line ends a list. Everything is
// rendered as React text nodes, never as HTML.

const EMAIL = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const NUMBERED = /^\d+\. /;
const URL_PART = /^https:\/\/[^\s<>"]+$/i;
const INLINE =
  /(\*\*[^*]+\*\*|`[^`]+`|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https:\/\/[^\s<>"]*[^\s<>".,;:)])/gi;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return <code key={i} className="rounded bg-line/40 px-1 text-[0.9em]">{part.slice(1, -1)}</code>;
    }
    if (EMAIL.test(part)) {
      // EMAIL only admits [A-Z0-9._%+-@], so the string is safe as markup.
      const html = `<!--email_off--><a href="mailto:${part}" class="underline underline-offset-2">${part}</a><!--/email_off-->`;
      return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
    }
    if (URL_PART.test(part)) {
      return <a key={i} href={part} className="underline underline-offset-2">{part}</a>;
    }
    return part;
  });
}

function tableCells(row: string): string[] {
  return row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

const isSeparatorRow = (row: string) => /^\|[\s|:-]+\|$/.test(row);

function renderTable(rows: string[], key: string): ReactNode {
  const [head, ...body] = rows.filter((row) => !isSeparatorRow(row));
  return (
    <div key={key} className="mb-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm text-muted">
        <thead>
          <tr>
            {tableCells(head).map((cell, c) => (
              <th key={c} className="border-b border-line px-3 py-2 font-semibold text-ink">{renderInline(cell)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r}>
              {tableCells(row).map((cell, c) => (
                <td key={c} className="border-b border-line px-3 py-2 align-top leading-relaxed">{renderInline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderText(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let items: string[] = [];
  let ordered = false;
  let rows: string[] = [];
  const flush = () => {
    if (items.length) {
      const List = ordered ? "ol" : "ul";
      nodes.push(
        <List
          key={`${List}-${nodes.length}`}
          className={`mb-4 ${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-6 text-muted`}
        >
          {items.map((item, k) => (
            <li key={k} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </List>,
      );
      items = [];
    }
    if (rows.length) {
      nodes.push(renderTable(rows, `table-${nodes.length}`));
      rows = [];
    }
  };
  for (const line of text.split("\n").map((l) => l.trim())) {
    if (!line) {
      flush();
    } else if (line.startsWith("- ") || NUMBERED.test(line)) {
      const isOrdered = !line.startsWith("- ");
      if (rows.length || (items.length && ordered !== isOrdered)) flush();
      ordered = isOrdered;
      items.push(line.replace(isOrdered ? NUMBERED : /^- /, ""));
    } else if (line.startsWith("|")) {
      if (items.length) flush();
      rows.push(line);
    } else {
      flush();
      nodes.push(
        <p key={`p-${nodes.length}`} className="mb-3 leading-relaxed text-muted">
          {renderInline(line)}
        </p>,
      );
    }
  }
  flush();
  return nodes;
}

export default function LegalView({ content }: { content: PageContent }) {
  const sections = list(content, "sections");
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.subtitle")}
      />
      <section className="py-16 md:py-24">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            {sections.map((section, i) => (
              <article key={i} className={i > 0 ? "mt-12 border-t border-line pt-10" : ""}>
                <div className="flex items-start gap-4">
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white sm:flex">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {str(section, "title") && (
                      <h2 className="mb-4 text-xl font-bold text-ink md:text-2xl">{str(section, "title")}</h2>
                    )}
                    {renderText(str(section, "content"))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
