"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { updateLinktreeProfile } from "@/actions/linktree-actions";
import { toast } from "sonner";
import { User, Upload, X } from "lucide-react";

interface ProfileEditorProps {
  userId: string;
  profile: {
    displayName?: string;
    bio?: string;
    profileImage?: string;
  };
  onProfileUpdate: (profile: any) => void;
}

export function ProfileEditor({ userId, profile, onProfileUpdate }: ProfileEditorProps) {
  const [displayName, setDisplayName] = useState(profile.displayName || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [profileImage, setProfileImage] = useState(profile.profileImage || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName || "");
    setBio(profile.bio || "");
    setProfileImage(profile.profileImage || "");
  }, [profile]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          // Calculate new dimensions (max 400x400)
          let width = img.width;
          let height = img.height;
          const maxSize = 400;
          
          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          // Draw and compress
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Convert to base64 with compression
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          resolve(compressedBase64);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 5MB original)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be less than 5MB");
        return;
      }

      // Check file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file");
        return;
      }

      try {
        setIsUploadingImage(true);
        const toastId = toast.loading("Processing image...");
        
        // Compress image before converting to base64
        const compressedImage = await compressImage(file);
        
        // Check compressed size (should be under 500KB after compression)
        const sizeInKB = (compressedImage.length * 0.75) / 1024; // Rough estimate
        if (sizeInKB > 500) {
          toast.dismiss(toastId);
          toast.error("Image is too large even after compression. Please use a smaller image.");
          setIsUploadingImage(false);
          return;
        }
        
        setProfileImage(compressedImage);
        onProfileUpdate({
          displayName,
          bio,
          profileImage: compressedImage,
        });
        toast.dismiss(toastId);
        toast.success("Image uploaded successfully");
        setIsUploadingImage(false);
      } catch (error) {
        toast.error("Failed to process image");
        console.error("Image processing error:", error);
        setIsUploadingImage(false);
      }
    }
  };

  const handleRemoveImage = () => {
    setProfileImage("");
    onProfileUpdate({
      displayName,
      bio,
      profileImage: "",
    });
  };

  const handleSave = async () => {
    setIsLoading(true);
    const profileData = {
      displayName: displayName.trim(),
      bio: bio.trim(),
      profileImage,
    };

    const result = await updateLinktreeProfile(userId, profileData);

    if (result.success) {
      toast.success("Profile updated successfully");
      onProfileUpdate(profileData);
    } else {
      toast.error(result.error || "Failed to update profile");
    }
    setIsLoading(false);
  };

  const handleInputChange = (field: string, value: string) => {
    switch (field) {
      case "displayName":
        setDisplayName(value);
        break;
      case "bio":
        setBio(value);
        break;
    }
    
    // Update preview in real-time
    onProfileUpdate({
      displayName: field === "displayName" ? value : displayName,
      bio: field === "bio" ? value : bio,
      profileImage,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Profile Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Profile Image Upload */}
        <div className="space-y-2">
          <Label>Profile Image</Label>
          <div className="flex items-center gap-4">
            {/* Image Preview */}
            <div className="relative">
              {profileImage ? (
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-gray-200">
                  <img
                    src={profileImage}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={handleRemoveImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center border-2 border-dashed border-gray-300">
                  <User className="h-10 w-10 text-gray-400" />
                </div>
              )}
            </div>

            {/* Upload Button */}
            <div>
              <input
                type="file"
                id="image-upload"
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
              />
              <label htmlFor="image-upload">
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  disabled={isUploadingImage}
                  asChild
                >
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    {isUploadingImage ? "Processing..." : "Upload Image"}
                  </span>
                </Button>
              </label>
              <p className="text-xs text-muted-foreground mt-1">
                Max 5MB • JPG/PNG • Auto-compressed to 400x400
              </p>
            </div>
          </div>
        </div>

        {/* Display Name */}
        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => handleInputChange("displayName", e.target.value)}
            placeholder="Your Name"
            maxLength={50}
          />
          <p className="text-xs text-muted-foreground">
            This is how you'll appear on your linktree page
          </p>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => handleInputChange("bio", e.target.value)}
            placeholder="Tell visitors about yourself..."
            rows={3}
            maxLength={150}
          />
          <p className="text-xs text-muted-foreground">
            {bio.length}/150 characters
          </p>
        </div>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Saving..." : "Save Profile"}
        </Button>
      </CardContent>
    </Card>
  );
}