type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function toWebsocketProtocol(protocol: string) {
  if (protocol === "http:") return "ws:";
  if (protocol === "https:") return "wss:";
  return protocol;
}

function setUrlProtocol(url: URL, protocol: string) {
  // URL#protocol always includes the trailing ':'
  url.protocol = protocol.endsWith(":") ? protocol : `${protocol}:`;
}

export function parseYWebsocketConnectTarget(
  raw: string,
): Result<{ serverUrl: string; room: string; params: Record<string, string> }> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return {
      ok: false,
      error:
        "Expected a valid URL. Example: wss://demos.yjs.dev/ws/my-room or wss://demos.yjs.dev/ws?room=my-room",
    };
  }

  const normalizedProtocol = toWebsocketProtocol(url.protocol);
  if (!["ws:", "wss:"].includes(normalizedProtocol)) {
    return {
      ok: false,
      error:
        "Only ws/wss (or http/https, which will be upgraded) are supported.",
    };
  }
  setUrlProtocol(url, normalizedProtocol);

  const params: Record<string, string> = {};
  for (const [key, value] of url.searchParams.entries()) {
    params[key] = value;
  }

  const roomFromQuery = url.searchParams.get("room")?.trim();
  if (roomFromQuery) {
    delete params.room;
    url.hash = "";
    url.search = "";
    return {
      ok: true,
      value: {
        serverUrl: url.toString(),
        room: roomFromQuery,
        params,
      },
    };
  }

  const roomFromHash = url.hash.replace(/^#/, "").trim();
  if (roomFromHash) {
    url.hash = "";
    url.search = "";
    return {
      ok: true,
      value: {
        serverUrl: url.toString(),
        room: roomFromHash,
        params,
      },
    };
  }

  const segments = url.pathname.split("/").filter(Boolean);
  if (!segments.length) {
    return {
      ok: false,
      error:
        "Missing room. Use a URL like wss://host/ws/my-room, or add ?room=my-room, or use #my-room.",
    };
  }

  const room = decodeURIComponent(segments.at(-1) ?? "").trim();
  if (!room) {
    return {
      ok: false,
      error:
        "Missing room. Use a URL like wss://host/ws/my-room, or add ?room=my-room, or use #my-room.",
    };
  }

  const baseSegments = segments.slice(0, -1);
  url.pathname = baseSegments.length ? `/${baseSegments.join("/")}` : "/";
  url.hash = "";
  url.search = "";

  return {
    ok: true,
    value: {
      serverUrl: url.toString(),
      room,
      params,
    },
  };
}
