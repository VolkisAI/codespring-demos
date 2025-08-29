"use server";

/**
 * CV Actions for CV Analyser Application
 * Handles PDF upload, OCR text extraction, OpenAI analysis, and database operations
 * Location: /actions/cv-actions.ts
 */

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/db";
import { cvsTable } from "@/db/schema/cv-schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { 
  createCV, 
  getCVsByUserId, 
  getCVById as getCVByIdQuery, 
  getCVByIdInternal,
  updateCVExtractedText,
  updateCVNewText as updateCVNewTextQuery,
  updateCVAnalysis,
  updateCV,
  deleteCV as deleteCVQuery,
  getCVCount
} from "@/db/queries/cv-queries";

export type CVUploadResult = {
  success: boolean;
  cvId?: string;
  extractedText?: string;
  error?: string;
};

export type OCRResult = {
  success: boolean;
  extractedText?: string;
  error?: string;
};

export type OpenAIAnalysisResult = {
  success: boolean;
  analysis?: string;
  error?: string;
};

export type UpdateCVTextResult = {
  success: boolean;
  cvId?: string;
  error?: string;
};

/**
 * Upload PDF and immediately extract text via OCR
 */
export async function uploadCV(formData: FormData): Promise<CVUploadResult> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "User not authenticated" };
    }

    const file = formData.get("file") as File;
    const name = formData.get("name") as string;

    if (!file) {
      return { success: false, error: "No file provided" };
    }

    if (!name) {
      return { success: false, error: "CV name is required" };
    }

    // Validate file type
    if (file.type !== "application/pdf") {
      return { success: false, error: "Only PDF files are allowed" };
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      return { success: false, error: "File size must be less than 10MB" };
    }

    // Create CV record in database using query function
    const cvRecord = await createCV({
      userId,
      name,
    });

    // Convert file to base64 for OCR API
    const arrayBuffer = await file.arrayBuffer();
    const base64File = Buffer.from(arrayBuffer).toString('base64');

    // Extract text immediately using OCR
    const ocrResult = await extractTextFromPDF(cvRecord.id, base64File, true);

    if (!ocrResult.success) {
      // If OCR fails, we still keep the CV record but without extracted text
      console.error("OCR failed:", ocrResult.error);
      revalidatePath("/dashboard/cv-analyser");
      return { 
        success: true, 
        cvId: cvRecord.id,
        error: `CV uploaded but text extraction failed: ${ocrResult.error}` 
      };
    }

    revalidatePath("/dashboard/cv-analyser");

    return { 
      success: true, 
      cvId: cvRecord.id,
      extractedText: ocrResult.extractedText
    };

  } catch (error) {
    console.error("Upload CV error:", error);
    return { success: false, error: "Failed to upload CV" };
  }
}

/**
 * Extract text from PDF using OCR.Space API
 */
export async function extractTextFromPDF(cvId: string, fileData: string, isBase64: boolean = false): Promise<OCRResult> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "User not authenticated" };
    }

    const apiKey = process.env.OCR_SPACE_API_KEY;
    if (!apiKey) {
      return { success: false, error: "OCR service not configured" };
    }

    let requestBody: FormData | URLSearchParams;
    
    if (isBase64) {
      // Send base64 data directly
      requestBody = new URLSearchParams({
        base64Image: `data:application/pdf;base64,${fileData}`,
        isOverlayRequired: "false",
        language: "eng",
        filetype: "PDF",
      });
    } else {
      // Legacy: for URL-based OCR (if needed later)
      requestBody = new URLSearchParams({
        url: fileData,
        isOverlayRequired: "false",
        language: "eng",
        filetype: "PDF",
      });
    }

    // Call OCR.Space API
    const response = await fetch("https://api.ocr.space/parse/image", {
      method: "POST",
      headers: {
        "apikey": apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: requestBody,
    });

    if (!response.ok) {
      return { success: false, error: "OCR API request failed" };
    }

    const data = await response.json();

    if (data.OCRExitCode !== 1) {
      console.error("OCR Error:", data.ErrorMessage);
      return { success: false, error: data.ErrorMessage || "Failed to extract text" };
    }

    // Extract text from all pages
    const extractedText = data.ParsedResults
      .map((result: any) => result.ParsedText)
      .join("\n\n")
      .trim();

    if (!extractedText) {
      return { success: false, error: "No text found in the PDF" };
    }

    // Update CV record with extracted text using query function
    // Note: We need to get the userId first for the query function
    const cvRecord = await getCVByIdInternal(cvId);
    if (cvRecord) {
      await updateCVExtractedText(cvId, cvRecord.userId, extractedText);
    }

    revalidatePath("/dashboard/cv-analyser");

    return { 
      success: true, 
      extractedText 
    };

  } catch (error) {
    console.error("Extract text error:", error);
    return { success: false, error: "Failed to extract text from PDF" };
  }
}

/**
 * Send extracted text to OpenAI for analysis
 */
