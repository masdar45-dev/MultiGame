// ============================================================================
// MultiGame Railway WebSocket Relay, Auto-Discovery & Static Server
// ============================================================================

const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const VOICE_MAX_DURATION_MS = 5000;
const VOICE_LOCK_SAFETY_MS = 8500;

const GAME_DIR = path.join(__dirname, "game");
const PADS_DIR = path.join(__dirname, "pads");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const rooms = new Map();
const gameCores = new Map();

function sanitizeGameId(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "")
    .slice(0, 40);
}

function formatGameTitle(gameId) {
  return gameId
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function safeReadDir(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) return [];
    return fs.readdirSync(dirPath, { withFileTypes: true });
  } catch (err) {
    console.error(`Gagal membaca direktori ${dirPath}:`, err.message);
    return [];
  }
}

/**
 * Memuat core engine di sandbox dengan global timer & console yang lengkap
 * agar fungsi sinkron maupun async di dalam core tidak melempar ReferenceError.
 */
function loadGameCore(gameId) {
  const cleanId = sanitizeGameId(gameId);
  if (!cleanId) return null;
  if (gameCores.has(cleanId)) return gameCores.get(cleanId);

  const corePath = path.join(GAME_DIR, `${cleanId}.js`);
  if (!fs.existsSync(corePath)) return null;

  try {
    const sandbox = {
      window: null,
      globalThis: null,
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      Math,
      JSON,
      Number,
      String,
      Boolean,
      Array,
      Object,
      Date
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;

    const code = fs.readFileSync(corePath, "utf8");
    const fn = new Function(
      "window",
      "globalThis",
      "console",
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      code
    );
    fn(
      sandbox.window,
      sandbox.globalThis,
      sandbox.console,
      sandbox.setTimeout,
      sandbox.clearTimeout,
      sandbox.setInterval,
      sandbox.clearInterval
    );

    const core =
      sandbox.MonopolyGame ||
      sandbox.LudoGame ||
      sandbox.GapleGame ||
      sandbox.ActiveGame ||
      null;

    if (core && typeof core.createGameState === "function") {
      gameCores.set(cleanId, core);
      return core;
    }
  } catch (err) {
    console.error(`Gagal memuat core game "${cleanId}":`, err.message);
  }
  return null;
}

function discoverGames() {
  const gameEntries = safeReadDir(GAME_DIR);
  const padEntries = safeReadDir(PADS_DIR);

  const padMap = new Map();
  for (const entry of padEntries) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const id = sanitizeGameId(entry.name.slice(0, -5));
    if (id) {
      padMap.set(id, `/pads/${entry.name}`);
    }
  }

  const fallbackPadExists = fs.existsSync(path.join(__dirname, "pad.html"));
  const defaultPadUrl = fallbackPadExists ? "/pad.html" : null;

  const games = [];
  for (const entry of gameEntries) {
    if (!entry.isFile() || !entry.name.endsWith(".js")) continue;
    const id = sanitizeGameId(entry.name.slice(0, -3));
    if (!id) continue;

    const coreUrl = `/game/${entry.name}`;
    const hasDedicatedPad = padMap.has(id);
    const padUrl = hasDedicatedPad ? padMap.get(id) : defaultPadUrl;

    games.push({
      id,
      name: formatGameTitle(id),
      coreUrl,
      padUrl,
      hasDedicatedPad
    });
  }

  games.sort((a, b) => a.name.localeCompare(b.name, "id"));
  return games;
}

function resolveGameAssets(requestedGameId) {
  const games = discoverGames();
  const cleanId = sanitizeGameId(requestedGameId);

  let selected = games.find((g) => g.id === cleanId) || null;
  if (!selected && games.length > 0) {
    selected = games[0];
  }

  if (!selected) {
    return {
      gameId: cleanId || "default",
      name: formatGameTitle(cleanId || "default") || "Default",
      coreUrl: null,
      padUrl: fs.existsSync(path.join(__dirname, "pad.html")) ? "/pad.html" : null,
      hasDedicatedPad: false,
      availableGames: []
    };
  }

  return {
    ...selected,
    availableGames: games
  };
}

