/**
 * Public Linktree Page
 * Displays the user's linktree to visitors
 */

import { getPublicLinktreeData } from "@/actions/linktree-actions";
import { PublicLinktreeView } from "@/components/linktree/public-linktree-view";
import { notFound } from "next/navigation";

interface PageProps {
  params: {
    userId: string;
  };
}

export default async function PublicLinkTreePage({ params }: PageProps) {
  const { userId } = params;
  
  // Fetch the user's linktree data
  const result = await getPublicLinktreeData(userId);
  
  if (!result.success || !result.data) {
    notFound();
  }
  
  const { links, theme, profile } = result.data;
  
  return (
    <PublicLinktreeView
      links={links}
      theme={theme}
      profile={profile}
      username={userId}
    />
  );
}

// Generate metadata for SEO
export async function generateMetadata({ params }: PageProps) {
  const { userId } = params;
  const result = await getPublicLinktreeData(userId);
  
  if (!result.success || !result.data) {
    return {
      title: "Link Tree",
      description: "Share your links with the world",
    };
  }
  
  const { profile } = result.data;
  const displayName = profile.displayName || `@${userId}`;
  
  return {
    title: `${displayName} - Link Tree`,
    description: profile.bio || `Check out ${displayName}'s links`,
  };
}