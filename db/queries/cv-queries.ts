import { db } from "@/db/db";
import { cvsTable, type InsertCV, type SelectCV } from "@/db/schema/cv-schema";
import { eq, and, desc, asc } from "drizzle-orm";

/**
 * CV Queries
 * Comprehensive database operations for CV management
 * Location: /db/queries/cv-queries.ts
 */

// CREATE: Insert a new CV
export async function createCV(cvData: {
  userId: string;
  name: string;
  extractedText?: string;
  newCvText?: string;
}): Promise<SelectCV> {
  try {
    const [newCV] = await db
      .insert(cvsTable)
      .values({
        userId: cvData.userId,
        name: cvData.name,
        extractedText: cvData.extractedText,
        newCvText: cvData.newCvText,
      })
      .returning();

    return newCV;
  } catch (error) {
    console.error("Error creating CV:", error);
    throw new Error("Failed to create CV");
  }
}

// READ: Get all CVs for a user, ordered by creation date (newest first)
export async function getCVsByUserId(userId: string): Promise<SelectCV[]> {
  try {
    const cvs = await db
      .select()
      .from(cvsTable)
      .where(eq(cvsTable.userId, userId))
      .orderBy(desc(cvsTable.createdAt));

    return cvs;
  } catch (error) {
    console.error("Error fetching CVs:", error);
    throw new Error("Failed to fetch CVs");
  }
}

// READ: Get a specific CV by ID
export async function getCVById(cvId: string, userId: string): Promise<SelectCV | null> {
  try {
    const [cv] = await db
      .select()
      .from(cvsTable)
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .limit(1);

    return cv || null;
  } catch (error) {
    console.error("Error fetching CV:", error);
    throw new Error("Failed to fetch CV");
  }
}

// READ: Get CV by ID without user verification (for internal use)
export async function getCVByIdInternal(cvId: string): Promise<SelectCV | null> {
  try {
    const [cv] = await db
      .select()
      .from(cvsTable)
      .where(eq(cvsTable.id, cvId))
      .limit(1);

    return cv || null;
  } catch (error) {
    console.error("Error fetching CV internally:", error);
    throw new Error("Failed to fetch CV");
  }
}

// UPDATE: Update CV extracted text
export async function updateCVExtractedText(
  cvId: string,
  userId: string,
  extractedText: string
): Promise<SelectCV | null> {
  try {
    const [updatedCV] = await db
      .update(cvsTable)
      .set({ 
        extractedText,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .returning();

    return updatedCV || null;
  } catch (error) {
    console.error("Error updating CV extracted text:", error);
    throw new Error("Failed to update CV extracted text");
  }
}

// UPDATE: Update CV new text content
export async function updateCVNewText(
  cvId: string,
  userId: string,
  newCvText: string
): Promise<SelectCV | null> {
  try {
    const [updatedCV] = await db
      .update(cvsTable)
      .set({ 
        newCvText,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .returning();

    return updatedCV || null;
  } catch (error) {
    console.error("Error updating CV new text:", error);
    throw new Error("Failed to update CV new text");
  }
}

// UPDATE: Update CV analysis
export async function updateCVAnalysis(
  cvId: string,
  userId: string,
  cvAnalysis: string
): Promise<SelectCV | null> {
  try {
    const [updatedCV] = await db
      .update(cvsTable)
      .set({ 
        cvAnalysis,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .returning();

    return updatedCV || null;
  } catch (error) {
    console.error("Error updating CV analysis:", error);
    throw new Error("Failed to update CV analysis");
  }
}

// UPDATE: Update multiple CV fields at once
export async function updateCV(
  cvId: string,
  userId: string,
  updates: Partial<Pick<InsertCV, 'name' | 'extractedText' | 'newCvText' | 'cvAnalysis'>>
): Promise<SelectCV | null> {
  try {
    const [updatedCV] = await db
      .update(cvsTable)
      .set({ 
        ...updates,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .returning();

    return updatedCV || null;
  } catch (error) {
    console.error("Error updating CV:", error);
    throw new Error("Failed to update CV");
  }
}

// DELETE: Delete a CV by ID
export async function deleteCV(cvId: string, userId: string): Promise<boolean> {
  try {
    const result = await db
      .delete(cvsTable)
      .where(
        and(
          eq(cvsTable.id, cvId),
          eq(cvsTable.userId, userId)
        )
      )
      .returning();

    return result.length > 0;
  } catch (error) {
    console.error("Error deleting CV:", error);
    throw new Error("Failed to delete CV");
  }
}

// UTILITY: Count total CVs for a user
export async function getCVCount(userId: string): Promise<number> {
  try {
    const result = await db
      .select({ count: cvsTable.id })
      .from(cvsTable)
      .where(eq(cvsTable.userId, userId));

    return result.length;
  } catch (error) {
    console.error("Error counting CVs:", error);
    throw new Error("Failed to count CVs");
  }
}

// UTILITY: Get CVs with analysis only
export async function getCVsWithAnalysis(userId: string): Promise<SelectCV[]> {
  try {
    const cvs = await db
      .select()
      .from(cvsTable)
      .where(
        and(
          eq(cvsTable.userId, userId),
          // Only get CVs that have analysis
        )
      )
      .orderBy(desc(cvsTable.createdAt));

    return cvs.filter(cv => cv.cvAnalysis !== null);
  } catch (error) {
    console.error("Error fetching CVs with analysis:", error);
    throw new Error("Failed to fetch CVs with analysis");
  }
}

// UTILITY: Get CVs with extracted text only
export async function getCVsWithExtractedText(userId: string): Promise<SelectCV[]> {
  try {
    const cvs = await db
      .select()
      .from(cvsTable)
      .where(eq(cvsTable.userId, userId))
      .orderBy(desc(cvsTable.createdAt));

    return cvs.filter(cv => cv.extractedText !== null);
  } catch (error) {
    console.error("Error fetching CVs with extracted text:", error);
    throw new Error("Failed to fetch CVs with extracted text");
  }
} 