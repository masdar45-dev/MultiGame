// ============================================================================
// Nusantara Arcade — Domino Core Engine (game/domino.js)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#f43f5e", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#10b981", badge: "HP 4" }
  ];

  // Metadata visual Domino Gaple (meja gelap berbingkai kayu + rantai berkelok)
  const ARENA_THEME = {
    title: "DOMINO GAPLE",
    subtitle: "TV Arena • Rantai Balak & Timer Giliran",
    tableStyle: "billiard-wood",
    defaultTurnSeconds: 14
  };

  function nowTime() {
    return new Date().toTimeString().slice(0, 5);
  }

  function addLog(state, text) {
    if (!state || !Array.isArray(state.logs)) return;
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 60) state.logs.pop();
  }

  function buildDoubleSixDeck() {
    const tiles = [];
    for (let a = 0; a <= 6; a++) {
      for (let b = a; b <= 6; b++) {
        tiles.push({ id: `${a}-${b}`, left: a, right: b });
      }
    }
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    return tiles;
  }

  function createGameState(playerCount = 4, names = [], roomCode = "NUSA88", started = false) {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 4));
    const deck = buildDoubleSixDeck();
    const hands = Array.from({ length: count }, () => deck.splice(0, 7));

    const players = Array.from({ length: count }, (_, i) => {
      const pal = PLAYER_COLORS[i];
      return {
        id: i,
        name: (names && names[i]) || pal.name,
        badge: pal.badge,
        colorHex: pal.hex,
        hand: hands[i],
        selectedCardIdx: 0,
        score: 0
      };
    });

    const starterTile = deck.pop() || { id: "6-6", left: 6, right: 6, isStarter: true };
    starterTile.isStarter = true;

    return {
      gameId: "domino",
      roomCode,
      started: Boolean(started),
      turnNumber: 1,
      currentPlayerIndex: 0,
      turnSecondsLeft: ARENA_THEME.defaultTurnSeconds,
      boardLeftEnd: starterTile.left,
      boardRightEnd: starterTile.right,
      starterTile,
      centerIndex: 0,
      chain: [starterTile],
      boneyard: deck,
      winnerId: null,
      lastMessage: started
        ? `Domino dimulai! Kartu awal [${starterTile.left}|${starterTile.right}] di tengah.`
        : "Menunggu mulai Domino.",
      players,
      logs: [{ time: nowTime(), text: `Room Domino ${roomCode} siap.` }]
    };
  }

  function tryPlayTile(state, player, tileIdx, side = "right") {
    const hand = player.hand || [];
    const tile = hand[tileIdx];
    if (!tile) return false;

    const matchLeft = tile.left === state.boardLeftEnd || tile.right === state.boardLeftEnd;
    const matchRight = tile.left === state.boardRightEnd || tile.right === state.boardRightEnd;
    if (!matchLeft && !matchRight) return false;

    hand.splice(tileIdx, 1);

    if (side === "left" && matchLeft) {
      const placed = tile.right === state.boardLeftEnd ? tile : { id: tile.id, left: tile.right, right: tile.left };
      state.boardLeftEnd = placed.left;
      state.chain.unshift(placed);
      state.centerIndex = (state.centerIndex || 0) + 1;
    } else if (matchRight) {
      const placed = tile.left === state.boardRightEnd ? tile : { id: tile.id, left: tile.right, right: tile.left };
      state.boardRightEnd = placed.right;
      state.chain.push(placed);
    } else {
      const placed = tile.right === state.boardLeftEnd ? tile : { id: tile.id, left: tile.right, right: tile.left };
      state.boardLeftEnd = placed.left;
      state.chain.unshift(placed);
      state.centerIndex = (state.centerIndex || 0) + 1;
    }

    const msg = `🁣 ${player.name} memasang [${tile.left}|${tile.right}].`;
    state.lastMessage = msg;
    addLog(state, msg);

    if (hand.length === 0) {
      state.winnerId = player.id;
      player.score += 50;
      state.lastMessage = `🏆 ${player.name} menang Domino!`;
      addLog(state, state.lastMessage);
    }
    return true;
  }

  function handlePadAction(state, action) {
    if (!state || !action) return { changed: false };
    const slot = Number(action.slotIndex) || 0;
    const player = state.players[slot];
    if (!player) return { changed: false };

    if (action.type === "START_GAME") {
      const count = Math.max(2, Math.min(4, Number(action.playerCount) || state.players.length || 4));
      Object.assign(state, createGameState(count, PLAYER_COLORS.map((p) => p.name), state.roomCode, true));
      return { changed: true, toast: { message: `Domino dimulai (${count} pemain)!`, type: "success" } };
    }

    if (!state.started || state.winnerId !== null) return { changed: false };

    if (action.type === "NAVIGATE") {
      const len = Math.max(1, (player.hand || []).length);
      const dir = action.direction;
      if (dir === "RIGHT" || dir === "DOWN") player.selectedCardIdx = (player.selectedCardIdx + 1) % len;
      if (dir === "LEFT" || dir === "UP") player.selectedCardIdx = (player.selectedCardIdx - 1 + len) % len;
      return { changed: true, toast: null };
    }

    if (action.type === "CONFIRM" || action.type === "ROLL_DICE") {
      if (state.currentPlayerIndex !== slot) return { changed: false };
      const ok = tryPlayTile(state, player, player.selectedCardIdx || 0, action.side || "right");
      if (!ok) {
        return { changed: false, toast: { message: "Kartu terpilih tidak cocok dengan ujung papan.", type: "warn" } };
      }
      return { changed: true, toast: { message: state.lastMessage, type: "success" } };
    }

    if (action.type === "SPECIAL") {
      if (state.currentPlayerIndex !== slot || state.boneyard.length === 0) return { changed: false };
      const drawn = state.boneyard.pop();
      player.hand.push(drawn);
      state.lastMessage = `${player.name} mengambil 1 batu dari cadangan.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    if (action.type === "END_TURN") {
      if (state.currentPlayerIndex !== slot) return { changed: false };
      const nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
      if (nextIdx <= state.currentPlayerIndex) state.turnNumber += 1;
      state.currentPlayerIndex = nextIdx;
      state.lastMessage = `Giliran ${state.players[nextIdx].name}.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    return { changed: false };
  }

  global.DominoGame = {
    PLAYER_COLORS,
    ARENA_THEME,
    createGameState,
    handlePadAction
  };
})(window);
