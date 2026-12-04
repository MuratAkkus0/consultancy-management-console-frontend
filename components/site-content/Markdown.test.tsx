import { render } from "@testing-library/react";
import Markdown, { markdownUrlTransform } from "./Markdown";

function html(markdown: string): string {
  const { container } = render(<Markdown>{markdown}</Markdown>);
  return container.innerHTML;
}

describe("Markdown sanitizer", () => {
  it("renders normal Markdown", () => {
    const out = html("# Title\n\nSome **bold** text and a [link](https://example.com).");
    expect(out).toContain("<h1>Title</h1>");
    expect(out).toContain("<strong>bold</strong>");
    expect(out).toContain('href="https://example.com"');
  });

  it("drops raw HTML script tags", () => {
    const { container } = render(<Markdown>{'Hello <script>alert("xss")</script> world'}</Markdown>);
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("<script");
  });

  it("drops a multi-line raw HTML block entirely", () => {
    const { container } = render(
      <Markdown>{'<script>\nalert("xss")\n</script>\n\n<iframe src="https://evil.example"></iframe>'}</Markdown>,
    );
    expect(container.querySelector("script, iframe")).toBeNull();
    expect(container.innerHTML).not.toContain("alert(");
  });

  it("drops raw HTML elements with event handlers", () => {
    const out = html('<img src="x" onerror="alert(1)">\n\n<div onclick="alert(1)">x</div>');
    expect(out).not.toMatch(/onerror|onclick/i);
    expect(out).not.toContain("<img");
  });

  it("removes javascript: and data: links", () => {
    const out = html(
      "[click](javascript:alert(1)) [js2](JaVaScRiPt:alert(1)) [data](data:text/html;base64,PHNjcmlwdD4=) [vb](vbscript:msgbox(1))",
    );
    expect(out).not.toMatch(/javascript:/i);
    expect(out).not.toMatch(/data:text/i);
    expect(out).not.toMatch(/vbscript:/i);
  });

  it("removes javascript: image sources", () => {
    const out = html("![x](javascript:alert(1))");
    expect(out).not.toMatch(/javascript:/i);
  });

  it("keeps safe images and opens external links safely", () => {
    const out = html("![cover](https://cdn.example.com/a.png)\n\n[ext](https://example.org)");
    expect(out).toContain('src="https://cdn.example.com/a.png"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it("allows relative, mailto and tel links", () => {
    expect(markdownUrlTransform("/blog/x", "href")).toBe("/blog/x");
    expect(markdownUrlTransform("mailto:a@b.c", "href")).toBe("mailto:a@b.c");
    expect(markdownUrlTransform("tel:+49123", "href")).toBe("tel:+49123");
    expect(markdownUrlTransform("mailto:a@b.c", "src")).toBeNull();
    expect(markdownUrlTransform("//evil.example/x", "href")).toBeNull();
    expect(markdownUrlTransform("/\\evil.example", "href")).toBeNull();
    expect(markdownUrlTransform("/\t/evil.example", "href")).toBeNull();
  });
});
