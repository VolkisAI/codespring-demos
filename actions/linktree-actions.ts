"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { 
  createLink, 
  getLinksByUserId, 
  updateLink, 
  deleteLink,
  reorderLinks,
  getActiveLinksByUserId
} from "@/db/queries/links-queries";

/**
 * Linktree Actions
 * Server actions for managing Linktree links with proper database integration
 * Location: /actions/linktree-actions.ts
 */

// Link Management Actions
export async function getLinktreeLinks(userId: string) {
  try {
    const { userId: authUserId } = auth();
    if (!authUserId) {
      return { success: false, error: "Not authenticated" };
    }

    // Only allow users to fetch their own links
    if (authUserId !== userId) {
      return { success: false, error: "Unauthorized access" };
    }

    const userLinks = await getLinksByUserId(userId);
    return { success: true, data: userLinks };
  } catch (error) {
    console.error("Error fetching links:", error);
    return { success: false, error: "Failed to fetch links" };
  }
}

export async function createLinktreeLink(data: {
  title: string;
  url: string;
  userId: string;
}) {
  try {
    const { userId: authUserId } = auth();
    if (!authUserId) {
      return { success: false, error: "Not authenticated" };
    }

    // Only allow users to create their own links
    if (authUserId !== data.userId) {
      return { success: false, error: "Unauthorized access" };
    }

    // Basic URL validation
    const urlPattern = /^https?:\/\/.+/;
    if (!urlPattern.test(data.url)) {
      return { success: false, error: "Please enter a valid URL starting with http:// or https://" };
    }

    const newLink = await createLink({
      userId: data.userId,
      title: data.title.trim(),
      url: data.url.trim(),
    });
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${data.userId}`);
    return { success: true, data: newLink };
  } catch (error) {
    console.error("Error creating link:", error);
    return { success: false, error: "Failed to create link" };
  }
}

export async function updateLinktreeLink(
  linkId: string,
  data: {
    title?: string;
    url?: string;
    isActive?: string;
  }
) {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    // Basic URL validation if URL is being updated
    if (data.url) {
      const urlPattern = /^https?:\/\/.+/;
      if (!urlPattern.test(data.url)) {
        return { success: false, error: "Please enter a valid URL starting with http:// or https://" };
      }
    }

    // Trim strings if they exist
    const updates = {
      ...(data.title && { title: data.title.trim() }),
      ...(data.url && { url: data.url.trim() }),
      ...(data.isActive && { isActive: data.isActive }),
    };

    const updatedLink = await updateLink(linkId, userId, updates);
    
    if (!updatedLink) {
      return { success: false, error: "Link not found or unauthorized" };
    }
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${userId}`);
    return { success: true, data: updatedLink };
  } catch (error) {
    console.error("Error updating link:", error);
    return { success: false, error: "Failed to update link" };
  }
}

export async function deleteLinktreeLink(linkId: string) {
  try {
    const { userId } = auth();
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    const deleted = await deleteLink(linkId, userId);
    
    if (!deleted) {
      return { success: false, error: "Link not found or unauthorized" };
    }
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${userId}`);
    return { success: true, data: { id: linkId } };
  } catch (error) {
    console.error("Error deleting link:", error);
    return { success: false, error: "Failed to delete link" };
  }
}

export async function reorderLinktreeLinks(
  userId: string,
  orderedIds: string[]
) {
  try {
    const { userId: authUserId } = auth();
    if (!authUserId) {
      return { success: false, error: "Not authenticated" };
    }

    // Only allow users to reorder their own links
    if (authUserId !== userId) {
      return { success: false, error: "Unauthorized access" };
    }

    // Create the order data
    const linkOrders = orderedIds.map((id, index) => ({
      id,
      orderIndex: index
    }));

    const success = await reorderLinks(userId, linkOrders);
    
    if (!success) {
      return { success: false, error: "Failed to reorder links" };
    }
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${userId}`);
    return { success: true };
  } catch (error) {
    console.error("Error reordering links:", error);
    return { success: false, error: "Failed to reorder links" };
  }
}

