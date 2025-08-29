"use server";

import { auth } from "@clerk/nextjs/server";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";

/**
 * identifySongWithShazamAction
 * Takes a MUSIC MP3 (in /tmp), trims to ~12s, and recognizes the song via AudD API.
 * Returns normalized metadata where available.
 * Location: /actions/identify-song-with-shazam-actions.ts
 */
export async function identifySongWithShazamAction(localMusicMp3Path: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: {
    inputPath: string;
    clipPath: string;
    trackTitle?: string;
    artistName?: string;
    albumArtUrl?: string;
    shazamUrl?: string;
    raw?: unknown;
  };
}> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { isSuccess: false, message: "Not authenticated" };
    }

    if (!localMusicMp3Path || typeof localMusicMp3Path !== "string") {
      return { isSuccess: false, message: "Invalid input path" };
    }

    const tmpDir = process.env.TMPDIR || "/tmp";
    const normalizedInput = path.normalize(localMusicMp3Path);
    if (!normalizedInput.startsWith(tmpDir)) {
      return { isSuccess: false, message: "Input must be a temporary file" };
    }

    if (!existsSync(normalizedInput)) {
      return { isSuccess: false, message: "Input music MP3 not found" };
    }

    const apiToken = process.env.AUDD_API_TOKEN;
    if (!apiToken) {
      return { isSuccess: false, message: "Missing AUDD_API_TOKEN in environment" };
    }

    const ffmpegBin = process.env.FFMPEG_PATH || "ffmpeg";

    const clipPath = path.join(tmpDir, `${randomUUID()}-music-clip.mp3`);

    // Trim to ~12 seconds MP3 (start 3s in)
    const clipArgs = [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-ss",
      "3",
      "-t",
      "12",
      "-i",
      normalizedInput,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "128k",
      clipPath,
    ];

    const CODEC_TIMEOUT_MS = 1000 * 60 * 2;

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

    const clipResult = await runFfmpeg(clipArgs);
    if (!clipResult.ok) {
      return { isSuccess: false, message: clipResult.stderr || "FFmpeg trimming failed" };
    }

    if (!existsSync(clipPath)) {
      return { isSuccess: false, message: "Clip output not produced" };
    }

    // Send to AudD recognition API
    const buffer = await readFile(clipPath);
    const blob = new Blob([buffer], { type: "audio/mpeg" });

    const form = new FormData();
    form.append("api_token", apiToken);
    form.append("return", "apple_music,spotify,deezer");
    form.append("file", blob, "clip.mp3");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1000 * 30);

    const res = await fetch("https://api.audd.io/", {
      method: "POST",
      body: form,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { isSuccess: false, message: `AudD error (${res.status}): ${errText || res.statusText}` };
    }

    const json = (await res.json()) as any;
    // Expected shape: { status: "success", result: { title, artist, album, song_link, ... } }
    const result = json?.result;
    if (!result) {
      return { isSuccess: false, message: "No match found" };
    }

    const title: string | undefined = result.title;
    const artist: string | undefined = result.artist;
    const shazamUrl: string | undefined = result.song_link; // generic link

    // Best-effort album art extraction
    let albumArtUrl: string | undefined;
    const spotifyImages: string | undefined = result?.spotify?.album?.images?.[0]?.url;
    const deezerCover: string | undefined = result?.deezer?.album?.cover_big || result?.deezer?.album?.cover;
    const appleArt: string | undefined = result?.apple_music?.artwork?.url;
    albumArtUrl = spotifyImages || deezerCover || appleArt;

    return {
      isSuccess: true,
      message: "Identification complete",
      data: {
        inputPath: normalizedInput,
        clipPath,
        trackTitle: title,
        artistName: artist,
        albumArtUrl,
        shazamUrl,
        raw: json,
      },
    };
  } catch (error) {
    console.error("identifySongWithShazamAction error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return { isSuccess: false, message };
  }
} 