export async function analyzeCV(cvId: string): Promise<OpenAIAnalysisResult> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "User not authenticated" };
    }

    // Get CV record with extracted text using query function
    const cvRecord = await getCVByIdInternal(cvId);

    if (!cvRecord || cvRecord.userId !== userId) {
      return { success: false, error: "CV not found" };
    }

    if (!cvRecord.extractedText) {
      return { success: false, error: "No extracted text available. Please extract text first." };
    }

    const openAIKey = process.env.OPENAI_API_KEY;
    if (!openAIKey) {
      return { success: false, error: "AI analysis service not configured" };
    }

    // Prepare prompt for OpenAI
    const prompt = `
Analyze the following CV/Resume and provide comprehensive feedback. Score the CV across these key areas:

1. **Clarity & Structure** (out of 10): How well-organized and easy to read is the CV?
2. **Skills & Experience** (out of 10): How relevant and impressive are the skills and experience?
3. **Formatting & Design** (out of 10): How professional and visually appealing is the layout?
4. **Impact & Achievements** (out of 10): How well does it showcase accomplishments and results?

Provide an overall score (out of 10) and detailed feedback with specific suggestions for improvement.

IMPORTANT: Respond ONLY with valid JSON in this exact structure, no markdown formatting or code blocks:
{
  "overallScore": number,
  "clarityScore": number,
  "skillsScore": number,
  "formattingScore": number,
  "impactScore": number,
  "feedback": {
    "strengths": ["list", "of", "strengths"],
    "improvements": ["list", "of", "suggestions"],
    "overallSummary": "detailed summary paragraph"
  }
}

CV Text:
${cvRecord.extractedText}
`;

    // Call OpenAI API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openAIKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert HR professional and career coach. Analyze CVs and provide constructive, actionable feedback. Always respond with valid JSON only, no markdown formatting."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      console.error("OpenAI API error:", await response.text());
      return { success: false, error: "AI analysis failed" };
    }

    const responseData = await response.json();
    let analysis = responseData.choices[0]?.message?.content;

    if (!analysis) {
      return { success: false, error: "No analysis received from AI" };
    }

    // Clean the analysis response - remove markdown code blocks if present
    analysis = analysis.trim();
    
    // Remove ```json and ``` markers if they exist
    if (analysis.startsWith('```json')) {
      analysis = analysis.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (analysis.startsWith('```')) {
      analysis = analysis.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Trim again after cleanup
    analysis = analysis.trim();

    // Validate that it's valid JSON before saving
    try {
      JSON.parse(analysis);
    } catch (parseError) {
      console.error("Failed to parse analysis JSON:", parseError);
      console.error("Raw analysis:", analysis);
      return { success: false, error: "AI returned invalid analysis format" };
    }

    // Update CV record with analysis using query function
    await updateCVAnalysis(cvId, userId, analysis);

    revalidatePath("/dashboard/cv-analyser");

    return { 
      success: true, 
      analysis 
    };

  } catch (error) {
    console.error("Analyze CV error:", error);
    return { success: false, error: "Failed to analyze CV" };
  }
}

/**
 * Get all CVs for the current user
 */
export async function getUserCVs() {
  try {
    const { userId } = auth();
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const cvs = await getCVsByUserId(userId);
    return cvs;

  } catch (error) {
    console.error("Get user CVs error:", error);
    throw new Error("Failed to fetch CVs");
  }
}

/**
 * Get a specific CV by ID
 */
export async function getCVById(cvId: string) {
  try {
    const { userId } = auth();
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const cv = await getCVByIdQuery(cvId, userId);
    if (!cv) {
      throw new Error("CV not found");
    }

    return cv;

  } catch (error) {
    console.error("Get CV by ID error:", error);
    throw new Error("Failed to fetch CV");
  }
}

/**
 * Update CV new text content
 */
export async function updateCVNewText(cvId: string, newCvText: string): Promise<UpdateCVTextResult> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "User not authenticated" };
    }

    // Update CV record with new text using query function
    const updatedCV = await updateCVNewTextQuery(cvId, userId, newCvText);

    if (!updatedCV) {
      return { success: false, error: "CV not found" };
    }

    revalidatePath("/dashboard/cv-analyser");

    return { 
      success: true, 
      cvId: cvId
    };

  } catch (error) {
    console.error("Update CV new text error:", error);
    return { success: false, error: "Failed to update CV text" };
  }
}

/**
 * Delete a CV by ID
 */
export async function deleteCV(cvId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "User not authenticated" };
    }

    // Delete from database using query function (includes ownership verification)
    const deleted = await deleteCVQuery(cvId, userId);

    if (!deleted) {
      return { success: false, error: "CV not found" };
    }

    revalidatePath("/dashboard/cv-analyser");

    return { success: true };

  } catch (error) {
    console.error("Delete CV error:", error);
    return { success: false, error: "Failed to delete CV" };
  }
} 