function createLobbyState(roomCode, gameId = "monopoli") {
  const core = loadGameCore(gameId);
  const colors = [
    { name: "HP 1 (Merah)", badge: "HP 1", colorHex: "#f43f5e" },
    { name: "HP 2 (Biru)", badge: "HP 2", colorHex: "#0ea5e9" },
    { name: "HP 3 (Emas)", badge: "HP 3", colorHex: "#f59e0b" },
    { name: "HP 4 (Hijau)", badge: "HP 4", colorHex: "#10b981" }
  ];

  if (core && typeof core.createGameState === "function") {
    try {
      const state = core.createGameState(
        4,
        colors.map((c) => c.name),
        roomCode,
        false,
        gameId
      );
      if (state && typeof state === "object") {
        state.roomCode = roomCode;
        state.gameId = gameId;
        state.started = false;
        return state;
      }
    } catch (err) {
      console.error(`Gagal membuat state awal untuk "${gameId}":`, err.message);
    }
  }

  const players = colors.map((c, idx) => ({
    id: idx,
    name: c.name,
    badge: c.badge,
    colorHex: c.colorHex,
    money: 1500000,
    position: 0,
    inJailTurns: 0,
    bankrupt: false,
    lapsCompleted: 0,
    boughtInLap: -1,
    builtInLap: -1
  }));

  return {
    roomCode,
    gameId,
    started: false,
    turnNumber: 1,
    currentPlayerIndex: 0,
    dice: [1, 1],
    isRolling: false,
    isMoving: false,
    hasRolledThisTurn: false,
    lastCardMessage: `Room ${roomCode} aktif (${gameId}). Hubungkan Pad HP lalu tekan MULAI GAME.`,
    ownership: {},
    players,
    logs: [
      {
        time: new Date().toTimeString().slice(0, 5),
        text: `Room ${roomCode} siap untuk game "${gameId}".`
      }
    ]
  };
}

function getOrCreateRoom(roomCode, requestedGameId = null) {
  const code =
    String(roomCode || "NUSA88")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10) || "NUSA88";

  const assets = resolveGameAssets(requestedGameId);

  if (!rooms.has(code)) {
    rooms.set(code, {
      clients: new Set(),
      connectedSlots: new Set(),
      dashboardCount: 0,
      gameId: assets.gameId,
      lastState: createLobbyState(code, assets.gameId),
      voiceLock: null
    });
  }

  const room = rooms.get(code);
  if (requestedGameId) {
    const nextAssets = resolveGameAssets(requestedGameId);
    if (nextAssets.gameId !== room.gameId) {
      room.gameId = nextAssets.gameId;
      room.lastState = createLobbyState(code, nextAssets.gameId);
    }
  }

  return { code, room };
}

function recomputeConnectedSlots(room) {
  const slots = new Set();
  let dashCount = 0;

  for (const client of room.clients) {
    if (client.readyState === 1 && client.meta) {
      if (client.meta.role === "dashboard") {
        dashCount += 1;
      }
      if (client.meta.role === "pad" && typeof client.meta.slotIndex === "number") {
        slots.add(client.meta.slotIndex);
      }
    }
  }

  room.connectedSlots = slots;
  room.dashboardCount = dashCount;
  return slots.size;
}

function broadcastToRoom(roomCode, dataObj, excludeSocket = null) {
  const entry = rooms.get(roomCode);
  if (!entry) return;

  const count = recomputeConnectedSlots(entry);
  const connectedSlots = Array.from(entry.connectedSlots).sort((a, b) => a - b);
  const dashCount = entry.dashboardCount || 0;
  const assets = resolveGameAssets(entry.gameId);

  for (const client of entry.clients) {
    if (client !== excludeSocket && client.readyState === 1) {
      try {
        client.send(
          JSON.stringify({
            ...dataObj,
            gameId: entry.gameId,
            assets,
            connectedPlayersCount: count,
            connectedSlots,
            dashboardCount: dashCount,
            dashboardConnected: dashCount > 0
          })
        );
      } catch (err) {
        console.error("Gagal mengirim pesan ke client:", err.message);
      }
    }
  }
}

