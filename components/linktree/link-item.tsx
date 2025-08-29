"use client";

import { useState } from "react";
import { GripVertical, Edit2, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { updateLinktreeLink, deleteLinktreeLink } from "@/actions/linktree-actions";
import { SelectLink } from "@/db/schema/links-schema";
import { toast } from "sonner";

interface LinkItemProps {
  link: SelectLink;
  onUpdate: () => void;
  isDragging?: boolean;
  dragHandleProps?: any;
}

export function LinkItem({ link, onUpdate, isDragging, dragHandleProps }: LinkItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(link.title);
  const [url, setUrl] = useState(link.url);
  const [isActive, setIsActive] = useState(link.isActive === "true");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    const result = await updateLinktreeLink(link.id, {
      title,
      url,
      isActive: isActive ? "true" : "false",
    });
    
    if (result.success) {
      toast.success("Link updated successfully");
      setIsEditing(false);
      onUpdate();
    } else {
      toast.error(result.error || "Failed to update link");
    }
    setIsLoading(false);
  };

  const handleDelete = async () => {
    console.log("Delete button clicked for link:", link.id);
    if (!confirm("Are you sure you want to delete this link?")) return;
    
    setIsLoading(true);
    console.log("Calling deleteLinktreeLink for:", link.id);
    const result = await deleteLinktreeLink(link.id);
    console.log("Delete result:", result);
    
    if (result.success) {
      toast.success("Link deleted successfully");
      onUpdate();
    } else {
      toast.error(result.error || "Failed to delete link");
    }
    setIsLoading(false);
  };

  const handleToggleActive = async () => {
    setIsActive(!isActive);
    const result = await updateLinktreeLink(link.id, {
      isActive: !isActive ? "true" : "false",
    });
    
    if (result.success) {
      toast.success(isActive ? "Link deactivated" : "Link activated");
      onUpdate();
    } else {
      toast.error(result.error || "Failed to update link");
      setIsActive(isActive);
    }
  };

  if (isEditing) {
    return (
      <Card className={`p-4 ${isDragging ? "opacity-50" : ""}`}>
        <div className="space-y-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Link title"
            className="font-medium"
          />
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            type="url"
          />
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <span className="text-sm text-muted-foreground">Active</span>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setTitle(link.title);
                  setUrl(link.url);
                  setIsActive(link.isActive === "true");
                }}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isLoading}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={`p-4 ${isDragging ? "opacity-50" : ""} ${
        !isActive ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="cursor-move" {...dragHandleProps}>
          <GripVertical className="h-5 w-5 text-muted-foreground" />
        </div>
        
        <div className="flex-1">
          <h4 className="font-medium">{link.title}</h4>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1"
          >
            {link.url}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        
        <div className="flex items-center gap-2">
          <Switch
            checked={isActive}
            onCheckedChange={handleToggleActive}
            disabled={isLoading}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              console.log("Edit button clicked for link:", link.id);
              setIsEditing(true);
            }}
            disabled={isLoading}
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDelete}
            disabled={isLoading}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}