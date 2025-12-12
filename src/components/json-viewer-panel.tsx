import { applyValue, JsonViewer, Path } from "@textea/json-viewer";
import { useState } from "react";
import * as Y from "yjs";
import { yDataType } from "../data-types";
import { useConfig } from "../state/index";
import { getYTypeFromPath, isYArray, isYDoc, isYMap } from "../y-shape";
import { AddDataDialog } from "./add-data-dialog";
import { DeleteDialog } from "./delete-dialog";
import { useTheme } from "./theme-provider";

interface JsonViewerPanelProps {
  value: unknown;
  yDoc: Y.Doc;
  inspectDepth: number;
}

export function JsonViewerPanel({
  value,
  yDoc,
  inspectDepth,
}: JsonViewerPanelProps) {
  const { resolvedTheme } = useTheme();
  const [config] = useConfig();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [path, setPath] = useState<Path>([]);
  const [target, setTarget] = useState<unknown>(null);

  const findNearestJsonContainer = (path: Path) => {
    for (let pivot = path.length; pivot >= 1; pivot--) {
      const parent = getYTypeFromPath(yDoc, path.slice(0, pivot - 1));
      const key = path[pivot - 1];
      const innerPath = path.slice(pivot);

      if (isYMap(parent)) {
        if (typeof key !== "string") continue;
        const storedValue = parent.get(key);
        if (isYDoc(storedValue) || isYMap(storedValue) || isYArray(storedValue)) {
          continue;
        }
        return { kind: "map" as const, parent, key, storedValue, innerPath };
      }

      if (isYArray(parent)) {
        if (typeof key !== "number") continue;
        const storedValue = parent.get(key);
        if (isYDoc(storedValue) || isYMap(storedValue) || isYArray(storedValue)) {
          continue;
        }
        return { kind: "array" as const, parent, key, storedValue, innerPath };
      }
    }
    return null;
  };

  return (
    <>
      <JsonViewer
        className="p-2"
        value={value}
        editable={(path, currentValue) => {
          if (!config.editable || !config.parseYDoc) return false;
          if (value !== yDoc) return false;
          if (!path.length) return false;

          const isPrimitive =
            currentValue === null ||
            currentValue === undefined ||
            typeof currentValue === "string" ||
            typeof currentValue === "number" ||
            typeof currentValue === "boolean";
          if (!isPrimitive) return false;

          return findNearestJsonContainer(path) !== null;
        }}
        onChange={(path, _oldValue, newValue) => {
          if (!config.editable || !config.parseYDoc) return;
          if (value !== yDoc) return;
          if (!path.length) return;

          const container = findNearestJsonContainer(path);
          if (!container) return;

          try {
            const updated =
              container.innerPath.length === 0
                ? newValue
                : applyValue(container.storedValue, container.innerPath, newValue);

            if (container.kind === "map") {
              container.parent.set(container.key, updated);
              return;
            }

            container.parent.delete(container.key, 1);
            container.parent.insert(container.key, [updated]);
            return;
          } catch (error) {
            console.error("Failed to apply edit", path, error);
          }
        }}
        enableAdd={(_, value) => {
          return (
            config.editable &&
            config.parseYDoc &&
            // TODO support YArray/YText
            (isYDoc(value) || isYMap(value))
          );
        }}
        onAdd={(path) => {
          const target = getYTypeFromPath(yDoc, path);
          if (!target) {
            console.error("Invalid target", path, target);
            return;
          }
          setTarget(target);
          setPath(path);
          setAddDialogOpen(true);
        }}
        enableDelete={(path) => {
          if (!config.editable || !config.parseYDoc) {
            return false;
          }
          const parent = getYTypeFromPath(yDoc, path.slice(0, -1));
          return isYMap(parent) || isYArray(parent);
        }}
        onDelete={(path, value) => {
          setTarget(value);
          setPath(path);
          setDeleteDialogOpen(true);
        }}
        displaySize={config.showSize}
        theme={resolvedTheme}
        defaultInspectDepth={inspectDepth}
        valueTypes={[yDataType]}
      />
      <AddDataDialog
        target={target}
        path={path}
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
      />
      <DeleteDialog
        value={target}
        path={path}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </>
  );
}
