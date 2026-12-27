import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "You are offline",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <WifiOff className="size-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold">
          You are offline
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          StudyForge needs a connection to load your material and worksheets.
          Check your connection and try again.
        </p>
        <Button asChild className="mt-6 w-full">
          <a href="/dashboard">Try again</a>
        </Button>
      </div>
    </main>
  );
}
