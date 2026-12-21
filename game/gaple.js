// ============================================================================
// Domino Gaple Core Engine — game/gaple.js
// Kompatibel dengan MultiGame Hub (dashboard.html & pads/gaple.html)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { id: 0, name: "HP 1 (Merah)", hex: "#f43f5e", colorHex: "#f43f5e", badge: "HP 1" },
    { id: 1, name: "HP 2 (Biru)", hex: "#0ea5e9", colorHex: "#0ea5e9", badge: "HP 2" },
    { id: 2, name: "HP 3 (Emas)", hex: "#f59e0b", colorHex: "#f59e0b", badge: "HP 3" },
    { id: 3, name: "HP 4 (Hijau)", hex: "#10b981", colorHex: "#10b981", badge: "HP 4" }
  ];

  // Metadata petak/slot agar shell dashboard & pad tetap aman saat membaca TILES
  const TILES = [
    { id: 0, name: "MEJA GAPLE", type: "start", group: "DOMINO", color: "#10b981", price: 0, rent: 0, badgeIcon: "🁣", motif: "Balak" }
  ];

  function nowTime() {
    return new Date().toTimeString().slice(0, 5);
  }

  function formatRupiah(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function getTileRent() {
    return 0;
  }

  function getAssetBankBuybackValue() {
    return 0;
  }

  function formatBuildingLabel() {
    return "Gaple";
  }

  /**
   * Membuat 28 kartu domino standar (0|0 sampai 6|6)
   */
  function createDominoDeck() {
    const deck = [];
    let uid = 1;
    for (let a = 0; a <= 6; a++) {
      for (let b = a; b <= 6; b++) {
        deck.push({
          uid: `d-${uid++}`,
          a,
          b,
          pips: a + b,
          isDouble: a === b
        });
      }
    }
    return deck;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function sumHandPips(hand) {
    if (!Array.isArray(hand)) return 0;
    return hand.reduce((sum, tile) => sum + (Number(tile.a) || 0) + (Number(tile.b) || 0), 0);
  }

  function canPlayTile(tile, leftEnd, rightEnd) {
    if (!tile) return false;
    if (leftEnd === null || rightEnd === null || leftEnd === undefined || rightEnd === undefined) {
      return true;
    }
    return tile.a === leftEnd || tile.b === leftEnd || tile.a === rightEnd || tile.b === rightEnd;
  }

  function hasAnyPlayableTile(hand, leftEnd, rightEnd) {
    return (hand || []).some((t) => canPlayTile(t, leftEnd, rightEnd));
  }

  function createGameState(playerCount = 4, names = [], roomCode = "NUSA88", started = false, gameId = "gaple") {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 4));
    const deck = shuffleArray(createDominoDeck());
    const handSize = count === 2 ? 7 : Math.min(7, Math.floor(deck.length / count));

    const players = [];
    for (let i = 0; i < count; i++) {
      const palette = PLAYER_COLORS[i] || PLAYER_COLORS[0];
      const hand = deck.splice(0, handSize);
      players.push({
        id: i,
        name: (names && names[i]) || palette.name,
        badge: palette.badge,
        colorHex: palette.colorHex,
        money: 1500000,
        score: 0,
        position: 0,
        bankrupt: false,
        lapsCompleted: 0,
        hand
      });
    }

    // Cari pemilik balak tertinggi untuk giliran pertama
    let startIdx = 0;
    let bestDouble = -1;
    players.forEach((p, idx) => {
      (p.hand || []).forEach((t) => {
        if (t.isDouble && t.a > bestDouble) {
          bestDouble = t.a;
          startIdx = idx;
        }
      });
    });

    return {
      roomCode,
      gameId,
      started: Boolean(started),
      turnNumber: 1,
      roundNumber: 1,
      currentPlayerIndex: startIdx,
      dice: [0, 0],
      isRolling: false,
      isMoving: false,
      hasRolledThisTurn: false,
      boardChain: [],
      leftEnd: null,
      rightEnd: null,
      boneyard: deck,
      consecutivePasses: 0,
      winnerId: null,
      roundOver: false,
      ownership: {},
      players,
      lastCardMessage: started
        ? `Ronde 1 dimulai! Giliran ${players[startIdx].name} turun kartu.`
        : `Lobby Gaple siap (${count} pemain). Tekan MULAI GAME di Pad HP.`,
      logs: [
        {
          time: nowTime(),
          text: `Gaple siap (${count} pemain, masing-masing ${handSize} kartu).`
        }
      ]
    };
  }

  function pushLog(state, text) {
    state.logs = state.logs || [];
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 30) state.logs.length = 30;
  }

  function advanceTurn(state) {
    const total = state.players.length;
    let next = (state.currentPlayerIndex + 1) % total;
    let guard = 0;
    while (state.players[next] && state.players[next].bankrupt && guard < total) {
      next = (next + 1) % total;
      guard++;
    }
    state.currentPlayerIndex = next;
    state.turnNumber = (state.turnNumber || 1) + 1;
  }

  function finishRoundByWinner(state, winnerIdx, reasonText) {
    state.roundOver = true;
    const winner = state.players[winnerIdx];
    let totalOpponentPips = 0;
    state.players.forEach((p, idx) => {
      if (idx !== winnerIdx && !p.bankrupt) {
        totalOpponentPips += sumHandPips(p.hand);
      }
    });

    const bonus = Math.max(100000, totalOpponentPips * 10000);
    if (winner) {
      winner.score = (winner.score || 0) + Math.max(1, totalOpponentPips);
      winner.money = (winner.money || 0) + bonus;
      state.winnerId = winner.id;
    }

    state.lastCardMessage = `${reasonText} Bonus +${formatRupiah(bonus)} untuk ${winner ? winner.name : "Pemenang"}.`;
    pushLog(state, state.lastCardMessage);
  }

  function checkBlockedGame(state) {
    const activePlayers = state.players.filter((p) => !p.bankrupt);
    const anyCanPlay = activePlayers.some((p) => hasAnyPlayableTile(p.hand, state.leftEnd, state.rightEnd));
    if (anyCanPlay || (state.boneyard && state.boneyard.length > 0)) {
      return false;
    }

    // Buntu / Lock: pip terkecil menang
    let bestIdx = 0;
    let bestPips = Infinity;
    state.players.forEach((p, idx) => {
      if (p.bankrupt) return;
      const pips = sumHandPips(p.hand);
      if (pips < bestPips) {
        bestPips = pips;
        bestIdx = idx;
      }
    });

    finishRoundByWinner(state, bestIdx, `Permainan BUNTU! ${state.players[bestIdx].name} menang (sisa ${bestPips} pip).`);
    return true;
  }

  function handlePadGameAction(state, action) {
    if (!state || !action || !action.type) {
      return { changed: false };
    }

    const slotIndex = Number(action.slotIndex);
    const currentPlayer = state.players[state.currentPlayerIndex];

    if (action.type === "START_GAME") {
      const count = Math.max(2, Math.min(4, Number(action.playerCount) || state.players.length || 4));
      const names = state.players.slice(0, count).map((p) => p.name);
      const fresh = createGameState(count, names, state.roomCode || "NUSA88", true, "gaple");
      Object.assign(state, fresh);
      return {
        changed: true,
        toast: { message: `Domino Gaple dimulai (${count} pemain)!`, type: "success" }
      };
    }

    if (action.type === "NEW_ROUND") {
      const names = state.players.map((p) => p.name);
      const prevScores = state.players.map((p) => ({ money: p.money, score: p.score || 0 }));
      const nextRound = (state.roundNumber || 1) + 1;
      const fresh = createGameState(state.players.length, names, state.roomCode || "NUSA88", true, "gaple");
      fresh.roundNumber = nextRound;
      fresh.players.forEach((p, i) => {
        if (prevScores[i]) {
          p.money = prevScores[i].money;
          p.score = prevScores[i].score;
        }
      });
      Object.assign(state, fresh);
      return {
        changed: true,
        toast: { message: `Ronde #${nextRound} Gaple dimulai!`, type: "info" }
      };
    }

    if (!state.started) {
      return {
        changed: false,
        toast: { message: "Tekan MULAI GAME terlebih dahulu.", type: "warn" }
      };
    }

    if (state.roundOver) {
      return {
        changed: false,
        toast: { message: "Ronde sudah selesai. Tekan RONDE BARU di Pad.", type: "info" }
      };
    }

    if (!currentPlayer || currentPlayer.id !== slotIndex) {
      return {
        changed: false,
        toast: { message: `Sekarang giliran ${currentPlayer ? currentPlayer.name : "pemain lain"}.`, type: "warn" }
      };
    }

    if (action.type === "PLAY_TILE") {
      const uid = String(action.tileUid || "");
      const handIdx = (currentPlayer.hand || []).findIndex((t) => t.uid === uid);
      if (handIdx === -1) {
        return { changed: false, toast: { message: "Kartu tidak ditemukan di tangan.", type: "warn" } };
      }

      const tile = currentPlayer.hand[handIdx];
      let side = action.side === "left" || action.side === "right" ? action.side : null;

      if (state.boardChain.length === 0) {
        currentPlayer.hand.splice(handIdx, 1);
        state.boardChain.push({ ...tile, side: "center" });
        state.leftEnd = tile.a;
        state.rightEnd = tile.b;
        state.consecutivePasses = 0;
        state.lastCardMessage = `${currentPlayer.name} membuka meja dengan [${tile.a}|${tile.b}].`;
        pushLog(state, state.lastCardMessage);
      } else {
        const matchLeft = tile.a === state.leftEnd || tile.b === state.leftEnd;
        const matchRight = tile.a === state.rightEnd || tile.b === state.rightEnd;

        if (!matchLeft && !matchRight) {
          return { changed: false, toast: { message: "Kartu tidak cocok dengan ujung meja.", type: "warn" } };
        }

        if (!side) {
          side = matchRight ? "right" : "left";
        }

        currentPlayer.hand.splice(handIdx, 1);

        if (side === "left" && matchLeft) {
          const oriented = tile.b === state.leftEnd ? { ...tile } : { ...tile, a: tile.b, b: tile.a };
          state.leftEnd = oriented.a;
          state.boardChain.unshift(oriented);
        } else if (side === "right" && matchRight) {
          const oriented = tile.a === state.rightEnd ? { ...tile } : { ...tile, a: tile.b, b: tile.a };
          state.rightEnd = oriented.b;
          state.boardChain.push(oriented);
        } else if (matchLeft) {
          const oriented = tile.b === state.leftEnd ? { ...tile } : { ...tile, a: tile.b, b: tile.a };
          state.leftEnd = oriented.a;
          state.boardChain.unshift(oriented);
        } else {
          const oriented = tile.a === state.rightEnd ? { ...tile } : { ...tile, a: tile.b, b: tile.a };
          state.rightEnd = oriented.b;
          state.boardChain.push(oriented);
        }

        state.consecutivePasses = 0;
        state.lastCardMessage = `${currentPlayer.name} turun [${tile.a}|${tile.b}] • Ujung ${state.leftEnd} — ${state.rightEnd}.`;
        pushLog(state, state.lastCardMessage);
      }

      if (currentPlayer.hand.length === 0) {
        finishRoundByWinner(state, state.currentPlayerIndex, `GAPLE! ${currentPlayer.name} habis kartu!`);
        return { changed: true, toast: { message: `${currentPlayer.name} menang Gaple!`, type: "success" } };
      }

      advanceTurn(state);
      checkBlockedGame(state);
      return { changed: true };
    }

    if (action.type === "DRAW_TILE") {
      if (hasAnyPlayableTile(currentPlayer.hand, state.leftEnd, state.rightEnd)) {
        return { changed: false, toast: { message: "Masih ada kartu yang bisa dimainkan.", type: "warn" } };
      }
      if (!state.boneyard || state.boneyard.length === 0) {
        return { changed: false, toast: { message: "Kartu cadangan habis. Tekan LEWAT.", type: "info" } };
      }
      const drawn = state.boneyard.pop();
      currentPlayer.hand.push(drawn);
      state.lastCardMessage = `${currentPlayer.name} mengambil 1 kartu cadangan (sisa ${state.boneyard.length}).`;
      pushLog(state, state.lastCardMessage);
      return { changed: true, toast: { message: `Ambil [${drawn.a}|${drawn.b}]`, type: "info" } };
    }

    if (action.type === "PASS_TURN" || action.type === "END_TURN") {
      state.consecutivePasses = (state.consecutivePasses || 0) + 1;
      state.lastCardMessage = `${currentPlayer.name} melewati giliran.`;
      pushLog(state, state.lastCardMessage);
      advanceTurn(state);
      checkBlockedGame(state);
      return { changed: true };
    }

    return { changed: false };
  }

  function renderTileVisual(tile, compact = false) {
    const sizeCls = compact ? "px-1.5 py-1 text-[10px] rounded-md" : "px-2.5 py-1.5 text-sm rounded-lg";
    return `
      <div class="inline-flex items-center gap-1 bg-amber-50 text-slate-950 border-2 border-slate-900 font-black shadow ${sizeCls}">
        <span>${tile.a}</span>
        <span class="opacity-40">|</span>
        <span>${tile.b}</span>
      </div>
    `;
  }

  /**
   * Merender papan Gaple ke grid (kompatibel dengan dashboard.html & pads/gaple.html)
   */
  function renderBoardToGrid(gridEl, state) {
    if (!gridEl) return;
    const chain = (state && Array.isArray(state.boardChain)) ? state.boardChain : [];
    const players = (state && Array.isArray(state.players)) ? state.players : [];
    const leftEnd = state && state.leftEnd !== null && state.leftEnd !== undefined ? state.leftEnd : "-";
    const rightEnd = state && state.rightEnd !== null && state.rightEnd !== undefined ? state.rightEnd : "-";
    const boneyardCount = (state && Array.isArray(state.boneyard)) ? state.boneyard.length : 0;

    const chainHtml = chain.length === 0
      ? `<div class="text-xs font-bold text-emerald-900/70 py-6">Meja masih kosong. Pemain pembuka turun kartu pertama.</div>`
      : chain.map((t) => renderTileVisual(t, false)).join("");

    const handsSummary = players.map((p, idx) => {
      const isTurn = state && state.started && idx === state.currentPlayerIndex && !state.roundOver;
      return `
        <div class="px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between ${isTurn ? "bg-amber-100 border-amber-500 text-slate-950 font-black" : "bg-white/90 border-slate-300 text-slate-800 font-semibold"}">
          <span class="flex items-center gap-1.5 truncate">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.colorHex}"></span>
            <span class="truncate">${p.name}</span>
          </span>
          <span class="ml-2 shrink-0">${(p.hand || []).length} kartu • ${p.score || 0} pts</span>
        </div>
      `;
    }).join("");

    gridEl.style.display = "block";
    gridEl.style.height = "auto";
    gridEl.style.aspectRatio = "auto";
    gridEl.style.padding = "1rem";

    gridEl.innerHTML = `
      <div class="w-full h-full flex flex-col justify-between gap-3 text-slate-900">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-white/85 border border-amber-900/20 rounded-xl px-3 py-2">
          <div class="text-xs font-black uppercase tracking-wider text-amber-950">🁣 Rantai Domino Gaple</div>
          <div class="flex items-center gap-2 text-[11px] font-extrabold">
            <span class="px-2 py-0.5 rounded bg-slate-900 text-amber-300">Kiri: ${leftEnd}</span>
            <span class="px-2 py-0.5 rounded bg-slate-900 text-emerald-300">Kanan: ${rightEnd}</span>
            <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">Cadangan: ${boneyardCount}</span>
          </div>
        </div>

        <div class="flex-1 min-h-[150px] bg-emerald-950/90 border-2 border-amber-700/60 rounded-2xl p-4 flex flex-wrap items-center justify-center gap-2 overflow-y-auto">
          ${chainHtml}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${handsSummary}
        </div>

        <div class="board-center hidden"></div>
      </div>
    `;
  }

  const GapleGame = {
    id: "gaple",
    name: "Domino Gaple",
    PLAYER_COLORS,
    TILES,
    formatRupiah,
    getTileRent,
    getAssetBankBuybackValue,
    formatBuildingLabel,
    createGameState,
    handlePadGameAction,
    renderBoardToGrid,
    canPlayTile,
    hasAnyPlayableTile
  };

  global.GapleGame = GapleGame;
  global.ActiveGame = GapleGame;
})(typeof window !== "undefined" ? window : globalThis);
