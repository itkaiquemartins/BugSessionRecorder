import { useState } from "react";
import { SessionView } from "./views/SessionView";
import { SettingsView } from "./views/SettingsView";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { t } from "@/lib/i18n";
import { useLocale } from "@/hooks/useLocale";

export function App() {
  const [tab, setTab] = useState("session");
  // Subscribing here re-renders the whole tree when the language changes in Settings.
  useLocale();

  return (
    <div className="flex h-full min-w-[300px] flex-col bg-background">
      <header className="flex shrink-0 flex-col gap-3 border-b border-border px-4 pb-4 pt-5">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="session">{t.tabs.session}</TabsTrigger>
            <TabsTrigger value="settings">{t.tabs.settings}</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 overflow-y-auto">
        <TabsContent value="session">
          <SessionView />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
