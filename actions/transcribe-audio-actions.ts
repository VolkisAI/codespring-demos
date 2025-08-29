    "use server";

import { auth } from "@clerk/nextjs/server";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * transcribeAudioAction
 * Sends a local MP3 file (in /tmp) to OpenAI's GPT-4o-mini-transcribe and returns the transcript.
 * Location: /actions/transcribe-audio-actions.ts
 *
 * Response:
 * { isSuccess: boolean; message: string; data?: { transcript: string; inputPath: string; sizeBytes: number } }
 */
export async function transcribeAudioAction(localMp3Path: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: { transcript: string; inputPath: string; sizeBytes: number };
}> {
  try {
    const { userId } = auth();
    if (!userId) return { isSuccess: false, message: "Not authenticated" };

    if (!localMp3Path || typeof localMp3Path !== "string") {
      return { isSuccess: false, message: "Invalid input path" };
    }

    const tmpDir = process.env.TMPDIR || "/tmp";
    const normalizedInput = path.normalize(localMp3Path);
    if (!normalizedInput.startsWith(tmpDir)) {
      return { isSuccess: false, message: "Input must be a temporary file" };
    }

    if (!existsSync(normalizedInput)) {
      return { isSuccess: false, message: "Input MP3 not found" };
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return { isSuccess: false, message: "Missing OPENAI_API_KEY in environment" };
    }

    const sizeBytes = statSync(normalizedInput).size;

    // Read file and append a Web Blob (undici/Node >= 18 supports Blob)
    const buffer = await readFile(normalizedInput);
    const blob = new Blob([buffer], { type: "audio/mpeg" });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000 * 60 * 3); // 3 minutes

    const form = new FormData();
    form.append("model", "gpt-4o-mini-transcribe");
    // Whisper-like API: json returns { text }
    form.append("response_format", "json");
    form.append("file", blob, "audio.mp3");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { isSuccess: false, message: `OpenAI error (${res.status}): ${errText || res.statusText}` };
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = (await res.json()) as { text?: string };
      const transcript = json?.text || "";
      if (!transcript) {
        return { isSuccess: false, message: "Empty transcription result" };
      }
      return {
        isSuccess: true,
        message: "Transcription complete",
        data: { transcript, inputPath: normalizedInput, sizeBytes },
      };
    } else {
      // Some responses can be text/plain
      const text = await res.text();
      const transcript = text?.trim();
      if (!transcript) {
        return { isSuccess: false, message: "Empty transcription result" };
      }
      return {
        isSuccess: true,
        message: "Transcription complete",
        data: { transcript, inputPath: normalizedInput, sizeBytes },
      };
    }
  } catch (error) {
    console.error("transcribeAudioAction error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { isSuccess: false, message };
  }
} 