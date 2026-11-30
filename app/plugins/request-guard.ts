/**
 * Only the app itself may change data or run code through the local API.
 *
 * A web page on another site can POST to localhost without a CORS preflight
 * when the body is `text/plain` or a form, and `/api/answer` runs the body as
 * Python (independent review of the question track). So every request that
 * writes or runs something must carry a JSON body (which a foreign page can
 * only send after a preflight that the dev server refuses) and must not come
 * from another origin (`Origin`, `Sec-Fetch-Site`). Requests with neither
 * header (the e2e suite's API calls, curl) are the user's own tools.
 */
import type { IncomingMessage } from "node:http";

export type Refusal = { status: 403 | 415; error: string };

export function refuseForeign(req: IncomingMessage): Refusal | null {
  const site = req.headers["sec-fetch-site"];
  if (site === "cross-site" || site === "same-site")
    return { status: 403, error: "requests from other sites are refused" };
  const origin = req.headers.origin;
  if (origin !== undefined) {
    let host: string | null;
    try {
      host = new URL(origin).host;
    } catch {
      host = null;
    }
    if (host === null || host !== req.headers.host)
      return { status: 403, error: "requests from other origins are refused" };
  }
  const type = (req.headers["content-type"] ?? "")
    .split(";")[0]!
    .trim()
    .toLowerCase();
  if (type !== "application/json")
    return { status: 415, error: "send the body as application/json" };
  return null;
}
