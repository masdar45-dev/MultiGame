// ============================================================================
// Nusantara Arcade — Ludo Core Engine (game/ludo.js)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#f43f5e", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#10b981", badge: "HP 4" }
  ];

  const TRACK_LENGTH = 56; // 0 = kandang, 1..51 jalur utama, 52..56 home stretch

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
        tokens: [0, 0, 0, 0], // 4 bidak per pemain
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
      dice: 1,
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
    createGameState,
    handlePadAction
  };
})(window);
