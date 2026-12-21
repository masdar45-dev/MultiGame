// ============================================================================
// Ludo Core Engine — game/ludo.js
// Kompatibel dengan MultiGame Hub (dashboard.html & pads/ludo.html)
// ============================================================================

(function (global) {
  "use strict";

  const PLAYER_COLORS = [
    { id: 0, name: "HP 1 (Merah)", hex: "#f43f5e", colorHex: "#f43f5e", badge: "HP 1", startOffset: 0, homeCol: "#e11d48" },
    { id: 1, name: "HP 2 (Biru)", hex: "#0ea5e9", colorHex: "#0ea5e9", badge: "HP 2", startOffset: 13, homeCol: "#0284c7" },
    { id: 2, name: "HP 3 (Emas)", hex: "#f59e0b", colorHex: "#f59e0b", badge: "HP 3", startOffset: 26, homeCol: "#d97706" },
    { id: 3, name: "HP 4 (Hijau)", hex: "#10b981", colorHex: "#10b981", badge: "HP 4", startOffset: 39, homeCol: "#059669" }
  ];

  const TRACK_LENGTH = 52;
  const HOME_STRETCH_LENGTH = 5;
  const FINISH_PROGRESS = 56; // 0..51 track, 52..55 home stretch, 56 finish
  const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

  // Koordinat 52 petak jalur utama Ludo pada grid 15x15 (baris/kolom 0..14)
  const MAIN_TRACK_COORDS = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0]
  ];

  // Jalur rumah (home stretch) per pemain
  const HOME_STRETCH_COORDS = {
    0: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    1: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    2: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    3: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
  };

  // Posisi yard / kandang 4 bidak per pemain
  const YARD_COORDS = {
    0: [[1, 1], [1, 4], [4, 1], [4, 4]],
    1: [[1, 10], [1, 13], [4, 10], [4, 13]],
    2: [[10, 10], [10, 13], [13, 10], [13, 13]],
    3: [[10, 1], [10, 4], [13, 1], [13, 4]]
  };

  const TILES = [{ id: 0, name: "PAPAN LUDO", type: "start", group: "LUDO", color: "#10b981", price: 0, rent: 0 }];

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
    return "Ludo";
  }

  function pushLog(state, text) {
    state.logs = state.logs || [];
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 30) state.logs.length = 30;
  }

  function getTrackIndex(playerId, progress) {
    if (progress < 0 || progress >= TRACK_LENGTH - 1) return null;
    const palette = PLAYER_COLORS[playerId] || PLAYER_COLORS[0];
    return (palette.startOffset + progress) % TRACK_LENGTH;
  }

  function getTokenCoord(playerId, token) {
    if (!token || token.progress < 0) {
      return YARD_COORDS[playerId]?.[token?.id || 0] || [0, 0];
    }
    if (token.progress >= FINISH_PROGRESS) {
      return [7, 7];
    }
    if (token.progress >= TRACK_LENGTH - 1) {
      const stretchIdx = Math.min(HOME_STRETCH_LENGTH - 1, token.progress - (TRACK_LENGTH - 1));
      return HOME_STRETCH_COORDS[playerId]?.[stretchIdx] || [7, 7];
    }
    const trackIdx = getTrackIndex(playerId, token.progress);
    return MAIN_TRACK_COORDS[trackIdx] || [7, 7];
  }

  function canMoveToken(token, diceValue) {
    if (!token || !diceValue || diceValue < 1) return false;
    if (token.progress >= FINISH_PROGRESS) return false;
    if (token.progress < 0) return diceValue === 6;
    return token.progress + diceValue <= FINISH_PROGRESS;
  }

  function getMovableTokenIds(player, diceValue) {
    if (!player || !Array.isArray(player.tokens)) return [];
    return player.tokens.filter((t) => canMoveToken(t, diceValue)).map((t) => t.id);
  }

  function createGameState(playerCount = 4, names = [], roomCode = "NUSA88", started = false, gameId = "ludo") {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 4));
    const players = [];

    for (let i = 0; i < count; i++) {
      const palette = PLAYER_COLORS[i] || PLAYER_COLORS[0];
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
        tokens: [
          { id: 0, progress: -1 },
          { id: 1, progress: -1 },
          { id: 2, progress: -1 },
          { id: 3, progress: -1 }
        ]
      });
    }

    return {
      roomCode,
      gameId,
      started: Boolean(started),
      turnNumber: 1,
      roundNumber: 1,
      currentPlayerIndex: 0,
      dice: [1, 1],
      diceValue: 0,
      hasRolledThisTurn: false,
      mustSelectToken: false,
      consecutiveSixes: 0,
      winnerId: null,
      roundOver: false,
      ownership: {},
      players,
      lastCardMessage: started
        ? `Ronde 1 dimulai! Giliran ${players[0].name} lempar dadu.`
        : `Lobby Ludo siap (${count} pemain). Tekan MULAI GAME di Pad HP.`,
      logs: [
        {
          time: nowTime(),
          text: `Ludo siap (${count} pemain, masing-masing 4 bidak).`
        }
      ]
    };
  }

  function advanceTurn(state, bonusTurn = false) {
    if (bonusTurn && !state.roundOver) {
      state.hasRolledThisTurn = false;
      state.mustSelectToken = false;
      state.diceValue = 0;
      state.turnNumber = (state.turnNumber || 1) + 1;
      return;
    }

    const total = state.players.length;
    let next = (state.currentPlayerIndex + 1) % total;
    let guard = 0;
    while (state.players[next] && state.players[next].bankrupt && guard < total) {
      next = (next + 1) % total;
      guard++;
    }
    state.currentPlayerIndex = next;
    state.hasRolledThisTurn = false;
    state.mustSelectToken = false;
    state.diceValue = 0;
    state.consecutiveSixes = 0;
    state.turnNumber = (state.turnNumber || 1) + 1;
  }

  function checkWinner(state, playerIdx) {
    const player = state.players[playerIdx];
    if (!player) return false;
    const allFinished = (player.tokens || []).every((t) => t.progress >= FINISH_PROGRESS);
    if (!allFinished) return false;

    state.roundOver = true;
    state.winnerId = player.id;
    player.score = (player.score || 0) + 1;
    player.money = (player.money || 0) + 500000;
    state.lastCardMessage = `🏆 ${player.name} memenangkan Ronde #${state.roundNumber || 1}! Bonus +${formatRupiah(500000)}.`;
    pushLog(state, state.lastCardMessage);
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
      const fresh = createGameState(count, names, state.roomCode || "NUSA88", true, "ludo");
      Object.assign(state, fresh);
      return {
        changed: true,
        toast: { message: `Ludo dimulai (${count} pemain)!`, type: "success" }
      };
    }

    if (action.type === "NEW_ROUND") {
      const names = state.players.map((p) => p.name);
      const prevMeta = state.players.map((p) => ({ money: p.money, score: p.score || 0 }));
      const nextRound = (state.roundNumber || 1) + 1;
      const fresh = createGameState(state.players.length, names, state.roomCode || "NUSA88", true, "ludo");
      fresh.roundNumber = nextRound;
      fresh.players.forEach((p, i) => {
        if (prevMeta[i]) {
          p.money = prevMeta[i].money;
          p.score = prevMeta[i].score;
        }
      });
      Object.assign(state, fresh);
      return {
        changed: true,
        toast: { message: `Ronde #${nextRound} Ludo dimulai!`, type: "info" }
      };
    }

    if (!state.started) {
      return { changed: false, toast: { message: "Tekan MULAI GAME terlebih dahulu.", type: "warn" } };
    }

    if (state.roundOver) {
      return { changed: false, toast: { message: "Ronde sudah selesai. Tekan RONDE BARU.", type: "info" } };
    }

    if (!currentPlayer || currentPlayer.id !== slotIndex) {
      return { changed: false, toast: { message: `Sekarang giliran ${currentPlayer ? currentPlayer.name : "lain"}.`, type: "warn" } };
    }

    if (action.type === "ROLL_DICE") {
      if (state.hasRolledThisTurn || state.mustSelectToken) {
        return { changed: false, toast: { message: "Pilih bidak untuk melangkah atau akhiri giliran.", type: "warn" } };
      }

      const roll = Math.floor(Math.random() * 6) + 1;
      state.dice = [roll, 1];
      state.diceValue = roll;
      state.hasRolledThisTurn = true;

      if (roll === 6) {
        state.consecutiveSixes = (state.consecutiveSixes || 0) + 1;
      } else {
        state.consecutiveSixes = 0;
      }

      if (state.consecutiveSixes >= 3) {
        state.lastCardMessage = `${currentPlayer.name} dapat 6 tiga kali berturut-turut! Giliran hangus.`;
        pushLog(state, state.lastCardMessage);
        advanceTurn(state, false);
        return { changed: true, toast: { message: "3x angka 6! Giliran hangus.", type: "warn" } };
      }

      const movable = getMovableTokenIds(currentPlayer, roll);
      if (movable.length === 0) {
        state.lastCardMessage = `${currentPlayer.name} melempar dadu ${roll} — tidak ada bidak yang bisa jalan.`;
        pushLog(state, state.lastCardMessage);
        advanceTurn(state, false);
        return { changed: true, toast: { message: `Dadu ${roll} (tidak ada jalan)`, type: "info" } };
      }

      // Jika hanya 1 bidak yang bisa jalan, gerakkan otomatis agar gameplay cepat di HP
      if (movable.length === 1) {
        return executeTokenMove(state, currentPlayer, movable[0], roll);
      }

      state.mustSelectToken = true;
      state.isRolling = true;
      state.lastCardMessage = `${currentPlayer.name} sedang mengocok dadu...`;
      pushLog(state, `${currentPlayer.name} melempar dadu ${roll}. Pilih bidak di Pad HP.`);
      return { changed: true, toast: { message: `Mengocok dadu...`, type: "info" } };
    }

    if (action.type === "MOVE_TOKEN") {
      if (!state.hasRolledThisTurn || !state.diceValue) {
        return { changed: false, toast: { message: "Lempar dadu terlebih dahulu.", type: "warn" } };
      }
      const tokenId = Number(action.tokenId);
      if (!canMoveToken(currentPlayer.tokens?.[tokenId], state.diceValue)) {
        return { changed: false, toast: { message: "Bidak ini tidak bisa melangkah dengan dadu tersebut.", type: "warn" } };
      }
      return executeTokenMove(state, currentPlayer, tokenId, state.diceValue);
    }

    if (action.type === "END_TURN" || action.type === "PASS_TURN") {
      state.lastCardMessage = `${currentPlayer.name} mengakhiri giliran.`;
      pushLog(state, state.lastCardMessage);
      advanceTurn(state, false);
      return { changed: true };
    }

    return { changed: false };
  }

  function executeTokenMove(state, player, tokenId, roll) {
    const token = player.tokens[tokenId];
    const wasInYard = token.progress < 0;
    token.progress = wasInYard ? 0 : token.progress + roll;

    let capturedText = "";
    const myTrackIdx = getTrackIndex(player.id, token.progress);

    if (myTrackIdx !== null && !SAFE_TRACK_INDICES.has(myTrackIdx)) {
      state.players.forEach((other) => {
        if (other.id === player.id) return;
        (other.tokens || []).forEach((otherTok) => {
          const otherTrackIdx = getTrackIndex(other.id, otherTok.progress);
          if (otherTrackIdx === myTrackIdx) {
            otherTok.progress = -1;
            capturedText = ` • Menangkap bidak ${other.name}!`;
          }
        });
      });
    }

    const reachedFinish = token.progress >= FINISH_PROGRESS;
    const bonusTurn = roll === 6 || Boolean(capturedText) || reachedFinish;

    state.lastCardMessage = reachedFinish
      ? `${player.name} membawa Bidak #${tokenId + 1} FINISH!${capturedText}`
      : wasInYard
      ? `${player.name} mengeluarkan Bidak #${tokenId + 1} (dadu 6).${capturedText}`
      : `${player.name} menggerakkan Bidak #${tokenId + 1} (+${roll}).${capturedText}`;

    pushLog(state, state.lastCardMessage);

    if (checkWinner(state, state.currentPlayerIndex)) {
      return { changed: true, toast: { message: `${player.name} menang Ludo!`, type: "success" } };
    }

    advanceTurn(state, bonusTurn);
    return {
      changed: true,
      toast: {
        message: bonusTurn ? `${player.name} dapat giliran ekstra!` : state.lastCardMessage,
        type: bonusTurn ? "success" : "info"
      }
    };
  }

  /**
   * Merender papan Ludo 15x15 ke grid (kompatibel dengan dashboard.html & pads/ludo.html)
   */
  function renderBoardToGrid(gridEl, state) {
    if (!gridEl) return;
    const players = (state && Array.isArray(state.players)) ? state.players : [];

    // Peta koordinat -> daftar bidak
    const coordMap = new Map();
    players.forEach((p) => {
      (p.tokens || []).forEach((tok) => {
        const [r, c] = getTokenCoord(p.id, tok);
        const key = `${r},${c}`;
        if (!coordMap.has(key)) coordMap.set(key, []);
        coordMap.get(key).push({ player: p, token: tok });
      });
    });

    const cellsHtml = [];
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        let bg = "#ffffff";
        let border = "border-slate-300";
        let label = "";

        // 4 Yard sudut
        if (r < 6 && c < 6) {
          bg = "#ffe4e6";
          border = "border-rose-300";
        } else if (r < 6 && c > 8) {
          bg = "#e0f2fe";
          border = "border-sky-300";
        } else if (r > 8 && c > 8) {
          bg = "#fef3c7";
          border = "border-amber-300";
        } else if (r > 8 && c < 6) {
          bg = "#d1fae5";
          border = "border-emerald-300";
        } else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
          bg = "#0f172a";
          border = "border-amber-500";
          if (r === 7 && c === 7) label = `<span class="text-[8px] font-black text-amber-300">HOME</span>`;
        } else {
          // Home stretch warna
          if (r === 7 && c >= 1 && c <= 5) bg = "#fda4af";
          if (c === 7 && r >= 1 && r <= 5) bg = "#7dd3fc";
          if (r === 7 && c >= 9 && c <= 13) bg = "#fcd34d";
          if (c === 7 && r >= 9 && r <= 13) bg = "#6ee7b7";

          // Start tiles
          if (r === 6 && c === 1) { bg = "#f43f5e"; label = `<span class="text-[7px] font-black text-white">★</span>`; }
          if (r === 1 && c === 8) { bg = "#0ea5e9"; label = `<span class="text-[7px] font-black text-white">★</span>`; }
          if (r === 8 && c === 13) { bg = "#f59e0b"; label = `<span class="text-[7px] font-black text-white">★</span>`; }
          if (r === 13 && c === 6) { bg = "#10b981"; label = `<span class="text-[7px] font-black text-white">★</span>`; }
        }

        const occupants = coordMap.get(`${r},${c}`) || [];
        const tokensHtml = occupants.slice(0, 4).map(({ player, token }) => {
          const isTurn = state && state.started && player.id === state.currentPlayerIndex && !state.roundOver;
          return `
            <span
              class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[7px] font-black text-white border border-slate-950 shadow ${isTurn ? "ring-2 ring-white" : ""}"
              style="background:${player.colorHex}"
              title="${player.name} Bidak #${token.id + 1}"
            >${token.id + 1}</span>
          `;
        }).join("");

        cellsHtml.push(`
          <div class="border ${border} flex flex-wrap items-center justify-center gap-0.5 p-[1px] overflow-hidden" style="background:${bg}">
            ${tokensHtml || label}
          </div>
        `);
      }
    }

    gridEl.style.display = "grid";
    gridEl.style.gridTemplateColumns = "repeat(15, minmax(0, 1fr))";
    gridEl.style.gridTemplateRows = "repeat(15, minmax(0, 1fr))";
    gridEl.style.padding = "0.35rem";
    gridEl.style.gap = "0";
    gridEl.style.aspectRatio = "1 / 1";
    gridEl.style.height = "auto";

    const dicePips = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
    const isRolling = Boolean(state && state.isRolling);
    const diceVal = Number((state && (state.diceValue || (state.dice && state.dice[0]))) || 0);
    const rollPip = dicePips[Math.floor(Math.random() * 6) + 1];
    const diceIcon = isRolling ? rollPip : (dicePips[diceVal] || "🎲");
    const streak = Number((state && state.consecutiveSixes) || 0);
    const curPlayer = players[state ? state.currentPlayerIndex : 0];
    const diceStatusText = state && state.started
      ? (isRolling
          ? `${curPlayer ? curPlayer.name : "Pemain"}: Mengocok...`
          : state.hasRolledThisTurn && diceVal > 0
          ? `${curPlayer ? curPlayer.name : "Pemain"}: Dadu ${diceVal}`
          : `Giliran ${curPlayer ? curPlayer.name : "-"}`)
      : "Standby";

    const diceOverlayHtml = `
      <div class="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-950/90 border-2 border-amber-400 text-white shadow-xl ${isRolling ? "animate-bounce" : ""}">
        <span class="text-xl leading-none ${isRolling ? "animate-spin" : ""}">${diceIcon}</span>
        <div class="leading-tight text-left">
          <div class="text-[10px] font-black text-amber-300 uppercase">${isRolling ? "MENGOCOK..." : diceVal > 0 ? `DADU ${diceVal}` : "DADU"}</div>
          <div class="text-[9px] font-semibold text-slate-200 whitespace-nowrap">${diceStatusText}${streak > 0 ? ` • 6x${streak}` : ""}</div>
        </div>
      </div>
    `;

    gridEl.style.position = "relative";
    gridEl.innerHTML = `${diceOverlayHtml}${cellsHtml.join("")}<div class="board-center hidden"></div>`;
  }

  const LudoGame = {
    id: "ludo",
    name: "Ludo Nusantara",
    PLAYER_COLORS,
    TILES,
    FINISH_PROGRESS,
    formatRupiah,
    getTileRent,
    getAssetBankBuybackValue,
    formatBuildingLabel,
    createGameState,
    handlePadGameAction,
    renderBoardToGrid,
    canMoveToken,
    getMovableTokenIds
  };

  global.LudoGame = LudoGame;
  global.ActiveGame = LudoGame;
})(typeof window !== "undefined" ? window : globalThis);
