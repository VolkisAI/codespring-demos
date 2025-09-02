"use server";

import { auth } from "@clerk/nextjs/server";
import { createWriteStream, existsSync, mkdirSync, statSync, readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { finished } from "node:stream/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { spawn } from "node:child_process";
import { uploadLocalFileToStorage } from "@/lib/supabase-server";

/**
 * downloadVideoAction
 * Downloads a video from a provided URL and stores it temporarily on the server's filesystem.
 * Uses yt-dlp fallback for platforms like YouTube/TikTok/Instagram to resolve a real MP4.
 * Location: /actions/download-video-actions.ts
 *
 * Response shape:
 * {
 *   isSuccess: boolean,
 *   message: string,
 *   data?: {
 *     fileName: string,
 *     localPath: string,
 *     sizeBytes: number,
 *     contentType?: string,
 *     hasFtyp?: boolean,
 *     method: "fetch" | "ytdlp",
 *     publicUrl?: string
 *   }
 * }
 */
export async function downloadVideoAction(url: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: { fileName: string; localPath: string; sizeBytes: number; contentType?: string; hasFtyp?: boolean; method: "fetch" | "ytdlp"; publicUrl?: string };
}> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { isSuccess: false, message: "Not authenticated" };
    }

    const cleanUrl = url.startsWith("@") ? url.slice(1) : url;

    // No DB job tracking; validate and proceed
    const urlRegex = /^(https?:\/\/).+/i;
    if (!cleanUrl || !urlRegex.test(cleanUrl)) {
      return { isSuccess: false, message: "Invalid URL format" };
    }

    const host = (() => {
      try {
        const h = new URL(cleanUrl).hostname.toLowerCase();
        return h.startsWith("www.") ? h.slice(4) : h;
      } catch {
        return "";
      }
    })();

    const isExtractorSite = /(youtube\.com|youtu\.be|tiktok\.com|instagram\.com|x\.com|twitter\.com)/i.test(host);

    // Create tmp directory if needed (works locally and on Vercel's /tmp)
    const tmpDir = process.env.TMPDIR || "/tmp";
    if (!existsSync(tmpDir)) {
      mkdirSync(tmpDir, { recursive: true });
    }

    const fileName = `${randomUUID()}.mp4`; // final MP4 path
    const localPath = path.join(tmpDir, fileName);

    const finalize = async (method: "fetch" | "ytdlp", contentType?: string, hasFtyp?: boolean) => {
      const sizeBytes = statSync(localPath).size;

      // Optional: upload to Supabase Storage if configured
      let publicUrl: string | undefined;
      const storageBucket = process.env.SUPABASE_VIDEO_BUCKET || "videos";
      const destinationPath = `downloads/${fileName}`;
      const { publicUrl: uploadedUrl } = await uploadLocalFileToStorage({
        bucket: storageBucket,
        destinationPath,
        localPath,
        contentType: contentType || "video/mp4",
      });
      publicUrl = uploadedUrl;

      return {
        isSuccess: true as const,
        message:
          `Video downloaded successfully` +
          (method === "fetch" && isExtractorSite && !hasFtyp
            ? " Hint: yt-dlp is recommended for social video URLs. Install it or set YTDLP_PATH."
            : ""),
        data: { fileName, localPath, sizeBytes, contentType, hasFtyp, method, publicUrl },
      };
    };

    if (isExtractorSite) {
      // yt-dlp fallback path (requires yt-dlp + ffmpeg available on the system)
      const ytdlpBin = process.env.YTDLP_PATH || "yt-dlp";
      const args = [
        "-o",
        localPath,
        "--no-progress",
        "--no-playlist",
        "-S",
        "ext:mp4:m4a",
        "-f",
        "bv*+ba/b[ext=mp4]/b",
        "--merge-output-format",
        "mp4",
        cleanUrl,
      ];

      const result = await new Promise<{ ok: boolean; code: number | null; stderr: string }>((resolve) => {
        const child = spawn(ytdlpBin, args, { stdio: ["ignore", "ignore", "pipe"] });
        let stderr = "";
        const timer = setTimeout(() => {
          stderr += "\nyt-dlp timed out";
          child.kill("SIGKILL");
        }, 1000 * 60 * 5); // 5 min

        child.stderr.on("data", (d) => (stderr += d?.toString?.() ?? ""));
        child.on("close", (code) => {
          clearTimeout(timer);
          resolve({ ok: code === 0, code, stderr });
        });
        child.on("error", (err: any) => {
          clearTimeout(timer);
          if (err && (err.code === "ENOENT" || /ENOENT/.test(String(err)))) {
            // Friendly message when yt-dlp is missing
            stderr +=
              "\nyt-dlp not found. Install yt-dlp and ffmpeg locally, or set YTDLP_PATH to the yt-dlp binary. Falling back to direct fetch...";
          } else {
            stderr += `\nSpawn error: ${err instanceof Error ? err.message : String(err)}`;
          }
          resolve({ ok: false, code: null, stderr });
        });
      });

      if (result.ok && existsSync(localPath)) {
        let hasFtyp = false;
        try {
          const head = readFileSync(localPath, { encoding: "binary" }).slice(0, 256 * 1024);
          hasFtyp = head.includes("ftyp");
        } catch {}

        return await finalize("ytdlp", "video/mp4", hasFtyp);
      }

      // If yt-dlp failed or missing, fall back to direct fetch below
      console.warn("yt-dlp path failed; attempting direct fetch fallback:", result.stderr);
    }

    // Direct fetch path for direct MP4 URLs
    const MAX_BYTES = 100 * 1024 * 1024; // 100 MB
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000 * 60 * 3); // 3 minutes

    const res = await fetch(cleanUrl, { redirect: "follow", signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok || !res.body) {
      return { isSuccess: false, message: `Failed to fetch resource (${res.status})` };
    }

    const contentType = res.headers.get("content-type") || undefined;

    const nodeReadable = Readable.fromWeb(res.body as any);

    let downloadedBytes = 0;
    const sizeGuard = new Readable({ read() {} });

    nodeReadable.on("data", (chunk: Buffer) => {
      downloadedBytes += chunk.length;
      if (downloadedBytes > MAX_BYTES) {
        nodeReadable.destroy(new Error("File exceeds maximum allowed size (100MB)"));
        return;
      }
      sizeGuard.push(chunk);
    });

    nodeReadable.on("end", () => sizeGuard.push(null));
    nodeReadable.on("error", (err) => sizeGuard.destroy(err));

    const fileStream = createWriteStream(localPath);
    sizeGuard.pipe(fileStream);
    await finished(fileStream);

    let hasFtyp = false;
    try {
      const head = readFileSync(localPath, { encoding: "binary" }).slice(0, 256 * 1024);
      hasFtyp = head.includes("ftyp");
    } catch {}

    return await finalize("fetch", contentType, hasFtyp);
  } catch (error) {
    console.error("downloadVideoAction error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { isSuccess: false, message };
  }
} 