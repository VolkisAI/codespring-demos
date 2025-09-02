"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/**
 * submitVideoUrlAction
 * Validates a TikTok/YouTube/Instagram URL and returns a structured response.
 * Location: /actions/url-submissions-actions.ts
 */
export async function submitVideoUrlAction(url: string): Promise<{
  isSuccess: boolean;
  message: string;
  data?: { url: string };
}> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { isSuccess: false, message: "Not authenticated" };
    }

    const cleanUrl = url.startsWith("@") ? url.slice(1) : url;

    const urlRegex = /^(https?:\/\/)?(www\.)?(tiktok\.com|youtu\.be|youtube\.com|instagram\.com|x\.com|twitter\.com)\/.+$/i;
    if (!cleanUrl || !urlRegex.test(cleanUrl)) {
      return { isSuccess: false, message: "Invalid URL format" };
    }

    // No DB usage; simply accept and return
    revalidatePath("/dashboard");

    return {
      isSuccess: true,
      message: "URL submitted successfully",
      data: { url }
    };
  } catch (error) {
    console.error("submitVideoUrlAction error:", error);
    return { isSuccess: false, message: "Server error submitting URL" };
  }
} 