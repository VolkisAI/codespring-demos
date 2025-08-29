/**
 * Dashboard page for Template App
 * Displays the main dashboard interface for authenticated users
 * Focuses on the primary action: entering a video URL
 */
import UrlInputForm from "@/components/enter-video-url/url-input-form";

/**
 * Main dashboard page component
 * The profile is provided by the parent layout component
 */
export default function DashboardPage() {
  return (
    <main className="p-6 md:p-10">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      <div className="mx-auto max-w-3xl">
        <UrlInputForm />
      </div>
    </main>
  );
} 