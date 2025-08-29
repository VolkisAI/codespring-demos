import { db } from "@/db/db";
import { linksTable, type InsertLink, type SelectLink } from "@/db/schema/links-schema";
import { eq, and, asc, desc } from "drizzle-orm";

/**
 * Links Queries
 * Comprehensive database operations for Linktree links management
 * Location: /db/queries/links-queries.ts
 */

// CREATE: Insert a new link
export async function createLink(linkData: {
  userId: string;
  title: string;
  url: string;
}): Promise<SelectLink> {
  try {
    // Get the highest order index for this user to append new link at the end
    const maxOrderResult = await db
      .select({ maxOrder: linksTable.orderIndex })
      .from(linksTable)
      .where(eq(linksTable.userId, linkData.userId))
      .orderBy(desc(linksTable.orderIndex))
      .limit(1);

    const nextOrderIndex = (maxOrderResult[0]?.maxOrder ?? -1) + 1;

    const [newLink] = await db
      .insert(linksTable)
      .values({
        userId: linkData.userId,
        title: linkData.title,
        url: linkData.url,
        orderIndex: nextOrderIndex,
        isActive: "true"
      })
      .returning();

    return newLink;
  } catch (error) {
    console.error("Error creating link:", error);
    throw new Error("Failed to create link");
  }
}

// READ: Get all links for a user, ordered by orderIndex
export async function getLinksByUserId(userId: string): Promise<SelectLink[]> {
  try {
    const links = await db
      .select()
      .from(linksTable)
      .where(eq(linksTable.userId, userId))
      .orderBy(asc(linksTable.orderIndex));

    return links;
  } catch (error) {
    console.error("Error fetching links:", error);
    throw new Error("Failed to fetch links");
  }
}

// READ: Get active links for public display
export async function getActiveLinksByUserId(userId: string): Promise<SelectLink[]> {
  try {
    const links = await db
      .select()
      .from(linksTable)
      .where(
        and(
          eq(linksTable.userId, userId),
          eq(linksTable.isActive, "true")
        )
      )
      .orderBy(asc(linksTable.orderIndex));

    return links;
  } catch (error) {
    console.error("Error fetching active links:", error);
    throw new Error("Failed to fetch active links");
  }
}

// READ: Get a specific link by ID
export async function getLinkById(linkId: string, userId: string): Promise<SelectLink | null> {
  try {
    const [link] = await db
      .select()
      .from(linksTable)
      .where(
        and(
          eq(linksTable.id, linkId),
          eq(linksTable.userId, userId)
        )
      )
      .limit(1);

    return link || null;
  } catch (error) {
    console.error("Error fetching link:", error);
    throw new Error("Failed to fetch link");
  }
}

// UPDATE: Update a link's details
export async function updateLink(
  linkId: string,
  userId: string,
  updates: Partial<Pick<InsertLink, 'title' | 'url' | 'isActive'>>
): Promise<SelectLink | null> {
  try {
    const [updatedLink] = await db
      .update(linksTable)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(linksTable.id, linkId),
          eq(linksTable.userId, userId)
        )
      )
      .returning();

    return updatedLink || null;
  } catch (error) {
    console.error("Error updating link:", error);
    throw new Error("Failed to update link");
  }
}

// UPDATE: Reorder links for a user
export async function reorderLinks(
  userId: string,
  linkOrders: { id: string; orderIndex: number }[]
): Promise<boolean> {
  try {
    // Use a transaction to update all link orders atomically
    await db.transaction(async (tx) => {
      for (const { id, orderIndex } of linkOrders) {
        await tx
          .update(linksTable)
          .set({ 
            orderIndex,
            updatedAt: new Date()
          })
          .where(
            and(
              eq(linksTable.id, id),
              eq(linksTable.userId, userId)
            )
          );
      }
    });

    return true;
  } catch (error) {
    console.error("Error reordering links:", error);
    throw new Error("Failed to reorder links");
  }
}

// DELETE: Delete a link
export async function deleteLink(linkId: string, userId: string): Promise<boolean> {
  try {
    const result = await db
      .delete(linksTable)
      .where(
        and(
          eq(linksTable.id, linkId),
          eq(linksTable.userId, userId)
        )
      );

    return true;
  } catch (error) {
    console.error("Error deleting link:", error);
    throw new Error("Failed to delete link");
  }
}

// UTILITY: Toggle link active status
export async function toggleLinkStatus(
  linkId: string,
  userId: string
): Promise<SelectLink | null> {
  try {
    // First get the current status
    const currentLink = await getLinkById(linkId, userId);
    if (!currentLink) return null;

    const newStatus = currentLink.isActive === "true" ? "false" : "true";

    return await updateLink(linkId, userId, { isActive: newStatus });
  } catch (error) {
    console.error("Error toggling link status:", error);
    throw new Error("Failed to toggle link status");
  }
}

// UTILITY: Count total links for a user
export async function getLinkCount(userId: string): Promise<number> {
  try {
    const result = await db
      .select({ count: linksTable.id })
      .from(linksTable)
      .where(eq(linksTable.userId, userId));

    return result.length;
  } catch (error) {
    console.error("Error counting links:", error);
    throw new Error("Failed to count links");
  }
}
