import { useState } from "react";
import { AppHeader } from "./AppHeader";
import type { AppView } from "./AppHeader";
import { SessionView } from "./views/SessionView";
import { SettingsView } from "./views/SettingsView";
import { useLocale } from "@/hooks/useLocale";

export function App() {
  const [view, setView] = useState<AppView>("session");
  // Subscribing here re-renders the whole tree when the language changes in Settings.
  useLocale();

  return (
    <div className="flex h-full min-w-[300px] flex-col bg-background">
      <AppHeader view={view} onViewChange={setView} />

      <main className="min-h-0 flex-1 overflow-y-auto">
        {/* h-full lets the timeline fill the pane and scroll its own list; Settings simply grows past it. */}
        <div key={view} className="h-full animate-fade-in">
          {view === "settings" ? <SettingsView /> : <SessionView />}
        </div>
      </main>
    </div>
  );
}
