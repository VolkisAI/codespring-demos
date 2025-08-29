/**
 * Linktree page for managing links and customizing theme
 * Split layout with admin area on the left and live preview on the right
 */
"use client";

import { useState, useEffect } from "react";
import { LinkList } from "@/components/linktree/link-list";
import { ThemeCustomizer } from "@/components/linktree/theme-customizer";
import { ProfileEditor } from "@/components/linktree/profile-editor";
import { LivePreview } from "@/components/linktree/live-preview";
import { getLinktreeLinks, getLinktreeTheme, getLinktreeProfile } from "@/actions/linktree-actions";
import { SelectLink } from "@/db/schema/links-schema";
import { useAuth } from "@clerk/nextjs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link2, Palette, User, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function LinktreePage() {
  const { userId } = useAuth();
  const [links, setLinks] = useState<SelectLink[]>([]);
  const [theme, setTheme] = useState<any>({
    backgroundColor: "#ffffff",
    buttonColor: "#000000",
    textColor: "#ffffff",
    fontFamily: "Inter",
    buttonRadius: 8,
  });
  const [profile, setProfile] = useState({
    displayName: "",
    bio: "",
    profileImage: "",
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchInitialData();
    }
  }, [userId]);

  const fetchInitialData = async () => {
    if (!userId) return;

    setIsLoading(true);
    
    // Fetch links, theme, and profile in parallel
    const [linksResult, themeResult, profileResult] = await Promise.all([
      getLinktreeLinks(userId),
      getLinktreeTheme(userId),
      getLinktreeProfile(userId),
    ]);

    if (linksResult.success && linksResult.data) {
      setLinks(linksResult.data);
    }

    if (themeResult.success && themeResult.data) {
      setTheme(themeResult.data);
    }

    if (profileResult.success && profileResult.data) {
      setProfile(profileResult.data);
    }

    setIsLoading(false);
  };

  const handleLinksUpdate = (updatedLinks: SelectLink[]) => {
    setLinks(updatedLinks);
  };

  const handleThemeUpdate = (updatedTheme: any) => {
    setTheme(updatedTheme);
  };

  const handleProfileUpdate = (updatedProfile: any) => {
    setProfile(updatedProfile);
  };

  if (!userId) {
    return (
      <main className="p-6 md:p-10">
        <div className="text-center">Please sign in to manage your linktree.</div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="p-6 md:p-10">
        <div className="text-center">Loading...</div>
      </main>
    );
  }

  return (
    <main className="h-screen flex flex-col">
      {/* Header */}
      <div className="border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Link Tree</h1>
          <p className="text-muted-foreground">Manage your links and customize your page</p>
        </div>
        <Link href={`/linktree/${userId}`} target="_blank">
          <Button variant="outline">
            <ExternalLink className="h-4 w-4 mr-2" />
            View Public Page
          </Button>
        </Link>
      </div>

      {/* Main Content - Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side - Admin Area */}
        <div className="w-full lg:w-1/2 border-r overflow-auto">
          <div className="p-6">
            <Tabs defaultValue="links" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="links" className="flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Links
                </TabsTrigger>
                <TabsTrigger value="profile" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Profile
                </TabsTrigger>
                <TabsTrigger value="theme" className="flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Theme
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="links" className="mt-6">
                <LinkList 
                  userId={userId} 
                  links={links}
                  onLinksUpdate={handleLinksUpdate}
                />
              </TabsContent>
              
              <TabsContent value="profile" className="mt-6">
                <ProfileEditor
                  userId={userId}
                  profile={profile}
                  onProfileUpdate={handleProfileUpdate}
                />
              </TabsContent>
              
              <TabsContent value="theme" className="mt-6">
                <ThemeCustomizer
                  userId={userId}
                  theme={theme}
                  onThemeUpdate={handleThemeUpdate}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Right Side - Live Preview */}
        <div className="hidden lg:block lg:w-1/2">
          <LivePreview
            links={links}
            theme={theme}
            profile={profile}
            username={userId}
          />
        </div>
      </div>

      {/* Mobile Preview Notice */}
      <div className="lg:hidden border-t px-6 py-3 bg-blue-50 text-blue-800 text-sm">
        Preview is available on larger screens. Your changes are being saved.
      </div>
    </main>
  );
}