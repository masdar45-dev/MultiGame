// ============================================================================
// Nusantara Arcade — Ular Tangga Core Engine (game/ular-tangga.js)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#f43f5e", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#10b981", badge: "HP 4" }
  ];

  const LADDERS = {
  // Metadata visual TV Arena (100 petak, tangga kayu, ular berpola & dadu)
  const ARENA_THEME = {
    title: "ULAR TANGGA",
    subtitle: "TV Arena • 100 Petak, Tangga Kayu & Ular Berpola",
    finishTile: 100,
    trophyIcon: "🏆",
    diceFaces: ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"]
  };

  const SNAKES = {
    27: 5,
    40: 3,
    43: 18,
    54: 31,
    66: 45,
    89: 53,
    99: 41
  };

  // Palet warna petak pastel bergantian seperti papan Ular Tangga klasik + ikon finish #100
  const BOARD_PALETTE = ["#fde68a", "#bae6fd", "#fecdd3", "#bbf7d0", "#ddd6fe"];

  const ARENA_THEME = {
    title: "ULAR TANGGA",
    subtitle: "TV Arena • 100 Petak, Tangga Kayu & Ular Berpola",
    finishTile: 100,
    trophyIcon: "🏆"
  };

  // Mengubah nomor petak 1..100 menjadi koordinat pusat (x, y) dalam skala 0..1000 (boustrophedon)
  function getCellCenter(num) {
    const n = Math.max(1, Math.min(100, Number(num) || 1));
    const idx = n - 1;
    const rowFromBottom = Math.floor(idx / 10);
    const colInRow = idx % 10;
    const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
    const row = 9 - rowFromBottom;
    return {
      x: (col + 0.5) * 100,
      y: (row + 0.5) * 100
    };
  }

  function getJumpOverlays() {
    const ladders = Object.entries(LADDERS).map(([fromStr, to]) => {
      const from = Number(fromStr);
      return { type: "ladder", from, to, a: getCellCenter(from), b: getCellCenter(to) };
    });
    const snakes = Object.entries(SNAKES).map(([fromStr, to]) => {
      const from = Number(fromStr);
      return { type: "snake", from, to, a: getCellCenter(from), b: getCellCenter(to) };
    });
    return { ladders, snakes };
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
        position: 1,
        boostCharges: 1,
        finished: false
      };
    });

    return {
      gameId: "ular-tangga",
      roomCode,
      started: Boolean(started),
      turnNumber: 1,
      currentPlayerIndex: 0,
      selectedTile: 1,
      dice: 1,
      diceFace: ARENA_THEME.diceFaces[0],
      lastRoll: null,
      isRolling: false,
      hasRolledThisTurn: false,
      winnerId: null,
      lastMessage: started
        ? `Ular Tangga dimulai! Giliran ${players[0].name}.`
        : "Menunggu mulai Ular Tangga.",
      players,
      logs: [{ time: nowTime(), text: `Room Ular Tangga ${roomCode} siap.` }]
    };
  }

  function applyJumpRules(state, player) {
    let pos = player.position;
    if (LADDERS[pos]) {
      const target = LADDERS[pos];
      player.position = target;
      const msg = `🪜 ${player.name} naik tangga dari ${pos} ke ${target}!`;
      state.lastMessage = msg;
      addLog(state, msg);
      return;
    }
    if (SNAKES[pos]) {
      const target = SNAKES[pos];
      player.position = target;
      const msg = `🐍 ${player.name} digigit ular dari ${pos} turun ke ${target}!`;
      state.lastMessage = msg;
      addLog(state, msg);
    }
  }

  function handlePadAction(state, action) {
    if (!state || !action) return { changed: false };
    const slot = Number(action.slotIndex) || 0;
    const player = state.players[slot];
    if (!player) return { changed: false };

    if (action.type === "START_GAME") {
      const count = Math.max(2, Math.min(4, Number(action.playerCount) || state.players.length || 4));
      const fresh = createGameState(count, PLAYER_COLORS.map((p) => p.name), state.roomCode, true);
      Object.assign(state, fresh);
      return { changed: true, toast: { message: `Ular Tangga dimulai (${count} pemain)!`, type: "success" } };
    }

    if (!state.started || state.winnerId !== null) return { changed: false };

    if (action.type === "NAVIGATE") {
      const dir = action.direction;
      const delta = dir === "RIGHT" ? 1 : dir === "LEFT" ? -1 : dir === "UP" ? 10 : dir === "DOWN" ? -10 : 0;
      state.selectedTile = Math.max(1, Math.min(100, (state.selectedTile || 1) + delta));
      return { changed: true, toast: null };
    }

    if (action.type === "ROLL_DICE") {
      if (state.currentPlayerIndex !== slot || state.hasRolledThisTurn) return { changed: false };
      const roll = Math.floor(Math.random() * 6) + 1;
      state.dice = roll;
      state.diceFace = ARENA_THEME.diceFaces[roll - 1] || "🎲";
      state.lastRoll = { playerId: player.id, value: roll, at: Date.now() };
      state.hasRolledThisTurn = true;

      const nextPos = player.position + roll;
      if (nextPos <= 100) {
        player.position = nextPos;
        addLog(state, `${player.name} melempar dadu ${roll} → petak ${nextPos}.`);
        state.lastMessage = `${player.name} melangkah ${roll} ke petak ${nextPos}.`;
        applyJumpRules(state, player);
        if (player.position === 100) {
          player.finished = true;
          state.winnerId = player.id;
          state.lastMessage = `🏆 ${player.name} menjuarai Ular Tangga!`;
          addLog(state, state.lastMessage);
        }
      } else {
        state.lastMessage = `${player.name} dapat ${roll}, butuh angka pas ke 100.`;
        addLog(state, state.lastMessage);
      }
      state.selectedTile = player.position;
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    if (action.type === "SPECIAL") {
      if (state.currentPlayerIndex !== slot || (player.boostCharges || 0) <= 0 || player.position >= 98) {
        return { changed: false };
      }
      player.boostCharges -= 1;
      player.position = Math.min(100, player.position + 2);
      applyJumpRules(state, player);
      state.lastMessage = `⚡ ${player.name} pakai Boost +2 petak!`;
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

  global.UlarTanggaGame = {
    PLAYER_COLORS,
    LADDERS,
    SNAKES,
    BOARD_PALETTE,
    ARENA_THEME,
    getCellCenter,
    getJumpOverlays,
    createGameState,
    handlePadAction
  };
})(window);
