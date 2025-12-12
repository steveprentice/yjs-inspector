import { useEffect, useState } from "react";
import * as Y from "yjs";
import { useFilterMap, useIsFilterEnabled, useYDoc } from "../state/index";
import { defaultYDoc } from "../state/ydoc";
import { EmptyState } from "./empty-state";
import { JsonViewerPanel } from "./json-viewer-panel";

function useYDocUpdates(yDoc: Y.Doc) {
  // eslint-disable-next-line @eslint-react/naming-convention/use-state
  const [, setCount] = useState(0);

  useEffect(() => {
    const callback = () => {
      // Force re-render
      setCount((count) => count + 1);
    };
    yDoc.on("update", callback);
    yDoc.on("subdocs", ({ added }) => {
      for (const subDoc of added) {
        subDoc.on("update", callback);
      }
    });
    return () => {
      yDoc.off("update", callback);
      yDoc.off("subdocs", callback);
      yDoc.subdocs.forEach((subDoc) => {
        subDoc.off("update", callback);
      });
    };
  }, [yDoc]);
}

export function PreviewPanel() {
  const [yDoc] = useYDoc();

  const filterMap = useFilterMap();
  const filterEnable = useIsFilterEnabled();
  const inspectDepth = filterEnable ? 1 : 3;
  const jsonViewerValue = filterEnable ? filterMap : yDoc;

  useYDocUpdates(yDoc);

  const isDefaultYDoc = yDoc === defaultYDoc;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-auto rounded-md">
        {isDefaultYDoc ? (
          <EmptyState />
        ) : (
          <JsonViewerPanel
            value={jsonViewerValue}
            yDoc={yDoc}
            inspectDepth={inspectDepth}
          />
        )}
      </div>
    </div>
  );
}
