// @ts-nocheck
// Vercel Node.js Function adapter for the shared Web-standard handler.
import { handleRequest } from "../backend/main.ts";

export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers.host || "localhost";
  const url = new URL(req.url, `${proto}://${host}`);
  const request = new Request(url.toString(), {
    method: req.method,
    headers: req.headers,
  });
  const response = await handleRequest(request);
  res.statusCode = response.status;
  for (const [key, value] of response.headers) {
    // Some Node runtimes reject undefined values in setHeader.
    if (value != null) res.setHeader(key, value);
  }
  const body = response.body ? new Uint8Array(await response.arrayBuffer()) : new Uint8Array();
  res.end(body);
}
