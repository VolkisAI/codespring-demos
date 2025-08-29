"use client";

import { SelectLink } from "@/db/schema/links-schema";
import { User, Instagram, Twitter, Youtube, Globe, Github, Linkedin, Facebook } from "lucide-react";
import { useEffect } from "react";

interface PublicLinktreeViewProps {
  links: any[];
  theme: any;
  profile: {
    displayName?: string;
    bio?: string;
    profileImage?: string;
  };
  username?: string;
}

export function PublicLinktreeView({ links, theme, profile, username = "user" }: PublicLinktreeViewProps) {
  const activeLinks = links.filter(link => link.isActive !== false);

  useEffect(() => {
    // Apply font if needed
    if (theme.fontFamily) {
      const fontName = (theme.fontFamily || "Inter").replace(/ /g, "+");
      // Special handling for fonts that need specific imports
      const fontWeights = fontName === "Dancing+Script" || fontName === "Pacifico" || fontName === "Caveat" 
        ? "wght@400;700" 
        : "wght@300;400;500;600;700;800";
      
      const link = document.createElement("link");
      link.href = `https://fonts.googleapis.com/css2?family=${fontName}:${fontWeights}&display=swap`;
      link.rel = "stylesheet";
      
      // Check if font is already loaded
      const existingLink = document.querySelector(`link[href*="${fontName}"]`);
      if (!existingLink) {
        document.head.appendChild(link);
      }
    }
  }, [theme.fontFamily]);

  // Generate gradient background
  const getBackgroundStyle = () => {
    const bgColor = theme.backgroundColor || "#ffffff";
    
    if (bgColor.startsWith("#")) {
      return {
        background: `linear-gradient(135deg, ${bgColor} 0%, ${adjustColor(bgColor, -20)} 100%)`,
        minHeight: "100vh",
      };
    }
    return { 
      backgroundColor: bgColor,
      minHeight: "100vh",
    };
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
    if (url.includes("instagram.com")) return <Instagram className="h-5 w-5" />;
    if (url.includes("twitter.com") || url.includes("x.com")) return <Twitter className="h-5 w-5" />;
    if (url.includes("youtube.com")) return <Youtube className="h-5 w-5" />;
    if (url.includes("github.com")) return <Github className="h-5 w-5" />;
    if (url.includes("linkedin.com")) return <Linkedin className="h-5 w-5" />;
    if (url.includes("facebook.com")) return <Facebook className="h-5 w-5" />;
    return <Globe className="h-5 w-5" />;
  };

  return (
    <div 
      style={{
        ...getBackgroundStyle(),
        fontFamily: theme.fontFamily || "Inter",
      }}
      className="relative"
    >
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-4000"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          {/* Profile Section */}
          <div className="text-center mb-10">
            {/* Profile Image */}
            <div className="w-32 h-32 mx-auto mb-6 relative">
              {profile?.profileImage ? (
                <div className="w-full h-full rounded-full overflow-hidden ring-4 ring-white/30 shadow-2xl">
                  <img
                    src={profile.profileImage}
                    alt={profile.displayName || "Profile"}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center ring-4 ring-white/30 shadow-2xl">
                  <User className="h-16 w-16 text-white" />
                </div>
              )}
            </div>
            
            {/* Display Name */}
            <h1 
              className="text-3xl sm:text-4xl font-bold mb-3"
              style={{ color: theme.buttonColor || "#000000" }}
            >
              {profile?.displayName || `@${username}`}
            </h1>
            
            {/* Bio */}
            {profile?.bio && (
              <p 
                className="text-base sm:text-lg opacity-80 max-w-sm mx-auto px-4"
                style={{ color: theme.buttonColor || "#000000" }}
              >
                {profile.bio}
              </p>
            )}
          </div>

          {/* Links Section */}
          <div className="space-y-4 px-4 sm:px-0">
            {activeLinks.length === 0 ? (
              <div className="text-center py-12">
                <Globe className="h-16 w-16 mx-auto mb-4 opacity-20" />
                <p 
                  className="text-lg opacity-50"
                  style={{ color: theme.buttonColor || "#000000" }}
                >
                  No links yet
                </p>
              </div>
            ) : (
              activeLinks.map((link, index) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block w-full px-8 py-5 text-center font-medium transition-all hover:scale-[1.03] hover:shadow-2xl relative overflow-hidden transform"
                  style={{
                    backgroundColor: theme.buttonColor || "#000000",
                    color: theme.textColor || "#ffffff",
                    borderRadius: `${theme.buttonRadius || 12}px`,
                    animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both`,
                  }}
                >
                  {/* Hover effect gradient */}
                  <div 
                    className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                    style={{ 
                      background: `linear-gradient(135deg, transparent, ${theme.textColor || "#ffffff"})` 
                    }}
                  />
                  
                  {/* Link content */}
                  <div className="relative flex items-center justify-center gap-3">
                    {getSocialIcon(link.url)}
                    <span className="text-lg">{link.title}</span>
                  </div>
                </a>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="mt-20 text-center">
            <a
              href="/dashboard/linktree"
              className="inline-flex items-center gap-2 text-sm opacity-40 hover:opacity-60 transition-opacity"
              style={{ color: theme.buttonColor || "#000000" }}
            >
              Create your own Linktree
            </a>
          </div>
        </div>
      </div>

      {/* Custom animation styles */}
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}