function clearVoiceLock(roomCode, reason = "released") {
  const entry = rooms.get(roomCode);
  if (!entry || !entry.voiceLock) return;
  if (entry.voiceLock.timer) {
    clearTimeout(entry.voiceLock.timer);
  }
  const prev = entry.voiceLock;
  entry.voiceLock = null;
  broadcastToRoom(roomCode, {
    event: "VOICE_UNLOCKED",
    roomCode,
    speakerSlot: prev.slotIndex,
    speakerName: prev.speakerName,
    reason,
    voiceLock: null
  });
}

function releaseVoiceLockIfOwner(roomCode, ws, reason = "disconnect") {
  const entry = rooms.get(roomCode);
  if (!entry || !entry.voiceLock) return;
  if (entry.voiceLock.socket === ws) {
    clearVoiceLock(roomCode, reason);
  }
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    let pathname = reqUrl.pathname;

    if (pathname === "/api/games") {
      const games = discoverGames();
      return sendJson(res, 200, {
        status: "ok",
        defaultGameId: games[0] ? games[0].id : null,
        games
      });
    }

    if (pathname === "/api/game-assets") {
      const requestedGame = reqUrl.searchParams.get("game") || "";
      const assets = resolveGameAssets(requestedGame);
      return sendJson(res, 200, {
        status: "ok",
        ...assets
      });
    }

    if (pathname === "/") {
      pathname = "/dashboard.html";
    } else if (pathname === "/dashboard") {
      pathname = "/dashboard.html";
    } else if (pathname === "/pad" || pathname === "/pad.html") {
      const requestedGame = reqUrl.searchParams.get("game") || "";
      const assets = resolveGameAssets(requestedGame);
      pathname = assets.padUrl || "/pads/monopoli.html";
    }

    const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, "");
    const filePath = path.join(__dirname, safePath);

    const resolvedRoot = path.resolve(__dirname);
    const resolvedFile = path.resolve(filePath);
    if (!resolvedFile.startsWith(resolvedRoot)) {
      return sendJson(res, 403, { status: "error", message: "Akses ditolak." });
    }

    fs.stat(resolvedFile, (statErr, stats) => {
      if (!statErr && stats.isFile()) {
        const ext = path.extname(resolvedFile).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": contentType });
        fs.createReadStream(resolvedFile).pipe(res);
      } else {
        sendJson(res, 404, {
          status: "not_found",
          message: "File tidak ditemukan. Gunakan /dashboard.html atau /api/games."
        });
      }
    });
  } catch (err) {
    console.error("Error HTTP server:", err.message);
    sendJson(res, 500, { status: "error", message: "Internal server error." });
  }
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  ws.meta = {
    roomCode: "NUSA88",
    role: "unknown",
    slotIndex: null
  };

  ws.on("message", (rawMessage) => {
    try {
      const payload = JSON.parse(rawMessage.toString());
      if (!payload || !payload.event) return;

      if (payload.event === "JOIN_ROOM") {
        const oldRoomCode = ws.meta.roomCode;
        const oldRoom = rooms.get(oldRoomCode);
        if (oldRoom) {
          releaseVoiceLockIfOwner(oldRoomCode, ws, "switch_room");
          oldRoom.clients.delete(ws);
          recomputeConnectedSlots(oldRoom);
        }

        const { code, room } = getOrCreateRoom(payload.roomCode, payload.gameId || null);
        ws.meta.roomCode = code;
        ws.meta.role = payload.role || "client";

        if (ws.meta.role === "pad") {
          const reqSlot = typeof payload.slotIndex === "number" ? payload.slotIndex : 0;
          ws.meta.slotIndex = Math.max(0, Math.min(3, reqSlot));
        } else {
          ws.meta.slotIndex = typeof payload.slotIndex === "number" ? payload.slotIndex : null;
        }

        room.clients.add(ws);

        const count = recomputeConnectedSlots(room);
        const connectedSlots = Array.from(room.connectedSlots).sort((a, b) => a - b);
        const dashCount = room.dashboardCount || 0;
        const assets = resolveGameAssets(room.gameId);

        const lockInfo = room.voiceLock
          ? {
              locked: true,
              slotIndex: room.voiceLock.slotIndex,
              speakerName: room.voiceLock.speakerName,
              expiresAt: room.voiceLock.expiresAt
            }
          : null;

        if (ws.readyState === 1) {
          ws.send(
            JSON.stringify({
              event: "STATE_SYNC",
              roomCode: code,
              gameId: room.gameId,
              assets,
              state: room.lastState,
              voiceLock: lockInfo,
              connectedPlayersCount: count,
              connectedSlots,
              dashboardCount: dashCount,
              dashboardConnected: dashCount > 0
            })
          );
        }

        broadcastToRoom(
          code,
          {
            event: "JOIN_ROOM",
            roomCode: code,
            role: ws.meta.role,
            slotIndex: ws.meta.slotIndex,
            state: room.lastState,
            voiceLock: lockInfo
          },
          ws
        );
        return;
      }

      const { code, room } = getOrCreateRoom(payload.roomCode || ws.meta.roomCode);
      ws.meta.roomCode = code;
      room.clients.add(ws);
      recomputeConnectedSlots(room);

      if (payload.event === "SET_GAME") {
        const nextAssets = resolveGameAssets(payload.gameId);
        room.gameId = nextAssets.gameId;
        room.lastState = createLobbyState(code, nextAssets.gameId);
        clearVoiceLock(code, "game_changed");

        broadcastToRoom(code, {
          event: "GAME_CHANGED",
          roomCode: code,
          gameId: room.gameId,
          assets: nextAssets,
          state: room.lastState,
          toast: {
            message: `Game diganti ke ${nextAssets.name}. Pad HP menyesuaikan otomatis.`,
            type: "info"
          }
        });
        return;
      }

      if (payload.event === "VOICE_REQUEST") {
        const slotIndex =
          typeof payload.slotIndex === "number" ? payload.slotIndex : (ws.meta.slotIndex ?? 0);
        const speakerName = String(payload.speakerName || `HP ${slotIndex + 1}`).slice(0, 24);

        if (room.voiceLock && room.voiceLock.socket !== ws && room.voiceLock.socket.readyState === 1) {
          if (ws.readyState === 1) {
            ws.send(
              JSON.stringify({
                event: "VOICE_BUSY",
                roomCode: code,
                speakerSlot: room.voiceLock.slotIndex,
                speakerName: room.voiceLock.speakerName,
                toast: {
                  message: `Mic sedang dipakai ${room.voiceLock.speakerName}.`,
                  type: "warn"
                }
              })
            );
          }
          return;
        }

        if (room.voiceLock && room.voiceLock.timer) {
          clearTimeout(room.voiceLock.timer);
        }

        const expiresAt = Date.now() + VOICE_LOCK_SAFETY_MS;
        const timer = setTimeout(() => {
          clearVoiceLock(code, "timeout");
        }, VOICE_LOCK_SAFETY_MS);

        room.voiceLock = {
          socket: ws,
          slotIndex,
          speakerName,
          expiresAt,
          timer
        };

        broadcastToRoom(code, {
          event: "VOICE_LOCKED",
          roomCode: code,
          speakerSlot: slotIndex,
          speakerName,
          expiresAt,
          voiceLock: {
            locked: true,
            slotIndex,
            speakerName,
            expiresAt
          }
        });
        return;
      }

      if (payload.event === "VOICE_RELEASE") {
        releaseVoiceLockIfOwner(code, ws, "cancelled");
        return;
      }

      if (payload.event === "VOICE_CLIP") {
        const slotIndex =
          typeof payload.slotIndex === "number" ? payload.slotIndex : (ws.meta.slotIndex ?? 0);
        const speakerName = String(payload.speakerName || `HP ${slotIndex + 1}`).slice(0, 24);
        const durationMs = Math.max(
          200,
          Math.min(VOICE_MAX_DURATION_MS, Number(payload.durationMs) || 3000)
        );
        const audioData = typeof payload.audioData === "string" ? payload.audioData : "";
        const mimeType = typeof payload.mimeType === "string" ? payload.mimeType : "audio/webm";

        if (!audioData || audioData.length > 1600000) {
          releaseVoiceLockIfOwner(code, ws, "invalid_clip");
          return;
        }

        broadcastToRoom(
          code,
          {
            event: "VOICE_CLIP",
            roomCode: code,
            speakerSlot: slotIndex,
            speakerName,
            durationMs,
            mimeType,
            audioData
          },
          ws
        );

        releaseVoiceLockIfOwner(code, ws, "clip_sent");
        return;
      }

      if (payload.event === "STATE_SYNC" && payload.state) {
        room.lastState = payload.state;
        if (payload.state.gameId) {
          room.gameId = sanitizeGameId(payload.state.gameId) || room.gameId;
        }
        broadcastToRoom(
          code,
          {
            event: "STATE_SYNC",
            roomCode: code,
            state: room.lastState,
            toast: payload.toast || null
          },
          ws
        );
        return;
      }

      if (payload.event === "GAME_ACTION" && payload.action) {
        const action = payload.action;
        const core = loadGameCore(room.gameId);

        if (action.type === "START_GAME") {
          const count = Math.max(2, Math.min(4, Number(action.playerCount) || 4));
          const names = [
            "HP 1 (Merah)",
            "HP 2 (Biru)",
            "HP 3 (Emas)",
            "HP 4 (Hijau)"
          ].slice(0, count);

          if (core && typeof core.createGameState === "function") {
            room.lastState = core.createGameState(count, names, code, true);
          } else {
            room.lastState = createLobbyState(code, room.gameId);
            room.lastState.players = room.lastState.players.slice(0, count);
            room.lastState.started = true;
          }

          room.lastState.roomCode = code;
          room.lastState.gameId = room.gameId;

          broadcastToRoom(code, {
            event: "STATE_SYNC",
            roomCode: code,
            gameId: room.gameId,
            state: room.lastState,
            toast: {
              message: `Game ${room.gameId} dimulai (${count} pemain)!`,
              type: "success"
            }
          });
          return;
        }

        let result = { changed: false, toast: null };
        if (core && typeof core.applyActionServer === "function") {
          try {
            result = core.applyActionServer(room.lastState, action) || result;
          } catch (err) {
            console.error(`Error applyActionServer (${room.gameId}):`, err.message);
            result = {
              changed: false,
              toast: { message: `Error engine: ${err.message}`, type: "danger" }
            };
          }
        } else if (core && typeof core.handlePadGameAction === "function") {
          try {
            result = core.handlePadGameAction(room.lastState, action) || result;
          } catch (err) {
            console.error(`Error handlePadGameAction (${room.gameId}):`, err.message);
          }
        }

        room.lastState.gameId = room.gameId;

        if (result.changed) {
          broadcastToRoom(code, {
            event: "STATE_SYNC",
            roomCode: code,
            gameId: room.gameId,
            state: room.lastState,
            toast: result.toast || null
          });
        } else if (ws.readyState === 1) {
          ws.send(
            JSON.stringify({
              event: "ACTION_REJECTED",
              roomCode: code,
              gameId: room.gameId,
              state: room.lastState,
              toast: result.toast || {
                message: "Aksi ditolak: cek giliran atau status game.",
                type: "warn"
              }
            })
          );
        }
      }
    } catch (err) {
      console.error("Error memproses pesan WS:", err.message);
    }
  });

  ws.on("close", () => {
    const entry = rooms.get(ws.meta.roomCode);
    if (entry) {
      releaseVoiceLockIfOwner(ws.meta.roomCode, ws, "disconnect");
      entry.clients.delete(ws);
      recomputeConnectedSlots(entry);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  const games = discoverGames();
  console.log(`MultiGame Server berjalan di port ${PORT}`);
  console.log(
    `Game terdeteksi otomatis (${games.length}):`,
    games.map((g) => g.id).join(", ") || "belum ada"
  );
});
