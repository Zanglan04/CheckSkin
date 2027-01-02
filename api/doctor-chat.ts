import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = "";
  for await (const chunk of req) raw += String(chunk);
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method tidak didukung." });
    return;
  }

  try {
    const body = await readJson(req);
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) {
      sendJson(res, 400, { error: "Pesan tidak boleh kosong." });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 500, { error: "Konfigurasi GEMINI_API_KEY belum tersedia di server." });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const normalized = messages
      .filter((message): message is Record<string, unknown> => Boolean(message && typeof message === "object"))
      .slice(-8)
      .map((message) => {
        const role = message.role === "model" ? "model_output" : "user_input";
        const text = typeof message.text === "string" ? message.text.trim().slice(0, 2000) : "";
        if (!text) return null;
        return { type: role, content: [{ type: "text", text }] };
      })
      .filter((message): message is { type: "model_output" | "user_input"; content: { type: "text"; text: string }[] } => Boolean(message));

    if (normalized.length === 0) {
      sendJson(res, 400, { error: "Pesan pengguna tidak ditemukan." });
      return;
    }

    const userName = typeof body.userName === "string" && body.userName.trim()
      ? body.userName.trim().slice(0, 40)
      : "Kak";
    const latestScan = typeof body.latestScanSummary === "string" ? body.latestScanSummary.trim().slice(0, 1600) : "";
    const routine = typeof body.todayRoutineSummary === "string" ? body.todayRoutineSummary.trim().slice(0, 800) : "";
    const systemInstruction =
      `Kamu adalah Asisten AI CheckSkin yang ramah, cepat, dan cerdas. ` +
      `Jawab dalam Bahasa Indonesia yang santan, jelas, dan ringkas. ` +
      `Sapa pengguna sebagai ${userName}. Jangan mengaku sebagai dokter manusia. ` +
      (latestScan ? `Data scan terbaru: ${latestScan} ` : "") +
      (routine ? `Rutinitas hari ini: ${routine}` : "");

    if (body.stream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.flushHeaders();

      const stream = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: normalized as Parameters<typeof ai.interactions.create>[0]["input"],
        stream: true,
        store: false,
      });

      let fullText = "";
      for await (const event of stream) {
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          fullText += event.delta.text;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }
      res.write(fullText.trim()
        ? `data: ${JSON.stringify({ done: true })}\n\n`
        : `data: ${JSON.stringify({ error: "Asisten AI belum dapat membalas pesan." })}\n\n`);
      res.end();
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      system_instruction: systemInstruction,
      input: normalized as Parameters<typeof ai.interactions.create>[0]["input"],
      store: false,
    });
    const reply = interaction.output_text?.trim();
    if (!reply) {
      sendJson(res, 502, { error: "Asisten AI belum dapat membalas pesan." });
      return;
    }
    sendJson(res, 200, { reply });
  } catch (error) {
    console.error("[/api/doctor-chat] error:", error);
    sendJson(res, 500, { error: "Gagal menerima jawaban dari layanan AI." });
  }
}