// Theme Customization Actions (In-memory for now, can be moved to DB later)
const memoryThemes = new Map<string, any>();

export async function getLinktreeTheme(userId: string) {
  try {
    const theme = memoryThemes.get(userId);
    
    // If no theme exists, return default values
    if (!theme) {
      return {
        success: true,
        data: {
          backgroundColor: "#ffffff",
          buttonColor: "#000000",
          textColor: "#ffffff",
          fontFamily: "Inter",
          buttonRadius: 8,
        },
      };
    }
    
    return { success: true, data: theme };
  } catch (error) {
    console.error("Error fetching theme:", error);
    return { success: false, error: "Failed to fetch theme" };
  }
}

export async function updateLinktreeTheme(
  userId: string,
  themeData: {
    backgroundColor?: string;
    buttonColor?: string;
    textColor?: string;
    fontFamily?: string;
    buttonRadius?: number;
  }
) {
  try {
    const { userId: authUserId } = auth();
    if (!authUserId) {
      return { success: false, error: "Not authenticated" };
    }

    // Only allow users to update their own theme
    if (authUserId !== userId) {
      return { success: false, error: "Unauthorized access" };
    }

    const existingTheme = memoryThemes.get(userId) || {};
    
    const updatedTheme = {
      id: existingTheme.id || crypto.randomUUID(),
      userId,
      ...existingTheme,
      ...themeData,
      updatedAt: new Date(),
    };
    
    memoryThemes.set(userId, updatedTheme);
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${userId}`);
    return { success: true, data: updatedTheme };
  } catch (error) {
    console.error("Error updating theme:", error);
    return { success: false, error: "Failed to update theme" };
  }
}

// Profile Management Actions (In-memory for now, can be moved to DB later)
const memoryProfiles = new Map<string, any>();

export async function getLinktreeProfile(userId: string) {
  try {
    const profile = memoryProfiles.get(userId);
    
    if (!profile) {
      return {
        success: true,
        data: {
          displayName: "",
          bio: "",
          profileImage: "",
        },
      };
    }
    
    return { success: true, data: profile };
  } catch (error) {
    console.error("Error fetching profile:", error);
    return { success: false, error: "Failed to fetch profile" };
  }
}

export async function updateLinktreeProfile(
  userId: string,
  profileData: {
    displayName?: string;
    bio?: string;
    profileImage?: string;
  }
) {
  try {
    const { userId: authUserId } = auth();
    if (!authUserId) {
      return { success: false, error: "Not authenticated" };
    }

    // Only allow users to update their own profile
    if (authUserId !== userId) {
      return { success: false, error: "Unauthorized access" };
    }

    const existingProfile = memoryProfiles.get(userId) || {};
    
    const updatedProfile = {
      id: existingProfile.id || crypto.randomUUID(),
      userId,
      ...existingProfile,
      ...profileData,
      updatedAt: new Date(),
    };
    
    memoryProfiles.set(userId, updatedProfile);
    
    revalidatePath("/dashboard/linktree");
    revalidatePath(`/linktree/${userId}`);
    return { success: true, data: updatedProfile };
  } catch (error) {
    console.error("Error updating profile:", error);
    return { success: false, error: "Failed to update profile" };
  }
}

// Get all data for a user (for public page)
export async function getPublicLinktreeData(userId: string) {
  try {
    console.log("Fetching public data for user:", userId);
    
    // Get active links from database
    const links = await getActiveLinksByUserId(userId);
    
    // Get theme and profile from memory (for now)
    const theme = memoryThemes.get(userId) || {
      backgroundColor: "#ffffff",
      buttonColor: "#000000",
      textColor: "#ffffff",
      fontFamily: "Inter",
      buttonRadius: 8,
    };
    
    const profile = memoryProfiles.get(userId) || {
      displayName: "",
      bio: "",
      profileImage: "",
    };
    
    console.log("Found data - Links:", links.length, "Theme:", theme, "Profile:", profile);
    
    return {
      success: true,
      data: {
        links,
        theme,
        profile,
      },
    };
  } catch (error) {
    console.error("Error fetching public data:", error);
    return { success: false, error: "Failed to fetch public data" };
  }
}