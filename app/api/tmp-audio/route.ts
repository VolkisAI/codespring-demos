import { NextRequest, NextResponse } from "next/server";
import { statSync, createReadStream, existsSync } from "node:fs";
import path from "node:path";

export async function GET(req: NextRequest) {
  try {
    const tmpDir = process.env.TMPDIR || "/tmp";
    const url = new URL(req.url);
    const fileParam = url.searchParams.get("path");

    if (!fileParam) {
      return NextResponse.json({ error: "Missing path parameter" }, { status: 400 });
    }

    const normalized = path.normalize(fileParam);
    if (!normalized.startsWith(tmpDir)) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    if (!existsSync(normalized)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const { size } = statSync(normalized);

    const range = req.headers.get("range");
    if (range) {
      // Example: bytes=0-1023
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (!match) {
        return NextResponse.json({ error: "Invalid Range header" }, { status: 416 });
      }
      const startStr = match[1];
      const endStr = match[2];

      const start = startStr ? parseInt(startStr, 10) : 0;
      const end = endStr ? Math.min(parseInt(endStr, 10), size - 1) : size - 1;

      if (isNaN(start) || isNaN(end) || start > end || start < 0) {
        return NextResponse.json({ error: "Unsatisfiable range" }, { status: 416 });
      }

      const chunkSize = end - start + 1;
      const stream = createReadStream(normalized, { start, end });

      return new NextResponse(stream as any, {
        status: 206,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": String(chunkSize),
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Accept-Ranges": "bytes"
        }
      });
    }

    // No range: stream full file
    const stream = createReadStream(normalized);
    return new NextResponse(stream as any, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(size),
        "Accept-Ranges": "bytes"
      }
    });
  } catch (error) {
    console.error("/api/tmp-audio error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
} 