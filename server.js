// ... existing code ...
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const rooms = new Map();

// Normalisasi kode room agar tetap mendukung namespace seperti ULARTANGGA:NUSA88
function normalizeRoomCode(rawCode) {
  const cleaned = String(rawCode || "NUSA88")
    .toUpperCase()
    .replace(/[^A-Z0-9:_-]/g, "")
    .slice(0, 32);
  return cleaned || "NUSA88";
}

function createLobbyState(roomCode) {
// ... existing code ...
}

function getOrCreateRoom(roomCode) {
  const code = normalizeRoomCode(roomCode);
  if (!rooms.has(code)) {
    rooms.set(code, {
      clients: new Set(),
      connectedSlots: new Set(),
      dashboardCount: 0,
      lastState: createLobbyState(code),
      voiceLock: null
    });
  }
  return { code, room: rooms.get(code) };
}

function recomputeConnectedSlots(room) {
// ... existing code ...
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  let pathname = reqUrl.pathname;

  if (pathname === "/") {
    pathname = "/dashboard.html";
  } else if (pathname === "/pad") {
    pathname = "/pad.html";
  } else if (pathname === "/dashboard") {
    pathname = "/dashboard.html";
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, "");
  const filePath = path.join(__dirname, safePath);

  fs.stat(filePath, (statErr, stats) => {
    if (!statErr && stats.isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": contentType });
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ status: "ok", message: "Gunakan /dashboard.html atau /pad.html" }));
    }
  });
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
// ... existing code ...
      if (payload.event === "GAME_ACTION" && payload.action) {
        broadcastToRoom(code, {
          event: "GAME_ACTION",
          roomCode: code,
          game: payload.game || "monopoli",
          action: payload.action,
          state: room.lastState
        }, null);
        return;
      }

      // Relay sinyal panggilan dari Pad ke room (Dashboard & Pad lain)
      if (payload.event === "PING_DASHBOARD") {
        broadcastToRoom(code, {
          event: "PING_DASHBOARD",
          roomCode: code,
          game: payload.game || "monopoli",
          slotIndex: typeof payload.slotIndex === "number" ? payload.slotIndex : ws.meta.slotIndex
        }, ws);
      }
    } catch (err) {
      console.error("Error memproses pesan WS:", err.message);
    }
  });

  ws.on("close", () => {
// ... existing code ...
