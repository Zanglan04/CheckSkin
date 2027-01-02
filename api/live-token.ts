import type { IncomingMessage, ServerResponse } from "node:http";
import { createLiveSession, getLiveSessionError } from "../server/liveSession.ts";

type RequestWithBody = IncomingMessage & { body?: unknown };

async function readJson(req: RequestWithBody): Promise<unknown> {
  if (typeof req.body === "string" && req.body.trim()) return JSON.parse(req.body);
  if (req.body && typeof req.body === "object") return req.body;

  let raw = "";
  for await (const chunk of req) {
    raw += String(chunk);
    if (raw.length > 16_000) throw new Error("Request body too large.");
  }
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export default async function handler(req: RequestWithBody, res: ServerResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, { error: "Method tidak didukung." });
    return;
  }

  let body: unknown;
  try {
    body = await readJson(req);
  } catch {
    sendJson(res, 400, { error: "Isi permintaan tidak valid." });
    return;
  }

  try {
    const credentials = await createLiveSession(body);
    sendJson(res, 200, { interactionId: credentials.interactionId, token: credentials.token });
  } catch (error: unknown) {
    const failure = getLiveSessionError(error);
    sendJson(res, failure.status, { error: failure.message });
  }
}
