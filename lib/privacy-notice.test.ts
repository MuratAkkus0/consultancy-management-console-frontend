jest.mock("@/lib/site-config", () => ({
  ORG_PRIVACY_URL: "https://agentur.example/datenschutz",
}));

import { buildPrivacyNoticeAck, parseAckText, PRIVACY_NOTICE_VERSION } from "./privacy-notice";

describe("parseAckText", () => {
  it("fills {org} and splits out the link", () => {
    expect(
      parseAckText("Ich habe die <link>Datenschutzhinweise</link> von {org} zur Kenntnis genommen.", "Agentur X"),
    ).toEqual([
      { kind: "text", text: "Ich habe die " },
      { kind: "link", text: "Datenschutzhinweise" },
      { kind: "text", text: " von Agentur X zur Kenntnis genommen." },
    ]);
  });

  it("handles a link at the start or end (TR word order)", () => {
    expect(parseAckText("{org} tarafından sunulan <link>aydınlatma metnini</link>", "Ajans")).toEqual([
      { kind: "text", text: "Ajans tarafından sunulan " },
      { kind: "link", text: "aydınlatma metnini" },
    ]);
    expect(parseAckText("<link>x</link> y", "o")).toEqual([
      { kind: "link", text: "x" },
      { kind: "text", text: " y" },
    ]);
  });

  it("returns plain text when there is no link tag, and never interprets HTML", () => {
    expect(parseAckText("<b>{org}</b>", "O")).toEqual([{ kind: "text", text: "<b>O</b>" }]);
  });
});

describe("buildPrivacyNoticeAck", () => {
  it("sends the text version, the shown locale and the configured URL", () => {
    expect(buildPrivacyNoticeAck("de")).toEqual({
      version: PRIVACY_NOTICE_VERSION,
      locale: "de",
      url: "https://agentur.example/datenschutz",
    });
  });
});
