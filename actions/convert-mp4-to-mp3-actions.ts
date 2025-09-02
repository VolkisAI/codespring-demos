"use server";

import { auth } from "@clerk/nextjs/server";
import { existsSync, statSync, readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { uploadLocalFileToStorage } from "@/lib/supabase-server";


/**
 * convertMp4ToMp3Action
 * Converts a local MP4 file to MP3 using ffmpeg, writing the result to /tmp.
 * This avoids additional dependencies; expects ffmpeg to be available either in PATH or via FFMPEG_PATH env.
 * Location: /actions/convert-mp4-to-mp3-actions.ts
 *
 * Response shape:
 * {
 *   isSuccess: boolean,
 *   message: string,
 *   data?: {
 *     inputPath: string,
 *     outputPath: string,
 *     sizeBytes: number,
 *     contentType: "audio/mpeg",
 *     publicUrl?: string
 *   }
 * }
 */
export async function convertMp4ToMp3Action(localMp4Path: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: { inputPath: string; outputPath: string; sizeBytes: number; contentType: "audio/mpeg"; publicUrl?: string };
}> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { isSuccess: false, message: "Not authenticated" };
    }

    if (!localMp4Path || typeof localMp4Path !== "string") {
      return { isSuccess: false, message: "Invalid input path" };
    }

    const tmpDir = process.env.TMPDIR || "/tmp";
    // Ensure we are only operating on files in the temp directory for safety
    const normalizedInput = path.normalize(localMp4Path);
    if (!normalizedInput.startsWith(tmpDir)) {
      return { isSuccess: false, message: "Input must be a temporary file" };
    }

    if (!existsSync(normalizedInput)) {
      return { isSuccess: false, message: "Input file not found" };
    }

    // Preflight: basic MP4 signature check (look for 'ftyp' box in the first bytes)
    try {
      const probeBytes = readFileSync(normalizedInput, { encoding: "binary" });
      // Search only the first 256KB for performance
      const head = probeBytes.slice(0, 256 * 1024);
      if (!head.includes("ftyp")) {
        return { isSuccess: false, message: "Input is not a valid MP4 (missing 'ftyp' atom)." };
      }
    } catch (e) {
      // If we fail to read for probing, continue to ffmpeg which will produce a clearer error
      console.warn("MP4 preflight probe skipped due to read error:", e);
    }

    const outputPath = path.join(tmpDir, `${randomUUID()}.mp3`);

    // Choose ffmpeg binary path
    const ffmpegBin = process.env.FFMPEG_PATH || "ffmpeg";

    // Build ffmpeg args for high-quality MP3, audio-only
    const args = [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-y", // overwrite
      "-i",
      normalizedInput,
      "-vn", // drop video
      "-acodec",
      "libmp3lame",
      "-q:a",
      "2", // VBR quality (0-9, 2 is good)
      outputPath,
    ];

    // Run with a timeout to avoid long executions
    const CODEC_TIMEOUT_MS = 1000 * 60 * 3; // 3 minutes

    const result = await new Promise<{ ok: boolean; code: number | null; stderr: string }>((resolve) => {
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

    if (!result.ok) {
      console.error("FFmpeg conversion failed:", result.stderr);
      return { isSuccess: false, message: result.stderr || "FFmpeg conversion failed" };
    }

    if (!existsSync(outputPath)) {
      return { isSuccess: false, message: "Output file not produced" };
    }

    const sizeBytes = statSync(outputPath).size;

    // Optional: upload produced MP3
    let publicUrl: string | undefined;
    const storageBucket = process.env.SUPABASE_AUDIO_BUCKET || "audio_files";
    const destinationPath = `mp3/${path.basename(outputPath)}`;
    const { publicUrl: uploadedUrl } = await uploadLocalFileToStorage({
      bucket: storageBucket,
      destinationPath,
      localPath: outputPath,
      contentType: "audio/mpeg",
    });
    publicUrl = uploadedUrl;

    return {
      isSuccess: true,
      message: "MP3 created successfully",
      data: {
        inputPath: normalizedInput,
        outputPath,
        sizeBytes,
        contentType: "audio/mpeg",
        publicUrl,
      },
    };
  } catch (error) {
    console.error("convertMp4ToMp3Action error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { isSuccess: false, message };
  }
} 