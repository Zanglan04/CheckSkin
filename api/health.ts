import type { IncomingMessage, ServerResponse } from "node:http";

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const configured = Boolean(process.env.GEMINI_API_KEY);
  res.statusCode = configured ? 200 : 500;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({
    ok: configured,
    geminiConfigured: configured,
  }));
}
