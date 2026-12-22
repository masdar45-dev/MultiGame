// ============================================================================
// Monopoli Nusantara — Core Game Engine (game/monopoli.js)
// ============================================================================

(function (global) {
  "use strict";

  const TILES = [
    { id: 0, name: "START", badgeIcon: "🚩", motif: "Parang", type: "start", group: "START", color: "#10b981", price: 0, rent: 0, desc: "Titik awal perjalanan. Melewati Start mendapat bonus Rp 200.000." },
    { id: 1, name: "Yogyakarta", badgeIcon: "🏛️", motif: "Kawung", type: "property", group: "Jawa", color: "#a855f7", price: 140000, rent: 45000 },
    { id: 2, name: "Bandung", badgeIcon: "🌋", motif: "Mega Mendung", type: "property", group: "Jawa", color: "#a855f7", price: 160000, rent: 55000 },
    { id: 3, name: "Dana Umum", badgeIcon: "📣", motif: "Gotong Royong", type: "chance", group: "EVENT", color: "#38bdf8", price: 0, rent: 0, desc: "Ambil kartu Dana Umum absurd khas Indonesia!" },
    { id: 4, name: "Surabaya", badgeIcon: "🦈", motif: "Suroboyo", type: "property", group: "Jawa", color: "#a855f7", price: 180000, rent: 65000 },
    { id: 5, name: "Stasiun Gambir", badgeIcon: "🚆", motif: "Rel Kota", type: "station", group: "TRANSPORT", color: "#334155", price: 220000, rent: 85000 },
    { id: 6, name: "Medan", badgeIcon: "🕌", motif: "Ulos", type: "property", group: "Sumatera", color: "#ec4899", price: 200000, rent: 75000 },
    { id: 7, name: "Palembang", badgeIcon: "🌉", motif: "Songket", type: "property", group: "Sumatera", color: "#ec4899", price: 200000, rent: 75000 },
    { id: 8, name: "PENJARA / KUNJUNGAN", badgeIcon: "⛓️", motif: "Jeruji", type: "jail", group: "JAIL", color: "#64748b", price: 0, rent: 0, desc: "Petak kunjungan santai atau masa tahanan 1 giliran." },
    { id: 9, name: "Padang", badgeIcon: "🍜", motif: "Minang", type: "property", group: "Sumatera", color: "#ec4899", price: 220000, rent: 85000 },
    { id: 10, name: "Batam", badgeIcon: "⚓", motif: "Melayu", type: "property", group: "Sumatera", color: "#ec4899", price: 240000, rent: 95000 },
    { id: 11, name: "Pajak Kota", badgeIcon: "🧾", motif: "Kas Negara", type: "tax", group: "TAX", color: "#ef4444", price: 0, rent: 100000, desc: "Bayar pajak daerah sebesar Rp 100.000 ke kas." },
    { id: 12, name: "Makassar", badgeIcon: "⛵", motif: "Phinisi", type: "property", group: "Sulawesi", color: "#f97316", price: 260000, rent: 105000 },
    { id: 13, name: "Pelabuhan Bitung", badgeIcon: "🚢", motif: "Samudra", type: "station", group: "TRANSPORT", color: "#334155", price: 240000, rent: 95000 },
    { id: 14, name: "Manado", badgeIcon: "🪸", motif: "Bunaken", type: "property", group: "Sulawesi", color: "#f97316", price: 280000, rent: 115000 },
    { id: 15, name: "PARKIR BEBAS", badgeIcon: "☕", motif: "Warkop", type: "freeparking", group: "FREE", color: "#14b8a6", price: 0, rent: 0, desc: "Zona istirahat aman. Tidak ada tagihan di petak ini." },
    { id: 16, name: "Balikpapan", badgeIcon: "🛢️", motif: "Dayak", type: "property", group: "Kalimantan", color: "#eab308", price: 300000, rent: 125000 },
    { id: 17, name: "Kesempatan", badgeIcon: "🎲", motif: "Plot Twist", type: "chance", group: "EVENT", color: "#38bdf8", price: 0, rent: 0, desc: "Kartu Kesempatan absurd: plot twist warga lokal!" },
    { id: 18, name: "Pontianak", badgeIcon: "🧭", motif: "Khatulistiwa", type: "property", group: "Kalimantan", color: "#eab308", price: 300000, rent: 125000 },
    { id: 19, name: "Banjarmasin", badgeIcon: "🛶", motif: "Sasirangan", type: "property", group: "Kalimantan", color: "#eab308", price: 320000, rent: 135000 },
    { id: 20, name: "Bandara Ngurah Rai", badgeIcon: "✈️", motif: "Gapura", type: "station", group: "TRANSPORT", color: "#334155", price: 280000, rent: 110000 },
    { id: 21, name: "Ubud", badgeIcon: "🌾", motif: "Subak", type: "property", group: "Bali & Nusa", color: "#22c55e", price: 350000, rent: 150000 },
    { id: 22, name: "MASUK PENJARA", badgeIcon: "🚨", motif: "Tilang", type: "gotojail", group: "GOTOJAIL", color: "#dc2626", price: 0, rent: 0, desc: "Langsung menuju Penjara dan lewati giliran berikutnya!" },
    { id: 23, name: "Seminyak", badgeIcon: "🌅", motif: "Poleng", type: "property", group: "Bali & Nusa", color: "#22c55e", price: 370000, rent: 160000 },
    { id: 24, name: "Lombok", badgeIcon: "⛰️", motif: "Tenun", type: "property", group: "Bali & Nusa", color: "#22c55e", price: 390000, rent: 170000 },
    { id: 25, name: "Pajak Mewah", badgeIcon: "💎", motif: "Cukai", type: "tax", group: "TAX", color: "#ef4444", price: 0, rent: 150000, desc: "Bayar pajak properti mewah sebesar Rp 150.000." },
    { id: 26, name: "Labuan Bajo", badgeIcon: "🦎", motif: "Komodo", type: "property", group: "Papua & Timur", color: "#3b82f6", price: 420000, rent: 185000 },
    { id: 27, name: "Raja Ampat", badgeIcon: "🏝️", motif: "Asmat", type: "property", group: "Papua & Timur", color: "#3b82f6", price: 460000, rent: 210000 },
    { id: 28, name: "Jayapura", badgeIcon: "🪶", motif: "Cenderawasih", type: "property", group: "Papua & Timur", color: "#3b82f6", price: 440000, rent: 195000 },
    { id: 29, name: "Dana Umum", badgeIcon: "📣", motif: "Gotong Royong", type: "chance", group: "EVENT", color: "#38bdf8", price: 0, rent: 0, desc: "Ambil kartu Dana Umum absurd khas Indonesia!" },
    { id: 30, name: "Sorong", badgeIcon: "🐚", motif: "Timur", type: "property", group: "Papua & Timur", color: "#3b82f6", price: 480000, rent: 225000 },
    { id: 31, name: "Pelabuhan Merak", badgeIcon: "⛴️", motif: "Selat", type: "station", group: "TRANSPORT", color: "#334155", price: 260000, rent: 105000 },
    { id: 32, name: "Bogor", badgeIcon: "🌧️", motif: "Botani", type: "property", group: "Jawa", color: "#a855f7", price: 170000, rent: 60000 },
    { id: 33, name: "Semarang", badgeIcon: "🏮", motif: "Lawang", type: "property", group: "Jawa", color: "#a855f7", price: 190000, rent: 70000 },
    { id: 34, name: "Kesempatan", badgeIcon: "🎲", motif: "Plot Twist", type: "chance", group: "EVENT", color: "#38bdf8", price: 0, rent: 0, desc: "Kartu Kesempatan absurd: plot twist warga lokal!" },
    { id: 35, name: "Solo", badgeIcon: "🎭", motif: "Sogan", type: "property", group: "Jawa", color: "#a855f7", price: 175000, rent: 62000 },
    { id: 36, name: "Pajak Daerah", badgeIcon: "🏛️", motif: "Retribusi", type: "tax", group: "TAX", color: "#ef4444", price: 0, rent: 120000, desc: "Bayar pajak daerah sebesar Rp 120.000 ke kas." },
    { id: 37, name: "Malang", badgeIcon: "🍎", motif: "Batu", type: "property", group: "Jawa", color: "#a855f7", price: 185000, rent: 68000 },
    { id: 38, name: "Bandara Juanda", badgeIcon: "🛫", motif: "Angkasa", type: "station", group: "TRANSPORT", color: "#334155", price: 270000, rent: 110000 },
    { id: 39, name: "Denpasar", badgeIcon: "🌺", motif: "Tridatu", type: "property", group: "Bali & Nusa", color: "#22c55e", price: 410000, rent: 180000 }
  ];

  const PLAYER_COLORS = [
    { name: "HP 1 (Merah)", hex: "#f43f5e", badge: "HP 1" },
    { name: "HP 2 (Biru)", hex: "#0ea5e9", badge: "HP 2" },
    { name: "HP 3 (Emas)", hex: "#f59e0b", badge: "HP 3" },
    { name: "HP 4 (Hijau)", hex: "#10b981", badge: "HP 4" }
  ];

  const HOUSE_COST = 100000;
  const HOTEL_COST = 200000;
  const START_BONUS = 200000;
  const HOP_DELAY_MS = 320;
  const ASSET_SELL_RATE = 0.8;

  const CHANCE_DECK = [
    { id: "c1", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#38bdf8", text: "Warkop langganan viral! Terima endorse Rp 150.000.", delta: 150000, moveTo: null },
    { id: "c2", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#f59e0b", text: "Pak Ogah buka cabang parkir! Bayar Rp 85.000.", delta: -85000, moveTo: null },
    { id: "c3", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#10b981", text: "Meluncur ke Stasiun Gambir (+Rp 200.000 jika lewat START).", delta: 0, moveTo: 5 },
    { id: "c4", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#ef4444", text: "Kena tilang! Masuk Penjara.", delta: 0, moveTo: 8, sendToJail: true },
    { id: "c5", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#a855f7", text: "Liburan ke Raja Ampat (+Rp 200.000 jika lewat START).", delta: 0, moveTo: 27 },
    { id: "c6", title: "KARTU KESEMPATAN", badge: "KESEMPATAN", accent: "#3b82f6", text: "Meluncur ke Denpasar (+Rp 200.000 jika lewat START).", delta: 0, moveTo: 39 }
  ];

  const COMMUNITY_DECK = [
    { id: "d1", title: "KARTU DANA UMUM", badge: "DANA UMUM", accent: "#10b981", text: "Hemat kas Rp 120.000.", delta: 120000, moveTo: null },
    { id: "d2", title: "KARTU DANA UMUM", badge: "DANA UMUM", accent: "#f43f5e", text: "Patungan galon RT! Bayar Rp 70.000.", delta: -70000, moveTo: null },
    { id: "d3", title: "KARTU DANA UMUM", badge: "DANA UMUM", accent: "#38bdf8", text: "Pulang ke START! Terima bonus Rp 200.000.", delta: START_BONUS, moveTo: 0 },
    { id: "d4", title: "KARTU DANA UMUM", badge: "DANA UMUM", accent: "#eab308", text: "Terima uang kembalian Rp 95.000.", delta: 95000, moveTo: null },
    { id: "d5", title: "KARTU DANA UMUM", badge: "DANA UMUM", accent: "#38bdf8", text: "Bonus keluarga Rp 140.000.", delta: 140000, moveTo: null }
  ];

  function nowTime() {
    return new Date().toTimeString().slice(0, 5);
  }

  function formatRupiah(num) {
    return "Rp " + Number(num || 0).toLocaleString("id-ID");
  }

  function getGridPos(tileId) {
    if (tileId >= 0 && tileId <= 10) return { row: 1, col: tileId + 1 };
    if (tileId >= 11 && tileId <= 19) return { row: tileId - 9, col: 11 };
    if (tileId >= 20 && tileId <= 30) return { row: 11, col: 11 - (tileId - 20) };
    if (tileId >= 31 && tileId <= 39) return { row: 10 - (tileId - 31), col: 1 };
    return { row: 1, col: 1 };
  }

  function getTileRent(tile, prop) {
    if (!prop) return 0;
    const base = tile.rent || 0;
    if (prop.hotel) return Math.round((base * 4.5) / 5000) * 5000;
    const mult = 1 + (prop.houses || 0) * 0.65;
    return Math.round((base * mult) / 5000) * 5000;
  }

  function getAssetBankBuybackValue(tile, prop) {
    if (!tile || !prop) return 0;
    const landCost = Number(tile.price || 0);
    const houseCost = Number(prop.houses || 0) * HOUSE_COST;
    const hotelCost = prop.hotel ? HOTEL_COST : 0;
    return Math.round((landCost + houseCost + hotelCost) * ASSET_SELL_RATE);
  }

  function formatBuildingLabel(prop) {
    if (!prop) return "0 Rumah";
    if (prop.hotel) return "1 Hotel (Max)";
    return `${prop.houses || 0} / 4 Rumah`;
  }

  function addLog(state, text) {
    if (!state) return;
    if (!Array.isArray(state.logs)) state.logs = [];
    state.logs.unshift({ time: nowTime(), text });
    if (state.logs.length > 60) state.logs.pop();
  }

  function createGameState(playerCount, names, roomCode = "NUSA88", started = false) {
    const count = Math.max(2, Math.min(4, Number(playerCount) || 2));
    const players = [];
    for (let i = 0; i < count; i++) {
      const pal = PLAYER_COLORS[i];
      players.push({
        id: i,
        name: names && names[i] ? names[i] : pal.name,
        badge: pal.badge,
        colorHex: pal.hex,
        money: 1500000,
        position: 0,
        inJailTurns: 0,
        bankrupt: false,
        lapsCompleted: 0,
        boughtInLap: -1,
        builtInLap: -1
      });
    }

    return {
      roomCode,
      gameId: "monopoli",
      started: Boolean(started),
      turnNumber: 1,
      currentPlayerIndex: 0,
      dice: [1, 1],
      isRolling: false,
      isMoving: false,
      hoppingPlayerId: null,
      hasRolledThisTurn: false,
      lastCardMessage: started
        ? `Game dimulai! Giliran ${players[0].name}.`
        : "Menunggu Pad HP menekan tombol MULAI GAME.",
      tilePopup: null,
      ownership: {},
      players,
      logs: [
        {
          time: nowTime(),
          text: started
            ? `Game dibuka & dimulai dengan ${count} pemain. Giliran ${players[0].name}.`
            : `Lobby room ${roomCode} siap (${count} pemain).`
        }
      ]
    };
  }

  function checkElimination(state, player) {
    if (player.money < 0) {
      player.bankrupt = true;
      player.money = 0;
      Object.keys(state.ownership || {}).forEach((k) => {
        if (state.ownership[k].ownerId === player.id) {
          delete state.ownership[k];
        }
      });
      const msg = `💥 ${player.name} bangkrut dan keluar dari permainan!`;
      addLog(state, msg);
    }
  }

  function applyTileEffect(state, player, tile) {
    if (!state.ownership) state.ownership = {};
    const prop = state.ownership[tile.id];

    if (tile.id === 0) {
      player.money += START_BONUS;
      state.lastCardMessage = `${player.name} berhenti tepat di START! Bonus ${formatRupiah(START_BONUS)}.`;
      return;
    }

    if (tile.type === "tax") {
      player.money -= tile.rent;
      const msg = `${player.name} terkena pajak ${tile.name} sebesar ${formatRupiah(tile.rent)}.`;
      state.lastCardMessage = msg;
      addLog(state, msg);
      checkElimination(state, player);
      return;
    }

    if (tile.type === "gotojail") {
      player.position = 8;
      player.inJailTurns = 1;
      const msg = `🚨 ${player.name} masuk Penjara!`;
      state.lastCardMessage = msg;
      addLog(state, msg);
      return;
    }

    if (tile.type === "chance") {
      const deck = tile.id === 3 ? COMMUNITY_DECK : CHANCE_DECK;
      const card = deck[Math.floor(Math.random() * deck.length)];
      let extraLog = "";

      if (typeof card.moveTo === "number") {
        const oldPos = player.position;
        if (!card.sendToJail && card.moveTo < oldPos) {
          player.lapsCompleted = (player.lapsCompleted || 0) + 1;
          player.money += START_BONUS;
          extraLog = ` (+${formatRupiah(START_BONUS)} lewat START)`;
        }
        player.position = card.moveTo;
        if (card.sendToJail) player.inJailTurns = 1;
      }

      if (card.delta) player.money += card.delta;
      state.lastCardMessage = `${card.badge}: ${card.text}${extraLog}`;
      addLog(state, `${player.name} -> ${state.lastCardMessage}`);
      checkElimination(state, player);
      return;
    }

    if ((tile.type === "property" || tile.type === "station") && prop && prop.ownerId !== player.id) {
      const owner = state.players[prop.ownerId];
      if (owner && !owner.bankrupt) {
        const rent = getTileRent(tile, prop);
        player.money -= rent;
        owner.money += rent;
        const msg = `${player.name} bayar sewa ${formatRupiah(rent)} di ${tile.name} ke ${owner.name}.`;
        state.lastCardMessage = msg;
        addLog(state, msg);
        checkElimination(state, player);
      }
      return;
    }

    state.lastCardMessage = `${player.name} tiba di ${tile.name}.`;
  }

  /**
   * Eksekusi aksi secara sinkron & deterministik di server (tanpa setInterval).
   */
  function applyActionServer(state, action) {
    if (!state || !state.started || !action) {
      return { changed: false, toast: { message: "Game belum dimulai.", type: "warn" } };
    }

    const slotIdx = Number(action.slotIndex);
    const player = Array.isArray(state.players) ? state.players[slotIdx] : null;
    if (!player || player.bankrupt) {
      return { changed: false, toast: { message: "Slot pemain tidak aktif.", type: "warn" } };
    }

    if (action.type === "ROLL_DICE") {
      if (state.currentPlayerIndex !== slotIdx) {
        const cur = state.players[state.currentPlayerIndex];
        return { changed: false, toast: { message: `Sekarang giliran ${cur ? cur.name : "pemain lain"}.`, type: "warn" } };
      }
      if (state.hasRolledThisTurn) {
        return { changed: false, toast: { message: "Anda sudah melempar dadu di giliran ini.", type: "warn" } };
      }

      if (player.inJailTurns > 0) {
        player.inJailTurns -= 1;
        state.hasRolledThisTurn = true;
        const msg = `${player.name} menjalani masa tahanan (${player.inJailTurns} sisa).`;
        state.lastCardMessage = msg;
        addLog(state, msg);
        return { changed: true, toast: { message: msg, type: "warn" } };
      }

      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const steps = d1 + d2;
      const oldPos = Number(player.position) || 0;
      const totalMove = oldPos + steps;
      const nextPos = totalMove % TILES.length;

      state.dice = [d1, d2];
      state.isRolling = false;
      state.isMoving = false;
      state.hasRolledThisTurn = true;

      let passedStart = false;
      if (totalMove >= TILES.length) {
        const laps = Math.floor(totalMove / TILES.length);
        player.lapsCompleted = (player.lapsCompleted || 0) + laps;
        if (nextPos !== 0) {
          player.money += START_BONUS * laps;
          passedStart = true;
        }
      }

      player.position = nextPos;
      addLog(state, `${player.name} melempar ${d1}+${d2}=${steps} ke ${TILES[nextPos].name}${passedStart ? ` (+${formatRupiah(START_BONUS)})` : ""}.`);
      applyTileEffect(state, player, TILES[nextPos]);

      return {
        changed: true,
        toast: { message: `${player.name}: dadu ${d1} + ${d2} → ${TILES[nextPos].name}`, type: "info" }
      };
    }

    if (action.type === "BUY_TILE") {
      if (state.currentPlayerIndex !== slotIdx) {
        return { changed: false, toast: { message: "Bukan giliran Anda.", type: "warn" } };
      }
      const tile = TILES[player.position];
      if (!tile || (tile.type !== "property" && tile.type !== "station")) {
        return { changed: false, toast: { message: "Petak ini tidak bisa dibeli.", type: "warn" } };
      }
      if (typeof action.tileId === "number" && Number(action.tileId) !== tile.id) {
        return { changed: false, toast: { message: `Harus berada di ${tile.name} untuk membeli.`, type: "warn" } };
      }
      const currentLap = Number(player.lapsCompleted || 0);
      if (Number(player.boughtInLap ?? -1) === currentLap) {
        return { changed: false, toast: { message: "Kuota beli tanah di putaran ini sudah habis.", type: "warn" } };
      }
      if (state.ownership[tile.id]) {
        return { changed: false, toast: { message: "Petak sudah dimiliki.", type: "warn" } };
      }
      if (player.money < tile.price) {
        return { changed: false, toast: { message: "Saldo tidak cukup.", type: "warn" } };
      }

      player.money -= tile.price;
      player.boughtInLap = currentLap;
      state.ownership[tile.id] = { ownerId: player.id, houses: 0, hotel: false };
      const msg = `${player.name} membeli ${tile.name} (${formatRupiah(tile.price)}).`;
      state.lastCardMessage = msg;
      addLog(state, msg);
      return { changed: true, toast: { message: msg, type: "success" } };
    }

    if (action.type === "BUILD_HOUSE") {
      const tId = Number(action.tileId);
      const tile = TILES[tId];
      const prop = state.ownership[tId];
      if (!tile || !prop || prop.ownerId !== player.id || tile.type !== "property") {
        return { changed: false, toast: { message: "Tidak bisa membangun di petak ini.", type: "warn" } };
      }
      if (player.position !== tId) {
        return { changed: false, toast: { message: `Harus berada di ${tile.name} untuk membangun.`, type: "warn" } };
      }
      const currentLap = Number(player.lapsCompleted || 0);
      if (Number(player.builtInLap ?? -1) === currentLap) {
        return { changed: false, toast: { message: "Kuota bangun di putaran ini sudah habis.", type: "warn" } };
      }

      if ((prop.houses || 0) < 4) {
        if (player.money < HOUSE_COST) return { changed: false, toast: { message: "Saldo kurang untuk rumah.", type: "warn" } };
        player.money -= HOUSE_COST;
        player.builtInLap = currentLap;
        prop.houses = (prop.houses || 0) + 1;
        const msg = `${player.name} bangun rumah #${prop.houses} di ${tile.name}.`;
        state.lastCardMessage = msg;
        addLog(state, msg);
        return { changed: true, toast: { message: msg, type: "success" } };
      }

      if (!prop.hotel) {
        if (player.money < HOTEL_COST) return { changed: false, toast: { message: "Saldo kurang untuk hotel.", type: "warn" } };
        player.money -= HOTEL_COST;
        player.builtInLap = currentLap;
        prop.hotel = true;
        const msg = `🏨 ${player.name} bangun HOTEL di ${tile.name}!`;
        state.lastCardMessage = msg;
        addLog(state, msg);
        return { changed: true, toast: { message: msg, type: "success" } };
      }

      return { changed: false, toast: { message: "Bangunan sudah maksimal.", type: "warn" } };
    }

    if (action.type === "SELL_ASSET") {
      const tId = Number(action.tileId);
      const tile = TILES[tId];
      const prop = state.ownership[tId];
      if (!tile || !prop || prop.ownerId !== player.id) {
        return { changed: false, toast: { message: "Aset tidak ditemukan.", type: "warn" } };
      }
      const refund = getAssetBankBuybackValue(tile, prop);
      delete state.ownership[tId];
      player.money += refund;
      const msg = `${player.name} menjual ${tile.name} ke bank (${formatRupiah(refund)}).`;
      state.lastCardMessage = msg;
      addLog(state, msg);
      return { changed: true, toast: { message: msg, type: "warn" } };
    }

    if (action.type === "END_TURN") {
      if (state.currentPlayerIndex !== slotIdx) {
        const cur = state.players[state.currentPlayerIndex];
        return { changed: false, toast: { message: `Sekarang giliran ${cur ? cur.name : "pemain lain"}.`, type: "warn" } };
      }
      const active = state.players.filter((p) => !p.bankrupt);
      if (active.length <= 1) return { changed: false, toast: { message: "Game selesai.", type: "info" } };

      let next = (state.currentPlayerIndex + 1) % state.players.length;
      let guard = 0;
      while (state.players[next].bankrupt && guard < state.players.length) {
        next = (next + 1) % state.players.length;
        guard++;
      }
      if (next <= state.currentPlayerIndex) state.turnNumber += 1;
      state.currentPlayerIndex = next;
      state.hasRolledThisTurn = false;

      const msg = `Giliran sekarang milik ${state.players[next].name}.`;
      state.lastCardMessage = msg;
      addLog(state, msg);
      return { changed: true, toast: { message: msg, type: "info" } };
    }

    return { changed: false, toast: { message: "Aksi tidak dikenali.", type: "warn" } };
  }

  function renderBoardToGrid(grid, state, selectedTileId, onSelectTile) {
    if (!grid || !state) return;
    grid.innerHTML = "";

    TILES.forEach((tile) => {
      const pos = getGridPos(tile.id);
      const prop = state.ownership && state.ownership[tile.id];
      const owner = prop ? state.players[prop.ownerId] : null;

      const cell = document.createElement("div");
      cell.className = `tile-cell ${tile.id === selectedTileId ? "selected" : ""}`;
      cell.style.gridRow = pos.row;
      cell.style.gridColumn = pos.col;
      cell.onclick = () => {
        if (typeof onSelectTile === "function") onSelectTile(tile.id);
      };

      const bar = document.createElement("div");
      bar.style.backgroundColor = tile.color;
      bar.className = "h-2.5 w-full flex items-center justify-center gap-0.5 px-0.5";
      if (prop && prop.hotel) {
        const hotelTag = document.createElement("span");
        hotelTag.className = "text-[8px] font-black text-amber-200 leading-none";
        hotelTag.textContent = "🏨 HOTEL";
        bar.appendChild(hotelTag);
      } else if (prop && prop.houses > 0) {
        for (let h = 0; h < prop.houses; h++) {
          const dot = document.createElement("span");
          dot.className = "w-1.5 h-1.5 rounded-full bg-white";
          bar.appendChild(dot);
        }
      }
      cell.appendChild(bar);

      const body = document.createElement("div");
      body.className = "px-1 flex-1 flex flex-col items-center justify-center text-center leading-tight";
      body.innerHTML = `
        <span class="text-[10px] sm:text-xs leading-none mb-0.5">${tile.badgeIcon || "🏛️"}</span>
        <span class="text-[8px] sm:text-[9px] font-extrabold text-slate-900 line-clamp-2">${tile.name}</span>
        ${tile.price > 0 ? `<span class="text-[8px] font-bold text-emerald-700 mt-0.5">${Math.round(tile.price / 1000)}k</span>` : ""}
      `;
      cell.appendChild(body);

      const foot = document.createElement("div");
      foot.className = "h-1.5 w-full";
      foot.style.backgroundColor = owner ? owner.colorHex : "transparent";
      cell.appendChild(foot);

      if (state.started) {
        const tokens = (state.players || []).filter((p) => !p.bankrupt && p.position === tile.id);
        if (tokens.length > 0) {
          const wrap = document.createElement("div");
          wrap.className = "absolute inset-0 pointer-events-none flex flex-wrap items-center justify-center gap-0.5 p-0.5";
          tokens.forEach((p) => {
            const isHopping = state.isMoving && state.hoppingPlayerId === p.id;
            const t = document.createElement("span");
            t.className = `w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white shadow flex items-center justify-center text-[8px] sm:text-[9px] font-black text-white ${isHopping ? "token-hop" : ""}`;
            t.style.backgroundColor = p.colorHex;
            t.textContent = p.id + 1;
            wrap.appendChild(t);
          });
          cell.appendChild(wrap);
        }
      }

      grid.appendChild(cell);
    });

    const cur = state.players && state.players[state.currentPlayerIndex];
    const [d1, d2] = state.dice || [1, 1];
    const anim = state.isRolling ? "dice-anim" : "";

    const center = document.createElement("div");
    center.className = "board-center rounded-2xl text-slate-900";
    center.innerHTML = `
      <div class="w-full flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span>RONDE #${state.turnNumber || 1}</span>
        <span class="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px]">
          ${state.started ? `GILIRAN: ${cur ? cur.name.toUpperCase() : "-"}` : "STANDBY LOBBY"}
        </span>
      </div>

      <div class="my-auto flex flex-col items-center justify-center text-center px-2">
        <div class="text-xs sm:text-sm font-black uppercase tracking-widest text-emerald-800 mb-2">
          Monopoli Nusantara
        </div>
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border-2 border-slate-800 shadow-lg flex items-center justify-center text-2xl sm:text-3xl font-black text-slate-900 ${anim}">${d1}</div>
          <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border-2 border-slate-800 shadow-lg flex items-center justify-center text-2xl sm:text-3xl font-black text-slate-900 ${anim}">${d2}</div>
        </div>
        <p class="mt-2.5 text-xs font-semibold text-slate-700 bg-white/85 border border-slate-200 rounded-xl px-3 py-1.5 max-w-xs line-clamp-2">
          ${state.lastCardMessage || ""}
        </p>
      </div>

      <div class="text-center text-[10px] font-semibold text-slate-500">
        ${state.started ? "Kontrol aktif dari Pad HP pemain (1–4)" : "Hubungkan Pad HP lalu tekan MULAI GAME dari Pad"}
      </div>
    `;
    grid.appendChild(center);
  }

  global.MonopolyGame = {
    TILES,
    PLAYER_COLORS,
    HOUSE_COST,
    HOTEL_COST,
    START_BONUS,
    HOP_DELAY_MS,
    ASSET_SELL_RATE,
    formatRupiah,
    getTileRent,
    getAssetBankBuybackValue,
    formatBuildingLabel,
    addLog,
    createGameState,
    applyActionServer,
    handlePadGameAction: applyActionServer,
    renderBoardToGrid
  };
})(window);
