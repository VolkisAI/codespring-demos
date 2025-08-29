"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { createLinktreeLink } from "@/actions/linktree-actions";
import { toast } from "sonner";

interface AddLinkFormProps {
  userId: string;
  onAdd: () => void;
}

export function AddLinkForm({ userId, onAdd }: AddLinkFormProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !url.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    const result = await createLinktreeLink({
      title: title.trim(),
      url: url.trim(),
      userId,
    });

    if (result.success) {
      toast.success("Link added successfully");
      setTitle("");
      setUrl("");
      setIsAdding(false);
      onAdd();
    } else {
      toast.error(result.error || "Failed to add link");
    }
    setIsLoading(false);
  };

  if (!isAdding) {
    return (
      <Button
        onClick={() => setIsAdding(true)}
        className="w-full"
        variant="outline"
      >
        <Plus className="h-4 w-4 mr-2" />
        Add New Link
      </Button>
    );
  }

  return (
    <Card className="p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Link title"
          className="font-medium"
          disabled={isLoading}
        />
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          type="url"
          disabled={isLoading}
        />
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsAdding(false);
              setTitle("");
              setUrl("");
            }}
            disabled={isLoading}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isLoading}
            className="flex-1"
          >
            Add Link
          </Button>
        </div>
      </form>
    </Card>
  );
}