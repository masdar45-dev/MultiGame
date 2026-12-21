// ============================================================================
// Nusantara Arcade — Ludo Core Engine (game/ludo.js)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#ef4444", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#22c55e", badge: "HP 4" }
  ];

  const TRACK_LENGTH = 56;

  // Koordinat kandang (home base) 15x15 untuk 4 bidak per pemain
  const HOME_BASES = {
    0: [[2, 2], [2, 4], [4, 2], [4, 4]],       // Merah (kiri atas)
    1: [[2, 11], [2, 13], [4, 11], [4, 13]],    // Biru (kanan atas)
    2: [[11, 11], [11, 13], [13, 11], [13, 13]], // Kuning (kanan bawah)
    3: [[11, 2], [11, 4], [13, 2], [13, 4]]     // Hijau (kiri bawah)
  };

  // Jalur utama 52 petak searah jarum jam pada grid 15x15 (1-based row/col)
  const MAIN_TRACK = [
    [7, 2], [7, 3], [7, 4], [7, 5], [7, 6],
    [6, 7], [5, 7], [4, 7], [3, 7], [2, 7], [1, 7],
    [1, 8], [1, 9],
    [2, 9], [3, 9], [4, 9], [5, 9], [6, 9],
    [7, 10], [7, 11], [7, 12], [7, 13], [7, 14], [7, 15],
    [8, 15], [9, 15],
    [9, 14], [9, 13], [9, 12], [9, 11], [9, 10],
    [10, 9], [11, 9], [12, 9], [13, 9], [14, 9], [15, 9],
    [15, 8], [15, 7],
    [14, 7], [13, 7], [12, 7], [11, 7], [10, 7],
    [9, 6], [9, 5], [9, 4], [9, 3], [9, 2], [9, 1],
    [8, 1], [7, 1]
  ];

  const START_OFFSETS = [0, 13, 26, 39];

  const HOME_STRETCHES = {
    0: [[8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [8, 7]],
    1: [[2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8]],
    2: [[8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9]],
    3: [[14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8]]
  };

  // Metadata visual TV Arena (4 kandang melingkar, dadu tengah, dan label P1-P4)
  const ARENA_THEME = {
    title: "LUDO ARENA",
    subtitle: "TV Arena • Dadu Tengah & Bidak Aktif",
    centerDice: true,
    ringBases: true,
    playerLabels: ["P1", "P2", "P3", "P4"]
  };

  function getTokenCoord(playerId, tokenIdx, pos) {
    const pid = Number(playerId) || 0;
    const tid = Math.max(0, Math.min(3, Number(tokenIdx) || 0));
    if (!pos || pos <= 0) {
      const base = (HOME_BASES[pid] || HOME_BASES[0])[tid];
      return { row: base[0], col: base[1] };
    }
    if (pos >= TRACK_LENGTH) {
      return { row: 8, col: 8 };
    }
    if (pos > 51) {
      const stretch = HOME_STRETCHES[pid] || HOME_STRETCHES[0];
      const idx = Math.min(stretch.length - 1, pos - 52);
      return { row: stretch[idx][0], col: stretch[idx][1] };
    }
    const offset = START_OFFSETS[pid] || 0;
    const coord = MAIN_TRACK[(offset + (pos - 1)) % MAIN_TRACK.length];
    return { row: coord[0], col: coord[1] };
  }

  function nowTime() {
    return new Date().toTimeString().slice(0, 5);
  }

  function addLog(state, text) {
    if (!state || !Array.isArray(state.logs)) return;
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 60) state.logs.pop();
  }

  function createGameState(playerCount = 4, names = [], roomCode = "NUSA88", started = false) {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 4));
    const players = Array.from({ length: count }, (_, i) => {
      const pal = PLAYER_COLORS[i];
      return {
        id: i,
        name: (names && names[i]) || pal.name,
        badge: pal.badge,
        colorHex: pal.hex,
        tokens: [0, 0, 0, 0],
        selectedToken: 0,
        finishedTokens: 0
      };
    });

    return {
      gameId: "ludo",
      roomCode,
      started: Boolean(started),
      turnNumber: 1,
      currentPlayerIndex: 0,
      dice: 6,
      turnSecondsLeft: 14,
      hasRolledThisTurn: false,
      winnerId: null,
      lastMessage: started
        ? `Ludo dimulai! Giliran ${players[0].name}.`
        : "Menunggu mulai Ludo.",
      players,
      logs: [{ time: nowTime(), text: `Room Ludo ${roomCode} siap.` }]
    };
  }

  function handlePadAction(state, action) {
    if (!state || !action) return { changed: false };
    const slot = Number(action.slotIndex) || 0;
    const player = state.players[slot];
    if (!player) return { changed: false };

    if (action.type === "START_GAME") {
      const count = Math.max(2, Math.min(4, Number(action.playerCount) || state.players.length || 4));
      Object.assign(state, createGameState(count, PLAYER_COLORS.map((p) => p.name), state.roomCode, true));
      return { changed: true, toast: { message: `Ludo dimulai (${count} pemain)!`, type: "success" } };
    }

    if (!state.started || state.winnerId !== null) return { changed: false };

    if (action.type === "NAVIGATE") {
      const dir = action.direction;
      if (dir === "RIGHT" || dir === "DOWN") player.selectedToken = (player.selectedToken + 1) % 4;
      if (dir === "LEFT" || dir === "UP") player.selectedToken = (player.selectedToken + 3) % 4;
      return { changed: true, toast: null };
    }

    if (action.type === "ROLL_DICE") {
      if (state.currentPlayerIndex !== slot || state.hasRolledThisTurn) return { changed: false };
      const roll = Math.floor(Math.random() * 6) + 1;
      state.dice = roll;
      state.hasRolledThisTurn = true;
      state.lastMessage = `🎯 ${player.name} melempar dadu ${roll}.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    if (action.type === "CONFIRM" || action.type === "SPECIAL") {
      if (state.currentPlayerIndex !== slot || !state.hasRolledThisTurn) return { changed: false };
      const tIdx = player.selectedToken || 0;
      const curPos = player.tokens[tIdx];

      if (curPos === 0) {
        if (state.dice !== 6) {
          return { changed: false, toast: { message: "Butuh dadu 6 untuk keluar kandang.", type: "warn" } };
        }
        player.tokens[tIdx] = 1;
        state.lastMessage = `🚀 Bidak #${tIdx + 1} milik ${player.name} keluar kandang!`;
      } else {
        const nextPos = Math.min(TRACK_LENGTH, curPos + state.dice);
        player.tokens[tIdx] = nextPos;
        state.lastMessage = `🎯 Bidak #${tIdx + 1} milik ${player.name} maju ke ${nextPos}/${TRACK_LENGTH}.`;
      }

      player.finishedTokens = player.tokens.filter((t) => t >= TRACK_LENGTH).length;
      if (player.finishedTokens === 4) {
        state.winnerId = player.id;
        state.lastMessage = `🏆 ${player.name} memenangkan Ludo!`;
      }
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "success" } };
    }

    if (action.type === "END_TURN") {
      if (state.currentPlayerIndex !== slot) return { changed: false };
      const nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
      if (nextIdx <= state.currentPlayerIndex) state.turnNumber += 1;
      state.currentPlayerIndex = nextIdx;
      state.hasRolledThisTurn = false;
      state.lastMessage = `Giliran ${state.players[nextIdx].name}.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    return { changed: false };
  }

  global.LudoGame = {
    PLAYER_COLORS,
    TRACK_LENGTH,
    HOME_BASES,
    MAIN_TRACK,
    START_OFFSETS,
    HOME_STRETCHES,
    ARENA_THEME,
    getTokenCoord,
    createGameState,
    handlePadAction
  };
})(window);
