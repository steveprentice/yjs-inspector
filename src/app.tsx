import * as Y from "yjs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FullScreenDropZone } from "./components/full-screen-drop-zone";
import { InspectorToolbar } from "./components/inspector-toolbar";
import { PreviewPanel } from "./components/preview-panel";
import { Header } from "./components/site-header";
import { ThemeProvider } from "./components/theme-provider";
import { Toaster } from "./components/ui/toaster";
import { toast } from "./components/ui/use-toast";
import { parseYWebsocketConnectTarget } from "./lib/connection-url";
import { WebSocketConnectProvider } from "./providers/websocket";
import type { ConnectProvider } from "./providers/types";
import { useYDoc } from "./state/index";
import { fileToYDoc } from "./utils";

export function App() {
  const [yDoc, setYDoc] = useYDoc();
  const [provider, setProvider] = useState<ConnectProvider | null>(null);
  const [connectState, setConnectState] = useState<
    "connecting" | "connected" | "disconnected"
  >("disconnected");

  const [connectTarget, setConnectTarget] = useState<{
    serverUrl: string;
    room: string;
    sourceUrl: string;
  } | null>(null);

  const urlParam = useMemo(() => {
    if (typeof window === "undefined") return null;
    const raw = new URL(window.location.href).searchParams.get("url");
    return raw?.trim() || null;
  }, []);

  useEffect(() => {
    if (!urlParam) return;

    const parsed = parseYWebsocketConnectTarget(urlParam);
    if (!parsed.ok) {
      toast({
        variant: "destructive",
        title: "Invalid connection URL",
        description: parsed.error,
      });
      return;
    }

    const doc = new Y.Doc();
    setYDoc(doc);
    const nextProvider = new WebSocketConnectProvider(
      parsed.value.serverUrl,
      parsed.value.room,
      doc,
      { params: parsed.value.params },
    );
    setConnectTarget({
      serverUrl: parsed.value.serverUrl,
      room: parsed.value.room,
      sourceUrl: urlParam,
    });
    nextProvider.connect();
    setProvider(nextProvider);
    setConnectState("connecting");
    nextProvider.waitForSynced().then(() => setConnectState("connected"));

    return () => {
      nextProvider.disconnect();
    };
  }, [setYDoc, urlParam]);

  useEffect(() => {
    if (connectState === "disconnected") return;
    if (!provider) return;
    if (yDoc !== provider.doc) {
      provider.disconnect();
      setProvider(null);
      setConnectState("disconnected");
      setConnectTarget(null);
    }
  }, [connectState, provider, yDoc]);

  const handleDrop = useCallback(
    async (fileList: FileList) => {
      if (!fileList.length) {
        console.error("No files dropped");
        return;
      }
      if (fileList.length > 1) {
        console.warn("Multiple files dropped, only the first file will be loaded");
      }
      const file = fileList[0];
      try {
        const newYDoc = await fileToYDoc(file);
        yDoc.destroy();
        setYDoc(newYDoc);
      } catch (error) {
        console.error(error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load YDoc",
        });
      }
    },
    [setYDoc, yDoc],
  );

  return (
    <ThemeProvider>
      <div className="flex h-screen flex-col">
        <Header />
        <div className="flex h-full flex-col gap-4 overflow-hidden p-4">
          <InspectorToolbar
            connectState={connectState}
            connectTarget={connectTarget}
          />
          <PreviewPanel />
        </div>
      </div>
      <FullScreenDropZone text="Drop YDoc file to load" onDrop={handleDrop} />
      <Toaster />
    </ThemeProvider>
  );
}

// For debugging
(globalThis as any).Y = Y;
console.info("Tip: You can access Yjs via 'Y' in the console for debugging");
