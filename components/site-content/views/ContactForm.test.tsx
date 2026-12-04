import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import ContactForm, { buildMailto } from "./ContactForm";

const form = {
  title: "Write to us",
  successMessage: "Your mail app opened.",
  submitBtn: "Send",
  fields: {
    fullname: { label: "Name", placeholder: "", error: "Name required" },
    email: { label: "Email", placeholder: "", errorRequired: "Email required", errorInvalid: "Email invalid" },
    phone: { label: "Phone", placeholder: "" },
    interest: { label: "Interest", placeholder: "Pick one", error: "Pick an interest", options: [{ value: "visa", label: "Visa" }] },
    message: { label: "Message", placeholder: "", error: "Message required" },
  },
};


describe("ContactForm", () => {
  it("renders nothing for an address that is not a plain e-mail", () => {
    const { container } = render(<ContactForm form={form} to="a@example.com?cc=evil@x.com" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("validates before opening the mail client", () => {
    render(<ContactForm form={form} to="info@example.com" />);
    fireEvent.click(screen.getByText("Send"));
    expect(screen.getByText("Name required")).toBeInTheDocument();
    expect(screen.getByText("Email required")).toBeInTheDocument();
    expect(screen.getByText("Message required")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("builds a mailto: link with the address as is and the fields encoded", () => {
    const url = buildMailto(" info@example.com ", {
      fullname: "Ada & Co",
      email: "ada@example.org",
      phone: "",
      interest: "Visa",
      message: "Hello?",
    });
    expect(url.startsWith("mailto:info@example.com?subject=")).toBe(true);
    expect(url).toContain(`subject=${encodeURIComponent("Ada & Co — Visa")}`);
    expect(url).toContain(`body=${encodeURIComponent("Hello?\n\nAda & Co\nada@example.org\n")}`);
    expect(buildMailto("a@b.co", { fullname: "X", email: "", phone: "", interest: "", message: "" })).toContain("subject=X&");
  });
});
