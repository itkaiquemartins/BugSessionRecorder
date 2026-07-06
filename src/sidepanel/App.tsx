import { useState } from "react";
import { SessionView } from "./views/SessionView";
import { SettingsView } from "./views/SettingsView";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import appIcon from "../../public/icons/icon128.png";

export function App() {
  const [tab, setTab] = useState("session");

  return (
    <div className="flex h-full min-w-[300px] flex-col bg-background">
      <header className="flex shrink-0 flex-col gap-3 border-b border-border px-4 pb-3 pt-3.5">
        <div className="flex items-center gap-2.5">
          <img src={appIcon} alt="" className="h-8 w-8 rounded-xl shadow-lg shadow-primary/20" />
          <h1 className="text-sm font-semibold text-foreground">Bug Session Recorder</h1>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="session">Sessão</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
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
