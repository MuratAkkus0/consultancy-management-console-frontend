import "@testing-library/jest-dom";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ContentForm, { blankCopy, humanize } from "./ContentForm";
import type { PageContent } from "@/lib/site-content/types";

const translate = (key: string) => key;
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate }));

const initial: PageContent = {
  header: { badge: "Badge", title: "Title", subtitle: "A subtitle" },
  stats: [
    { label: "Students", value: 10, suffix: "+" },
    { label: "Countries", value: 5, suffix: "" },
  ],
  seo: { title: "SEO title", description: "SEO description" },
};

let latest: PageContent = initial;

function Harness() {
  const [value, setValue] = useState<PageContent>(initial);
  return (
    <ContentForm
      value={value}
      onChange={(next) => {
        latest = next;
        setValue(next);
      }}
    />
  );
}

beforeEach(() => {
  latest = initial;
});

describe("ContentForm", () => {
  it("renders an input per text field, following the content shape", () => {
    render(<Harness />);
    expect(screen.getByLabelText("Badge")).toHaveValue("Badge");
    expect(screen.getByText("SEO")).toBeInTheDocument();
    // `subtitle` is a long-text key, so it gets a textarea.
    expect(screen.getByDisplayValue("A subtitle").tagName).toBe("TEXTAREA");
  });

  it("edits a nested string without touching the rest", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Badge"), { target: { value: "New badge" } });
    expect(latest.header).toEqual({ badge: "New badge", title: "Title", subtitle: "A subtitle" });
    expect(latest.stats).toEqual(initial.stats);
  });

  it("edits numbers as numbers", () => {
    render(<Harness />);
    fireEvent.change(screen.getByDisplayValue("10"), { target: { value: "12" } });
    expect((latest.stats as { value: number }[])[0].value).toBe(12);
  });

  it("adds an empty item with the same shape to a repeatable section", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("addItem"));
    expect(latest.stats).toHaveLength(3);
    expect((latest.stats as unknown[])[2]).toEqual({ label: "", value: 0, suffix: "" });
  });

  it("removes and reorders items", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByLabelText("moveDown")[0]);
    expect((latest.stats as { label: string }[]).map((s) => s.label)).toEqual(["Countries", "Students"]);
    fireEvent.click(screen.getAllByLabelText("removeItem")[0]);
    expect((latest.stats as { label: string }[]).map((s) => s.label)).toEqual(["Students"]);
  });

  it("shows a message for empty content", () => {
    render(<ContentForm value={{}} onChange={() => {}} />);
    expect(screen.getByText("empty")).toBeInTheDocument();
  });
});

describe("helpers", () => {
  it("humanizes keys", () => {
    expect(humanize("titleHighlight")).toBe("Title highlight");
    expect(humanize("success-stories")).toBe("Success stories");
    expect(humanize("seo")).toBe("SEO");
  });

  it("blanks every leaf and keeps one array item as the template", () => {
    expect(blankCopy({ a: "x", b: 2, c: true, d: null, e: [{ f: "g" }, { f: "h" }], g: [] })).toEqual({
      a: "",
      b: 0,
      c: false,
      d: null,
      e: [{ f: "" }],
      g: [],
    });
  });
});
