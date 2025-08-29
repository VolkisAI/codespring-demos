"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateLinktreeTheme } from "@/actions/linktree-actions";
// Theme types are now handled inline
import { toast } from "sonner";
import { Palette } from "lucide-react";

interface ThemeCustomizerProps {
  userId: string;
  theme: any;
  onThemeUpdate: (theme: any) => void;
}

export function ThemeCustomizer({ userId, theme, onThemeUpdate }: ThemeCustomizerProps) {
  const [backgroundColor, setBackgroundColor] = useState(theme.backgroundColor || "#ffffff");
  const [buttonColor, setButtonColor] = useState(theme.buttonColor || "#000000");
  const [textColor, setTextColor] = useState(theme.textColor || "#ffffff");
  const [fontFamily, setFontFamily] = useState(theme.fontFamily || "Inter");
  const [buttonRadius, setButtonRadius] = useState(theme.buttonRadius || 8);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setBackgroundColor(theme.backgroundColor || "#ffffff");
    setButtonColor(theme.buttonColor || "#000000");
    setTextColor(theme.textColor || "#ffffff");
    setFontFamily(theme.fontFamily || "Inter");
    setButtonRadius(theme.buttonRadius || 8);
  }, [theme]);

  // Load Google Font for preview
  useEffect(() => {
    if (fontFamily) {
      const fontName = fontFamily.replace(/ /g, "+");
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
  }, [fontFamily]);

  const handleSave = async () => {
    setIsLoading(true);
    const themeData = {
      backgroundColor,
      buttonColor,
      textColor,
      fontFamily,
      buttonRadius,
    };

    const result = await updateLinktreeTheme(userId, themeData);

    if (result.success) {
      toast.success("Theme updated successfully");
      onThemeUpdate(themeData);
    } else {
      toast.error(result.error || "Failed to update theme");
    }
    setIsLoading(false);
  };

  const handleColorChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
    onThemeUpdate({
      backgroundColor,
      buttonColor,
      textColor,
      fontFamily,
      buttonRadius,
      [e.target.name]: e.target.value,
    });
  };

  const handleRadiusChange = (value: number[]) => {
    setButtonRadius(value[0]);
    onThemeUpdate({
      backgroundColor,
      buttonColor,
      textColor,
      fontFamily,
      buttonRadius: value[0],
    });
  };

  const handleFontChange = (value: string) => {
    setFontFamily(value);
    onThemeUpdate({
      backgroundColor,
      buttonColor,
      textColor,
      fontFamily: value,
      buttonRadius,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          Theme Customization
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="backgroundColor">Background Color</Label>
          <div className="flex gap-2">
            <Input
              id="backgroundColor"
              name="backgroundColor"
              type="color"
              value={backgroundColor}
              onChange={handleColorChange(setBackgroundColor)}
              className="w-20 h-10"
            />
            <Input
              type="text"
              value={backgroundColor}
              onChange={handleColorChange(setBackgroundColor)}
              placeholder="#ffffff"
              className="flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="buttonColor">Button Color</Label>
          <div className="flex gap-2">
            <Input
              id="buttonColor"
              name="buttonColor"
              type="color"
              value={buttonColor}
              onChange={handleColorChange(setButtonColor)}
              className="w-20 h-10"
            />
            <Input
              type="text"
              value={buttonColor}
              onChange={handleColorChange(setButtonColor)}
              placeholder="#000000"
              className="flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="textColor">Button Text Color</Label>
          <div className="flex gap-2">
            <Input
              id="textColor"
              name="textColor"
              type="color"
              value={textColor}
              onChange={handleColorChange(setTextColor)}
              className="w-20 h-10"
            />
            <Input
              type="text"
              value={textColor}
              onChange={handleColorChange(setTextColor)}
              placeholder="#ffffff"
              className="flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fontFamily">Font Family</Label>
          <Select value={fontFamily} onValueChange={handleFontChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select a font" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Inter">Inter (Clean & Modern)</SelectItem>
              <SelectItem value="Roboto">Roboto (Google Style)</SelectItem>
              <SelectItem value="Open Sans">Open Sans (Friendly)</SelectItem>
              <SelectItem value="Montserrat">Montserrat (Bold & Strong)</SelectItem>
              <SelectItem value="Poppins">Poppins (Rounded & Fun)</SelectItem>
              <SelectItem value="Lato">Lato (Professional)</SelectItem>
              <SelectItem value="Playfair Display">Playfair Display (Elegant)</SelectItem>
              <SelectItem value="Raleway">Raleway (Stylish)</SelectItem>
              <SelectItem value="Bebas Neue">Bebas Neue (Bold Impact)</SelectItem>
              <SelectItem value="Oswald">Oswald (Strong)</SelectItem>
              <SelectItem value="Dancing Script">Dancing Script (Handwritten)</SelectItem>
              <SelectItem value="Pacifico">Pacifico (Casual Script)</SelectItem>
              <SelectItem value="Permanent Marker">Permanent Marker (Marker)</SelectItem>
              <SelectItem value="Caveat">Caveat (Handwritten)</SelectItem>
              <SelectItem value="Space Mono">Space Mono (Monospace)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Choose a font that matches your brand personality
          </p>
          {/* Font Preview */}
          <div 
            className="p-4 bg-gray-50 rounded-lg text-center"
            style={{ fontFamily: fontFamily }}
          >
            <p className="text-lg font-semibold">Preview: {fontFamily}</p>
            <p className="text-sm">The quick brown fox jumps over the lazy dog</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="buttonRadius">Button Radius: {buttonRadius}px</Label>
          <Slider
            id="buttonRadius"
            min={0}
            max={50}
            step={1}
            value={[buttonRadius]}
            onValueChange={handleRadiusChange}
            className="w-full"
          />
        </div>

        <Button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Saving..." : "Save Theme"}
        </Button>
      </CardContent>
    </Card>
  );
}