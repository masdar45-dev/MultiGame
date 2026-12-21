// ============================================================================
// Nusantara Arcade — UNO Core Engine (game/uno.js)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#f43f5e", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#10b981", badge: "HP 4" }
  ];

  const COLORS = ["Merah", "Kuning", "Hijau", "Biru"];
  const VALUES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "SKIP", "REV", "+2"];

  // Metadata visual UNO Party (meja putaran arah panah, badge UNO! saat 1 kartu)
  const ARENA_THEME = {
    title: "UNO PARTY",
    subtitle: "TV Arena • Arah Putaran & Kartu Aktif",
    showRotationArrows: true,
    unoBadgeThreshold: 1
  };

  function getSeatLayout(playerCount) {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 2));
    if (count === 2) return ["bottom", "top"];
    if (count === 3) return ["bottom", "left", "top"];
    return ["bottom", "left", "top", "right"];
  }

  function nowTime() {
    return new Date().toTimeString().slice(0, 5);
  }

  function addLog(state, text) {
    if (!state || !Array.isArray(state.logs)) return;
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 60) state.logs.pop();
  }

  function buildDeck() {
    const deck = [];
    for (const color of COLORS) {
      for (const value of VALUES) {
        deck.push({ id: `${color}-${value}-${Math.random().toString(36).slice(2, 6)}`, color, value });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function createGameState(playerCount = 4, names = [], roomCode = "NUSA88", started = false) {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 4));
    const deck = buildDeck();
    const hands = Array.from({ length: count }, () => deck.splice(0, 7));
    const topCard = deck.pop() || { id: "start", color: "Merah", value: "7" };

    const players = Array.from({ length: count }, (_, i) => {
      const pal = PLAYER_COLORS[i];
      return {
        id: i,
        name: (names && names[i]) || pal.name,
        badge: pal.badge,
        colorHex: pal.hex,
        hand: hands[i],
        selectedIdx: 0,
        calledUno: false,
        unoReady: hands[i].length <= 2
      };
    });

    return {
      gameId: "uno",
      roomCode,
      started: Boolean(started),
      turnNumber: 1,
      direction: 1,
      currentPlayerIndex: 0,
      turnSecondsLeft: 14,
      deck,
      discardPile: [topCard],
      activeColor: topCard.color,
      winnerId: null,
      lastMessage: started
        ? `UNO dimulai! Kartu aktif: ${topCard.color} ${topCard.value}.`
        : "Menunggu mulai UNO.",
      players,
      logs: [{ time: nowTime(), text: `Room UNO ${roomCode} siap.` }]
    };
  }

  function advanceTurn(state, steps = 1) {
    const len = state.players.length;
    let idx = state.currentPlayerIndex;
    for (let s = 0; s < steps; s++) {
      idx = (idx + state.direction + len) % len;
      if (state.direction === 1 && idx <= state.currentPlayerIndex) state.turnNumber += 1;
    }
    state.currentPlayerIndex = idx;
  }

  function handlePadAction(state, action) {
    if (!state || !action) return { changed: false };
    const slot = Number(action.slotIndex) || 0;
    const player = state.players[slot];
    if (!player) return { changed: false };

    if (action.type === "START_GAME") {
      const count = Math.max(2, Math.min(4, Number(action.playerCount) || state.players.length || 4));
      Object.assign(state, createGameState(count, PLAYER_COLORS.map((p) => p.name), state.roomCode, true));
      return { changed: true, toast: { message: `UNO dimulai (${count} pemain)!`, type: "success" } };
    }

    if (!state.started || state.winnerId !== null) return { changed: false };

    if (action.type === "NAVIGATE") {
      const len = Math.max(1, (player.hand || []).length);
      const dir = action.direction;
      if (dir === "RIGHT" || dir === "DOWN") player.selectedIdx = (player.selectedIdx + 1) % len;
      if (dir === "LEFT" || dir === "UP") player.selectedIdx = (player.selectedIdx - 1 + len) % len;
      return { changed: true, toast: null };
    }

    if (action.type === "CONFIRM" || action.type === "ROLL_DICE") {
      if (state.currentPlayerIndex !== slot) return { changed: false };
      const top = state.discardPile[state.discardPile.length - 1];
      const card = player.hand[player.selectedIdx];
      if (!card || !top) return { changed: false };

      if (card.color !== state.activeColor && card.value !== top.value) {
        return { changed: false, toast: { message: `Kartu ${card.color} ${card.value} tidak cocok.`, type: "warn" } };
      }

      player.hand.splice(player.selectedIdx, 1);
      state.discardPile.push(card);
      state.activeColor = card.color;

      let msg = `🃏 ${player.name} membuang ${card.color} ${card.value}.`;
      if (player.hand.length === 0) {
        state.winnerId = player.id;
        msg = `🏆 ${player.name} memenangkan UNO!`;
        state.lastMessage = msg;
        addLog(state, msg);
        return { changed: true, toast: { message: msg, type: "success" } };
      }

      if (card.value === "REV") {
        state.direction *= -1;
        msg += " Arah berbalik!";
        advanceTurn(state, 1);
      } else if (card.value === "SKIP") {
        msg += " Giliran berikutnya di-skip!";
        advanceTurn(state, 2);
      } else if (card.value === "+2") {
        advanceTurn(state, 1);
        const victim = state.players[state.currentPlayerIndex];
        for (let d = 0; d < 2; d++) {
          if (state.deck.length === 0) state.deck = buildDeck();
          victim.hand.push(state.deck.pop());
        }
        msg += ` ${victim.name} ambil +2 kartu!`;
      } else {
        advanceTurn(state, 1);
      }

      state.lastMessage = msg;
      addLog(state, msg);
      return { changed: true, toast: { message: msg, type: "info" } };
    }

    if (action.type === "SPECIAL") {
      if (player.hand.length <= 2) {
        player.calledUno = true;
        state.lastMessage = `🔥 ${player.name} meneriakkan UNO!`;
        addLog(state, state.lastMessage);
        return { changed: true, toast: { message: state.lastMessage, type: "success" } };
      }
      if (state.currentPlayerIndex !== slot) return { changed: false };
      if (state.deck.length === 0) state.deck = buildDeck();
      player.hand.push(state.deck.pop());
      state.lastMessage = `${player.name} menarik 1 kartu.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    if (action.type === "END_TURN") {
      if (state.currentPlayerIndex !== slot) return { changed: false };
      advanceTurn(state, 1);
      state.lastMessage = `Giliran ${state.players[state.currentPlayerIndex].name}.`;
      addLog(state, state.lastMessage);
      return { changed: true, toast: { message: state.lastMessage, type: "info" } };
    }

    return { changed: false };
  }

  global.UnoGame = {
    PLAYER_COLORS,
    ARENA_THEME,
    getSeatLayout,
    createGameState,
    handlePadAction
  };
})(window);
