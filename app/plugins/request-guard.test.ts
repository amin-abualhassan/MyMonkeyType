import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { refuseForeign } from "./request-guard.ts";

const req = (headers: Record<string, string>) =>
  ({ headers: { host: "localhost:4545", ...headers } }) as IncomingMessage;
const JSON_TYPE = { "content-type": "application/json" };

describe("refuseForeign", () => {
  it("lets the app's own requests through", () => {
    expect(
      refuseForeign(
        req({
          ...JSON_TYPE,
          origin: "http://localhost:4545",
          "sec-fetch-site": "same-origin",
        }),
      ),
    ).toBeNull();
    // charset parameter, no Origin (the e2e suite's request fixture, curl)
    expect(
      refuseForeign(req({ "content-type": "application/json; charset=utf-8" })),
    ).toBeNull();
  });

  it("refuses another site, another port and an opaque origin", () => {
    expect(
      refuseForeign(
        req({
          ...JSON_TYPE,
          origin: "https://evil.example",
          "sec-fetch-site": "cross-site",
        }),
      )?.status,
    ).toBe(403);
    // another local dev server is same-site, not same-origin
    expect(
      refuseForeign(req({ ...JSON_TYPE, origin: "http://localhost:3000" }))
        ?.status,
    ).toBe(403);
    expect(
      refuseForeign(req({ ...JSON_TYPE, "sec-fetch-site": "same-site" }))
        ?.status,
    ).toBe(403);
    expect(refuseForeign(req({ ...JSON_TYPE, origin: "null" }))?.status).toBe(
      403,
    );
  });

  it("refuses bodies a page can send without a preflight", () => {
    for (const type of [
      "text/plain",
      "application/x-www-form-urlencoded",
      "multipart/form-data; boundary=x",
    ])
      expect(refuseForeign(req({ "content-type": type }))?.status).toBe(415);
    expect(refuseForeign(req({}))?.status).toBe(415);
  });
});
