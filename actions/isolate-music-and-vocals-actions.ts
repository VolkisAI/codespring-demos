"use server";

import { auth } from "@clerk/nextjs/server";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";

/**
 * isolateMusicAndVocalsAction
 * Given a local MP3 file (in /tmp), produces two MP3 files using ffmpeg heuristics:
 *  - vocalsPath: attempts to isolate center (vocal) content via channel sum
 *  - musicPath: attempts to reduce vocals via channel difference (karaoke-style)
 * Location: /actions/isolate-music-and-vocals-actions.ts
 */
export async function isolateMusicAndVocalsAction(localMp3Path: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: {
    inputPath: string;
    vocalsPath: string;
    musicPath: string;
    vocalsSizeBytes: number;
    musicSizeBytes: number;
    contentType: "audio/mpeg";
  };
}> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { isSuccess: false, message: "Not authenticated" };
    }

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

    const ffmpegBin = process.env.FFMPEG_PATH || "ffmpeg";
    const vocalsPath = path.join(tmpDir, `${randomUUID()}-vocals.mp3`);
    const musicPath = path.join(tmpDir, `${randomUUID()}-music.mp3`);

    // Heuristic filters:
    // vocals (center-extract approximation): sum channels to emphasize center content
    // music (karaoke-style): difference channels to reduce center content
    const vocalsArgs = [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      normalizedInput,
      "-af",
      "pan=mono|c0=0.5*FL+0.5*FR, highpass=f=120, lowpass=f=8000",
      "-acodec",
      "libmp3lame",
      "-q:a",
      "3",
      vocalsPath
    ];

    const musicArgs = [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      normalizedInput,
      "-af",
      "pan=stereo|c0=FL-FR|c1=FR-FL, lowpass=f=12000",
      "-acodec",
      "libmp3lame",
      "-q:a",
      "2",
      musicPath
    ];

    const CODEC_TIMEOUT_MS = 1000 * 60 * 3; // 3 minutes per run

    const runFfmpeg = (args: string[]) =>
      new Promise<{ ok: boolean; code: number | null; stderr: string }>((resolve) => {
        const child = spawn(ffmpegBin, args, { stdio: ["ignore", "ignore", "pipe"] });
        let stderr = "";
        const timer = setTimeout(() => {
          stderr += "\nProcess timed out";
          child.kill("SIGKILL");
        }, CODEC_TIMEOUT_MS);
        child.stderr.on("data", (d) => {
          stderr += d?.toString?.() ?? "";
        });
        child.on("close", (code) => {
          clearTimeout(timer);
          resolve({ ok: code === 0, code, stderr });
        });
        child.on("error", (err) => {
          clearTimeout(timer);
          stderr += `\nSpawn error: ${err instanceof Error ? err.message : String(err)}`;
          resolve({ ok: false, code: null, stderr });
        });
      });

    const [vocalsResult, musicResult] = await Promise.all([runFfmpeg(vocalsArgs), runFfmpeg(musicArgs)]);

    if (!vocalsResult.ok) {
      return { isSuccess: false, message: vocalsResult.stderr || "FFmpeg vocals isolation failed" };
    }
    if (!musicResult.ok) {
      return { isSuccess: false, message: musicResult.stderr || "FFmpeg music isolation failed" };
    }

    if (!existsSync(vocalsPath) || !existsSync(musicPath)) {
      return { isSuccess: false, message: "Isolation outputs not produced" };
    }

    const vocalsSizeBytes = statSync(vocalsPath).size;
    const musicSizeBytes = statSync(musicPath).size;

    return {
      isSuccess: true,
      message: "Isolation complete",
      data: {
        inputPath: normalizedInput,
        vocalsPath,
        musicPath,
        vocalsSizeBytes,
        musicSizeBytes,
        contentType: "audio/mpeg"
      }
    };
  } catch (error) {
    console.error("isolateMusicAndVocalsAction error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { isSuccess: false, message };
  }
} 