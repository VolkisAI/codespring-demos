"use client";

import { SelectLink } from "@/db/schema/links-schema";
import { ExternalLink, User, Instagram, Twitter, Youtube, Globe, Github, Linkedin, Facebook } from "lucide-react";

interface LivePreviewProps {
  links: SelectLink[];
  theme: any;
  profile?: {
    displayName?: string;
    bio?: string;
    profileImage?: string;
  };
  username?: string;
}

export function LivePreview({ links, theme, profile, username = "yourname" }: LivePreviewProps) {
  const activeLinks = links.filter(link => link.isActive === "true");

  const fontImportUrl = () => {
    const fontName = (theme.fontFamily || "Inter").replace(/ /g, "+");
    // Special handling for fonts that need specific imports
    const fontWeights = fontName === "Dancing+Script" || fontName === "Pacifico" || fontName === "Caveat" 
      ? "wght@400;700" 
      : "wght@300;400;500;600;700;800";
    return `https://fonts.googleapis.com/css2?family=${fontName}:${fontWeights}&display=swap`;
  };

  // Generate gradient background options
  const getBackgroundStyle = () => {
    const bgColor = theme.backgroundColor || "#ffffff";
    
    // If it's a simple color, create a subtle gradient
    if (bgColor.startsWith("#")) {
      return {
        background: `linear-gradient(135deg, ${bgColor} 0%, ${adjustColor(bgColor, -20)} 100%)`,
      };
    }
    return { backgroundColor: bgColor };
  };

  // Helper to adjust color brightness
  const adjustColor = (color: string, amount: number) => {
    const usePound = color[0] === "#";
    const col = usePound ? color.slice(1) : color;
    const num = parseInt(col, 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount));
    const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount));
    return (usePound ? "#" : "") + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
  };

  // Get icon for social platforms
  const getSocialIcon = (url: string) => {
    if (url.includes("instagram.com")) return <Instagram className="h-4 w-4" />;
    if (url.includes("twitter.com") || url.includes("x.com")) return <Twitter className="h-4 w-4" />;
    if (url.includes("youtube.com")) return <Youtube className="h-4 w-4" />;
    if (url.includes("github.com")) return <Github className="h-4 w-4" />;
    if (url.includes("linkedin.com")) return <Linkedin className="h-4 w-4" />;
    if (url.includes("facebook.com")) return <Facebook className="h-4 w-4" />;
    return <Globe className="h-4 w-4" />;
  };

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Preview Header - iPhone-like mockup */}
      <div className="bg-gray-900 px-4 py-3 flex items-center justify-between border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-600 transition-colors"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-600 transition-colors"></div>
            <div className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-600 transition-colors"></div>
          </div>
          <span className="text-sm text-gray-400">Live Preview</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span className="font-mono">linktree.com/{username}</span>
          <ExternalLink className="h-3 w-3" />
        </div>
      </div>

      {/* Phone Mockup Container */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-900">
        <div className="relative">
          {/* Phone Frame */}
          <div className="relative mx-auto border-gray-800 bg-gray-800 border-[14px] rounded-[2.5rem] h-[700px] w-[350px] shadow-2xl">
            {/* Phone Screen */}
            <div 
              className="h-full w-full rounded-[2rem] overflow-y-auto overflow-x-hidden"
              style={getBackgroundStyle()}
            >
              {theme.fontFamily && (
                <link href={fontImportUrl()} rel="stylesheet" />
              )}
              
              <div 
                className="min-h-full px-6 py-10 flex flex-col items-center"
                style={{ fontFamily: theme.fontFamily || "Inter" }}
              >
                {/* Profile Section */}
                <div className="w-full max-w-sm mb-8 text-center">
                  {/* Profile Image */}
                  <div className="w-28 h-28 mx-auto mb-4 relative">
                    {profile?.profileImage ? (
                      <div className="w-full h-full rounded-full overflow-hidden ring-4 ring-white/20">
                        <img
                          src={profile.profileImage}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center ring-4 ring-white/20">
                        <User className="h-14 w-14 text-gray-500" />
                      </div>
                    )}
                  </div>
                  
                  {/* Display Name */}
                  <h1 
                    className="text-2xl font-bold mb-2"
                    style={{ color: theme.buttonColor || "#000000" }}
                  >
                    {profile?.displayName || `@${username}`}
                  </h1>
                  
                  {/* Bio */}
                  {profile?.bio && (
                    <p 
                      className="text-sm opacity-80 max-w-xs mx-auto"
                      style={{ color: theme.buttonColor || "#000000" }}
                    >
                      {profile.bio}
                    </p>
                  )}
                </div>

                {/* Links Section */}
                <div className="w-full space-y-3">
                  {activeLinks.length === 0 ? (
                    <div className="text-center py-12 opacity-50">
                      <Globe className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm" style={{ color: theme.buttonColor || "#000000" }}>
                        Your links will appear here
                      </p>
                    </div>
                  ) : (
                    activeLinks.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block w-full px-6 py-4 text-center font-medium transition-all hover:scale-[1.02] hover:shadow-xl relative overflow-hidden"
                        style={{
                          backgroundColor: theme.buttonColor || "#000000",
                          color: theme.textColor || "#ffffff",
                          borderRadius: `${theme.buttonRadius || 8}px`,
                        }}
                      >
                        {/* Hover effect overlay */}
                        <div 
                          className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity"
                          style={{ backgroundColor: theme.textColor || "#ffffff" }}
                        />
                        
                        {/* Link content */}
                        <div className="relative flex items-center justify-center gap-2">
                          {getSocialIcon(link.url)}
                          <span>{link.title}</span>
                        </div>
                      </a>
                    ))
                  )}
                </div>

                {/* Footer */}
                <div className="mt-auto pt-16">
                  <div 
                    className="text-center text-xs opacity-50"
                    style={{ color: theme.buttonColor || "#000000" }}
                  >
                    Powered by Linktree Clone
                  </div>
                </div>
              </div>
            </div>
            
            {/* Phone Notch */}
            <div className="absolute top-0 inset-x-0">
              <div className="mx-auto bg-gray-800 h-6 w-40 rounded-b-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}