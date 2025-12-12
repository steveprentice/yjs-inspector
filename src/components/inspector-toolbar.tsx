import { Redo, Settings2, Undo } from "lucide-react";
import { useMemo } from "react";
import { useConfig, useUndoManager } from "../state";
import { ExportButton } from "./export-button";
import { FilterButton } from "./filter-button";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";

export function InspectorToolbar({
  connectState,
  connectTarget,
}: {
  connectState: "connecting" | "connected" | "disconnected";
  connectTarget: { serverUrl: string; room: string; sourceUrl: string } | null;
}) {
  const [config, setConfig] = useConfig();
  const { undoManager, canRedo, canUndo, undoStackSize, redoStackSize } =
    useUndoManager();

  const connectionSummary = useMemo(() => {
    if (!connectTarget) return null;
    let host = "";
    try {
      host = new URL(connectTarget.serverUrl).host;
    } catch {
      host = connectTarget.serverUrl;
    }
    return `${host} · ${connectTarget.room}`;
  }, [connectTarget]);

  return (
    <div className="bg-background/60 flex flex-wrap items-center gap-3 rounded-md border p-3">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Badge variant="secondary" className="shrink-0">
          {connectState}
        </Badge>
        {connectionSummary ? (
          <span className="text-muted-foreground truncate text-sm">
            {connectionSummary}
          </span>
        ) : (
          <span className="text-muted-foreground truncate text-sm">
            Provide `?url=` to auto-connect
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterButton />
        <ExportButton />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="icon" aria-label="Settings">
              <Settings2 className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>View</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={config.parseYDoc}
              onCheckedChange={(checked) =>
                setConfig({
                  ...config,
                  parseYDoc: checked,
                  editable: checked ? config.editable : false,
                })
              }
            >
              Parse YDoc
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={config.showDelta}
              disabled={!config.parseYDoc}
              onCheckedChange={(checked) =>
                setConfig({
                  ...config,
                  showDelta: checked,
                })
              }
            >
              Show delta for YText
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={config.showSize}
              onCheckedChange={(checked) =>
                setConfig({
                  ...config,
                  showSize: checked,
                })
              }
            >
              Show item size
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-1 flex items-center space-x-2">
          <Switch
            id="edit-switch"
            disabled={!config.parseYDoc}
            checked={config.editable}
            onCheckedChange={(checked) =>
              setConfig({
                ...config,
                editable: checked,
              })
            }
          />
          <Label htmlFor="edit-switch">Edit</Label>
        </div>

        {config.editable && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={!canUndo}
              onClick={() => {
                if (!undoManager.canUndo()) return;
                undoManager.undo();
              }}
            >
              <Undo className="mr-2 h-4 w-4" />
              Undo({undoStackSize})
            </Button>
            <Button
              variant="outline"
              disabled={!canRedo}
              onClick={() => {
                if (!undoManager.canRedo()) return;
                undoManager.redo();
              }}
            >
              <Redo className="mr-2 h-4 w-4" />
              Redo({redoStackSize})
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
