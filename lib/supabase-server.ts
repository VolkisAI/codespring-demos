"use server";

/**
 * Supabase server utilities
 * Provides a lazy-loaded Supabase client using the service role key for server actions,
 * and helpers to upload files to Storage and retrieve public URLs.
 * Location: /lib/supabase-server.ts
 */
import { readFile } from "node:fs/promises";

// Minimal types to avoid hard dependency during type-check if package not installed
type AnySupabase = unknown;

export async function getSupabaseServiceClient(): Promise<AnySupabase | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !serviceKey) return null;

  try {
    // @ts-ignore dynamic import to prevent hard type resolution
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });
    return client as AnySupabase;
  } catch (err) {
    console.warn("Supabase client not available (install @supabase/supabase-js to enable storage uploads)", err);
    return null;
  }
}

export async function uploadLocalFileToStorage(params: {
  bucket: string;
  destinationPath: string;
  localPath: string;
  contentType?: string;
}): Promise<{ publicUrl?: string; error?: string }> {
  const client = (await getSupabaseServiceClient()) as any;
  if (!client) {
    return { error: "Supabase client unavailable or not configured" };
  }

  try {
    const fileBuffer = await readFile(params.localPath);
    const { error: uploadError } = await client.storage
      .from(params.bucket)
      .upload(params.destinationPath, fileBuffer, {
        contentType: params.contentType,
        upsert: true,
      });

    if (uploadError) {
      return { error: uploadError.message };
    }

    const { data } = client.storage.from(params.bucket).getPublicUrl(params.destinationPath);
    return { publicUrl: data.publicUrl };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown upload error";
    return { error: message };
  }
} 