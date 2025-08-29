"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * UrlConfirmation
 * Simple confirmation alert used to display submission success.
 * Location: /components/enter-video-url/url-confirmation.tsx
 */
export function UrlConfirmation({ title = "Submitted", description = "Your URL was submitted successfully." }: { title?: string; description?: string }) {
  return (
    <Alert>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
} 