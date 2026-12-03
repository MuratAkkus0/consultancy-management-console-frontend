import {
  buildContractDocxBlob,
  CONTRACT_DOC_NAME_MAP,
  CONTRACT_TEMPLATE_KEYS,
  contractFileName,
  getContractTemplatePath,
  getContractTitle,
} from "./generateContract";
import { defaultPreInterview } from "@/types/preInterview";

const data = { ...defaultPreInterview, firstName: " Ada ", lastName: "Yilmaz", targetEducationType: "yuksek_lisans" };

afterEach(() => {
  delete (globalThis as { fetch?: unknown }).fetch;
});

it("has a template, a title and an admin-only document name for every contract type", () => {
  for (const key of CONTRACT_TEMPLATE_KEYS) {
    expect(getContractTemplatePath(key)).toMatch(/^\/templates\/.+\.docx$/);
    expect(getContractTitle(key)).not.toBe("Hizmet Sözleşmesi");
    expect(CONTRACT_DOC_NAME_MAP[key]).toMatch(/^sozlesme:/);
  }
});

it("falls back to a generic title and no template for unknown types", () => {
  expect(getContractTitle(undefined)).toBe("Hizmet Sözleşmesi");
  expect(getContractTitle("phd")).toBe("Hizmet Sözleşmesi");
  expect(getContractTemplatePath("phd")).toBeNull();
});

describe("contractFileName", () => {
  it("joins the trimmed name, the contract slug and the extension", () => {
    expect(contractFileName(data, "pdf")).toBe("Ada-Yilmaz-yuksek-lisans-sozlesme.pdf");
    expect(contractFileName(data, "docx", "almanca_kursu_a1_a2")).toBe("Ada-Yilmaz-almanca-a1-a2-kurs-sozlesme.docx");
  });

  it("uses a placeholder name and skips an unknown slug", () => {
    expect(contractFileName({ ...defaultPreInterview, targetEducationType: "phd" }, "pdf")).toBe("ogrenci-sozlesme.pdf");
  });
});

describe("buildContractDocxBlob", () => {
  it("rejects an unsupported education type without fetching", async () => {
    const fetchMock = jest.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchMock;
    await expect(buildContractDocxBlob(data, "phd")).rejects.toThrow("Unsupported education type: phd");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports a template that cannot be loaded", async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: false, statusText: "Not Found" });
    (globalThis as { fetch?: unknown }).fetch = fetchMock;
    await expect(buildContractDocxBlob(data)).rejects.toThrow("Failed to load template: Not Found");
    expect(fetchMock).toHaveBeenCalledWith("/templates/yuksek-lisans.docx");
  });
});
