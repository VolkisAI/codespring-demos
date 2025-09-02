"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { submitVideoUrlAction } from "@/actions/url-submissions-actions";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Loader2, Link2, Youtube, Instagram, Music2, CloudDownload, Wand2, CheckCircle2, AlertTriangle, FileAudio2, FileText, AudioLines, Music } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { downloadVideoAction } from "@/actions/download-video-actions";
import { convertMp4ToMp3Action } from "@/actions/convert-mp4-to-mp3-actions";
import { transcribeAudioAction } from "@/actions/transcribe-audio-actions";
import { isolateMusicAndVocalsAction } from "@/actions/isolate-music-and-vocals-actions";
import { identifySongWithShazamAction } from "@/actions/identify-song-with-shazam-actions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Maximize2 } from "lucide-react";

/**
 * UrlInputForm
 * A ShadCN form to input TikTok/YouTube/Instagram URLs and submit to the server.
 * Orchestrates: validate → submit → download MP4 → convert to MP3 → transcribe with OpenAI.
 * Displays live status and logs to keep the user informed.
 * Location: /components/enter-video-url/url-input-form.tsx
 */
export default function UrlInputForm() {
  const [url, setUrl] = useState("");
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const [phase, setPhase] = useState<
    "idle" | "validating" | "submitted" | "downloading" | "converting" | "transcribing" | "done" | "error"
  >("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [mp4Path, setMp4Path] = useState<string | null>(null);
  const [mp3Path, setMp3Path] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [vocalsPath, setVocalsPath] = useState<string | null>(null);
  const [musicPath, setMusicPath] = useState<string | null>(null);
  const [identified, setIdentified] = useState<{ title?: string; artist?: string; albumArtUrl?: string; shazamUrl?: string } | null>(null);
  const [isTranscriptDialogOpen, setIsTranscriptDialogOpen] = useState(false);

  const appendLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${message}`]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Reset run state
    setLogs([]);
    setMp4Path(null);
    setMp3Path(null);
    setTranscript(null);
    setVocalsPath(null);
    setMusicPath(null);
    setIdentified(null);

    const cleanUrl = url.trim().startsWith("@") ? url.trim().slice(1) : url.trim();

    const urlRegex = /^(https?:\/\/)?(www\.)?(tiktok\.com|youtu\.be|youtube\.com|instagram\.com|x\.com|twitter\.com)\/.+$/i;
    if (!urlRegex.test(cleanUrl)) {
      toast({ title: "Invalid URL", description: "Please enter a valid TikTok, YouTube, Instagram, or X/Twitter URL." });
      return;
    }

    startTransition(async () => {
      try {
        setPhase("validating");
        appendLog("Validating URL...");

        const submitRes = await submitVideoUrlAction(cleanUrl);
        if (!submitRes.isSuccess) {
          setPhase("error");
          appendLog(`Submission failed: ${submitRes.message}`);
          toast({ title: "Submission error", description: submitRes.message, variant: "destructive" });
          return;
        }

        setPhase("submitted");
        appendLog("URL accepted. Starting download...");

        setPhase("downloading");
        const dl = await downloadVideoAction(cleanUrl);
        if (!dl.isSuccess || !dl.data?.localPath) {
          setPhase("error");
          appendLog(`Download failed: ${dl.message}`);
          toast({ title: "Download error", description: dl.message, variant: "destructive" });
          return;
        }

        setMp4Path(dl.data.localPath);
        appendLog(`Downloaded MP4 (${dl.data.method}) → ${dl.data.localPath} (${dl.data.sizeBytes} bytes)`);
        if (dl.data.hasFtyp === false) {
          appendLog("Warning: Downloaded file may not be a valid MP4 (missing 'ftyp'). If this is from a social URL, ensure yt-dlp is available on the server.");
        }

        setPhase("converting");
        appendLog("Converting MP4 to MP3...");
        const conv = await convertMp4ToMp3Action(dl.data.localPath);
        if (!conv.isSuccess || !conv.data?.outputPath) {
          setPhase("error");
          appendLog(`Conversion failed: ${conv.message}`);
          toast({ title: "Conversion error", description: conv.message, variant: "destructive" });
          return;
        }

        setMp3Path(conv.data.outputPath);
        appendLog(`Conversion complete → ${conv.data.outputPath} (${conv.data.sizeBytes} bytes)`);

        setPhase("transcribing");
        appendLog("Transcribing MP3 with OpenAI (gpt-4o-mini-transcribe)...");
        const tr = await transcribeAudioAction(conv.data.outputPath);
        if (!tr.isSuccess || !tr.data?.transcript) {
          setPhase("error");
          appendLog(`Transcription failed: ${tr.message}`);
          toast({ title: "Transcription error", description: tr.message, variant: "destructive" });
          return;
        }

        setTranscript(tr.data.transcript);
        appendLog("Transcription complete.");

        // Isolation phase
        setPhase("converting");
        appendLog("Isolating vocals and music tracks...");
        const iso = await isolateMusicAndVocalsAction(conv.data.outputPath);
        if (!iso.isSuccess || !iso.data?.vocalsPath || !iso.data?.musicPath) {
          setPhase("error");
          appendLog(`Isolation failed: ${iso.message}`);
          toast({ title: "Isolation error", description: iso.message, variant: "destructive" });
          return;
        }
        setVocalsPath(iso.data.vocalsPath);
        setMusicPath(iso.data.musicPath);
        appendLog(`Isolation complete → vocals: ${iso.data.vocalsPath} | music: ${iso.data.musicPath}`);

        // Identification phase (use music)
        appendLog("Identifying song from MUSIC track...");
        const idRes = await identifySongWithShazamAction(iso.data.musicPath);
        if (!idRes.isSuccess) {
          appendLog(`Identification failed: ${idRes.message}`);
          toast({ title: "Identification error", description: idRes.message, variant: "destructive" });

          // Fallback: try original MP3
          if (conv.data?.outputPath) {
            appendLog("Retrying identification with original MP3 clip...");
            const idResFallback = await identifySongWithShazamAction(conv.data.outputPath);
            if (!idResFallback.isSuccess) {
              appendLog(`Fallback identification failed: ${idResFallback.message}`);
              toast({ title: "Identification fallback failed", description: idResFallback.message, variant: "destructive" });
            } else {
              const title = idResFallback.data?.trackTitle;
              const artist = idResFallback.data?.artistName;
              const albumArtUrl = idResFallback.data?.albumArtUrl;
              const shazamUrl = idResFallback.data?.shazamUrl;
              setIdentified({ title, artist, albumArtUrl, shazamUrl });
              appendLog(`Identification (fallback) complete: ${artist ? artist + " - " : ""}${title ?? "Unknown"}`);
            }
          }
        } else {
          const title = idRes.data?.trackTitle;
          const artist = idRes.data?.artistName;
          const albumArtUrl = idRes.data?.albumArtUrl;
          const shazamUrl = idRes.data?.shazamUrl;
          setIdentified({ title, artist, albumArtUrl, shazamUrl });
          appendLog(`Identification complete: ${artist ? artist + " - " : ""}${title ?? "Unknown"}`);
        }

        setPhase("done");
        toast({ title: "Success", description: "All steps complete: MP3, transcript, isolation, and identification." });
        setUrl("");
      } catch (err) {
        setPhase("error");
        const message = err instanceof Error ? err.message : "Unknown error";
        appendLog(`Unexpected error: ${message}`);
        toast({ title: "Unexpected error", description: message, variant: "destructive" });
      }
    });
  };

  const isBusy = isPending || ["validating", "submitted", "downloading", "converting", "transcribing"].includes(phase);

  return (
    <Card className="overflow-hidden border-muted-foreground/10">
      <CardHeader className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Link2 className="h-4 w-4" />
          </div>
          <CardTitle>Enter Video URL</CardTitle>
        </div>
        <CardDescription>Paste a TikTok, YouTube, X/Twitter, or Instagram video link</CardDescription>
        <div className="flex flex-wrap gap-2 pt-2">
          <Badge variant="secondary" className="gap-1"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M8 2H1l8.26 11.015L1.45 22H4.1l6.388-7.349L16 22h7l-8.608-11.48L21.8 2h-2.65l-5.986 6.886L8 2Zm9 18L5 4h2l12 16h-2Z"/></svg> &nbsp;X/Twitter</Badge>
          <Badge variant="secondary" className="gap-1"><Youtube className="h-3 w-3" /> YouTube</Badge>
          <Badge variant="secondary" className="gap-1"><Instagram className="h-3 w-3" /> Instagram</Badge>
          <Badge variant="secondary" className="gap-1"><Music2 className="h-3 w-3" /> TikTok</Badge>
          {phase === "done" && transcript && (
            <Badge className="gap-1" variant="default"><FileText className="h-3 w-3" /> Transcript ready</Badge>
          )}
        </div>
      </CardHeader>
      <Separator className="opacity-60" />
      <CardContent className="pt-6 space-y-4">
        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Input
              type="url"
              placeholder="https://youtu.be/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              className="h-11 pr-10"
              disabled={isBusy}
            />
            <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-muted-foreground">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-xs">Supported: youtube, instagram, tiktok, x/twitter</span>
                  </TooltipTrigger>
                  <TooltipContent>Paste the full URL of the video</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
          <Button type="submit" disabled={isBusy} className="h-11">
            {isBusy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing
              </>
            ) : (
              "Submit"
            )}
          </Button>
        </form>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="flex items-center gap-2 rounded-md border p-2">
            <CloudDownload className={`h-4 w-4 ${phase === "downloading" ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm">Download</span>
            {phase === "downloading" && <Loader2 className="ml-auto h-3 w-3 animate-spin" />}
            {phase === "done" && <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />}
          </div>
          <div className="flex items-center gap-2 rounded-md border p-2">
            <Wand2 className={`h-4 w-4 ${phase === "converting" ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm">Convert</span>
            {phase === "converting" && <Loader2 className="ml-auto h-3 w-3 animate-spin" />}
            {phase === "done" && <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />}
          </div>
          <div className="flex items-center gap-2 rounded-md border p-2">
            <FileAudio2 className={`h-4 w-4 ${phase === "transcribing" ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm">MP3</span>
            {phase === "error" && <AlertTriangle className="ml-auto h-4 w-4 text-red-600" />}
            {phase === "done" && <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />}
          </div>
          <div className="flex items-center gap-2 rounded-md border p-2">
            <FileText className={`h-4 w-4 ${phase === "transcribing" ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm">Transcribe</span>
            {phase === "transcribing" && <Loader2 className="ml-auto h-3 w-3 animate-spin" />}
            {phase === "done" && <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />}
          </div>
        </div>

        {(vocalsPath || musicPath || identified) && (
          <div className="rounded-md border">
            <div className="border-b px-3 py-2 text-sm text-muted-foreground">Isolated Tracks & Identification</div>
            <div className="grid gap-4 p-3 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium"><AudioLines className="h-4 w-4" /> Vocals</div>
                {vocalsPath ? (
                  <audio controls src={`/api/tmp-audio?path=${encodeURIComponent(vocalsPath)}`} className="w-full" />
                ) : (
                  <div className="text-xs text-muted-foreground">No vocals track yet</div>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium"><Music className="h-4 w-4" /> Music</div>
                {musicPath ? (
                  <audio controls src={`/api/tmp-audio?path=${encodeURIComponent(musicPath)}`} className="w-full" />
                ) : (
                  <div className="text-xs text-muted-foreground">No music track yet</div>
                )}
              </div>
            </div>
            {identified && (
              <div className="flex items-center gap-4 border-t p-3">
                {identified.albumArtUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={identified.albumArtUrl} alt="Album Art" className="h-16 w-16 rounded object-cover" />
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{identified.artist ? `${identified.artist} — ` : ""}{identified.title ?? "Unknown"}</div>
                  {identified.shazamUrl && (
                    <a href={identified.shazamUrl} target="_blank" className="text-xs text-primary underline break-all">Open song</a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="rounded-md border">
          <div className="flex items-center justify-between border-b px-3 py-2 text-sm text-muted-foreground">
            <span>Logs</span>
            {mp4Path && <span className="truncate">MP4: {mp4Path}</span>}
            {mp3Path && <span className="truncate">MP3: {mp3Path}</span>}
          </div>
          <ScrollArea className="h-40 p-3">
            <pre className="whitespace-pre-wrap text-xs leading-5">{logs.join("\n") || "No logs yet."}</pre>
          </ScrollArea>
        </div>

        {transcript && (
          <div className="rounded-md border">
            <div className="flex items-center justify-between border-b px-3 py-2 text-sm text-muted-foreground">
              <span>Transcript</span>
              <Dialog open={isTranscriptDialogOpen} onOpenChange={setIsTranscriptDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1">
                    <Maximize2 className="h-3.5 w-3.5" /> View
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl">
                  <DialogHeader>
                    <DialogTitle>Full Transcript</DialogTitle>
                  </DialogHeader>
                  <ScrollArea className="max-h-[70vh] rounded-md border p-4">
                    <pre className="whitespace-pre-wrap text-sm">{transcript}</pre>
                  </ScrollArea>
                </DialogContent>
              </Dialog>
            </div>
            <ScrollArea className="h-48 p-3">
              <pre className="whitespace-pre-wrap text-sm leading-6">{transcript}</pre>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 