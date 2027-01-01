/* ============================================================================
   QISHの窝 · v11.1 四万分之一 · 窝内文字卡包
   - 41,899 个角色 / 2,728 部作品（2026-12-27 读取自 ani.linxy.dev 的公开卡池）
   - 文字资料来自公开卡池（角色名、作品、稀有度、编号）；角色立绘通过
     no-referrer 从原站图床 ani-img{id%3}.linxy.dev 实时加载，不打包进本站；
     卡面、六维数值、排版与开卡动效为本站自制。
   - 玩法按 ani.linxy.dev / 100bcards 的开包流程改写：初始 10 个基础包，点卡包或向右拖动
     封口撕开；第一包后出现全开 / 基础包十连；「下一包」回到卡包堆；每 2 分钟补 1 包（最多 10）。
     基础包 1 张，权重 N 1000 / R 500 / SR 100 / SSR 10 / UR 1；首抽必 N。
     支持图鉴、收藏；进度在本机 localStorage["qish-gacha-v1"]。
   ========================================================================== */
(function () {
  "use strict";

  var SAVE_KEY = "qish-gacha-v1";
  var TIER_NAMES = ["N", "R", "SR", "SSR", "UR"];
  var TIER_TITLES = { N: "普通", R: "精良", SR: "稀有", SSR: "超稀有", UR: "极稀有" };
  var TIER_WEIGHTS = [1000, 500, 100, 10, 1];
  var TIER_TOTAL = 1611;
  var STAT_NAMES = ["战力", "智力", "羁绊", "人气", "魅力", "幸运"];
  var PAGE_SIZE = 48;
  var PACK_CAP = 100;
  var REFILL_AMOUNT = 20;
  var REFILL_INTERVAL = 120000;
  var SHELF_INTERVAL = 300000;
  var SHELF_WEIGHTS = [[30, "normal"], [12, "blue"], [6, "purple"], [2, "gold"]];
  /* v17.13 祈愿：每开一包攒 1 点，满 40 点换一次必得 SSR / UR 的抽卡 */
  var VOW_CAP = 40;
  var VOW_UR_RATE = 0.18;

  /* Pack kinds adapted from ani.linxy.dev (anime-pool.js / constants.js).
     Every pack has its own filter over the same 41,899-card pool and its own
     tier weights. All packs are one card; the five rarity weights are
     N / R / SR / SSR / UR. */
  var PACK_KINDS = [
    { id: "base", name: "基础包", packLabel: "卡包", sigil: "四", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "all", note: "全卡池 · 首次必 N" },
    { id: "rare", name: "稀有包", sigil: "稀", weights: [0, 500, 100, 10, 1], shelf: "blue", filter: "all", note: "没有 N · R 起步" },
    { id: "superRare", name: "超稀有包", sigil: "超", weights: [0, 0, 100, 10, 1], shelf: "purple", filter: "all", note: "SR 起步 · 没有 N / R" },
    { id: "gold", name: "黄金包", sigil: "金", weights: [0, 0, 0, 1, 0], shelf: "gold", filter: "all", note: "固定 1 张 SSR" },
    { id: "animation", name: "动画包", sigil: "动", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "media", arg: 2, note: "只出动画作品角色" },
    { id: "game", name: "游戏包", sigil: "游", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "media", arg: 4, note: "只出游戏作品角色" },
    { id: "book", name: "书籍包", sigil: "书", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "media", arg: 1, note: "只出书籍作品角色" },
    { id: "ancient", name: "1989年及以前包", sigil: "古", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearLt", arg: 1990, note: "1989 年及以前的作品" },
    { id: "antiquity", name: "90年代包", sigil: "九", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearBetween", arg: [1990, 2000], note: "1990–1999 年作品" },
    { id: "medieval", name: "00年代包", sigil: "零", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearBetween", arg: [2000, 2010], note: "2000–2009 年作品" },
    { id: "earlymodern", name: "10年代包", sigil: "十", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearBetween", arg: [2010, 2020], note: "2010–2019 年作品" },
    { id: "modern", name: "20年代包", sigil: "二", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearGte", arg: 2020, note: "2020 年及以后的作品" },
    { id: "women", name: "女性包", sigil: "女", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "gender", arg: "F", note: "只出女性角色" },
    { id: "men", name: "男性包", sigil: "男", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "gender", arg: "M", note: "只出男性角色" },
    { id: "kid", name: "新番包", sigil: "新", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearGte", arg: 2020, note: "只看 2020 年后的新番" },
    { id: "youth", name: "热门作品包", sigil: "热", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "youth", note: "只出最热门的 100 部作品" },
    { id: "elder", name: "经典老番包", sigil: "经", weights: [1000, 500, 100, 10, 1], shelf: "normal", filter: "yearLte", arg: 2000, note: "2000 年及以前的经典" },
    { id: "strong", name: "战力包", sigil: "战", weights: [1000, 500, 100, 10, 1], shelf: "purple", filter: "attr", arg: 0, note: "只出战力 ≥ 85 的角色" },
    { id: "genius", name: "智力包", sigil: "智", weights: [1000, 500, 100, 10, 1], shelf: "purple", filter: "attr", arg: 1, note: "只出智力 ≥ 85 的角色" },
    { id: "happy", name: "羁绊包", sigil: "绊", weights: [1000, 500, 100, 10, 1], shelf: "purple", filter: "attr", arg: 2, note: "只出羁绊 ≥ 85 的角色" },
    { id: "beauty", name: "魅力包", sigil: "魅", weights: [1000, 500, 100, 10, 1], shelf: "purple", filter: "attr", arg: 4, note: "只出魅力 ≥ 85 的角色" },
    { id: "lucky", name: "幸运包", sigil: "幸", weights: [1000, 500, 100, 10, 1], shelf: "purple", filter: "attr", arg: 5, note: "只出幸运 ≥ 85 的角色" }
  ];
  var PACK_BY_ID = {};
  PACK_KINDS.forEach(function (kind) { PACK_BY_ID[kind.id] = kind; });

  var els = {};
  var data = null;
  var dataPromise = null;
  var dataError = "";
  var cards = null;
  var works = null;
  var media = {};
  var byId = new Map();
  var tierBuckets = [[], [], [], [], []];
  var kindBuckets = {};
  var kindCardTotal = {};
  var workCounts = [];
  var total = 0;
  var save = freshSave();
  var activeTab = "open";
  var rarityFilter = "all";
  var binderLimit = PAGE_SIZE;
  var opening = false;
  var detailId = null;

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function number(n) { return Number(n).toLocaleString("en-US"); }
  function freshTrophy() { return { seen: {}, n: {}, kinds: [], day: "", streak: 0, hot: 0, initialized: false }; }
  function freshShelf() { return { slot: "", offers: [], claimed: [] }; }
  function freshSave() {
    return { version: 3, opened: 0, packs: { base: 10 }, lastRefill: Date.now(), cards: {}, order: [], fav: [], duplicates: 0,
      currentPack: "base", trophy: freshTrophy(), shelf: freshShelf(), setDone: {}, dupUsed: 0, vow: 0 };
  }
  function packCount(id) { return Math.max(0, Math.floor(Number(save.packs && save.packs[id]) || 0)); }
  function setPackCount(id, n) {
    n = Math.max(0, Math.floor(Number(n) || 0));
    if (!save.packs) save.packs = {};
    if (n > 0) save.packs[id] = n; else delete save.packs[id];
  }
  function currentKind() { return PACK_BY_ID[save.currentPack] || PACK_BY_ID.base; }
  function sleep(ms) { return new Promise(function (resolve) { window.setTimeout(resolve, ms); }); }
  function tierName(index) { return TIER_NAMES[index] || "N"; }
  function padId(id) { return String(id).padStart(6, "0"); }
  function firstGlyph(card) { return Array.from(String(card.name || "?"))[0] || "?"; }
  function reduceMotion() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ---------------------------------------------------------------- save */

  function sanitizeSave(raw) {
    var out = freshSave();
    if (!raw || typeof raw !== "object") return out;
    out.opened = Math.max(0, Number(raw.opened) || 0);
    out.duplicates = Math.max(0, Number(raw.duplicates) || 0);
    out.lastRefill = Number(raw.lastRefill) > 0 ? Number(raw.lastRefill) : Date.now();
    out.packs = {};
    if (raw.packs && typeof raw.packs === "object" && !Array.isArray(raw.packs)) {
      PACK_KINDS.forEach(function (kind) {
        var count = Math.floor(Number(raw.packs[kind.id]) || 0);
        if (count > 0) out.packs[kind.id] = Math.min(count, kind.id === "base" ? PACK_CAP : 999);
      });
    } else if (raw.packs != null) {
      var legacyBase = Math.max(0, Math.min(PACK_CAP, Math.floor(Number(raw.packs) || 0)));
      if (legacyBase > 0) out.packs.base = legacyBase;
    } else {
      out.packs.base = 10;
    }
    out.currentPack = raw.currentPack && PACK_BY_ID[raw.currentPack] ? raw.currentPack : "base";
    if (raw.trophy && typeof raw.trophy === "object") {
      var tr = raw.trophy;
      if (tr.seen && typeof tr.seen === "object") Object.keys(tr.seen).forEach(function (key) { var v = Math.floor(Number(tr.seen[key]) || 0); if (v > 0) out.trophy.seen[key] = v; });
      if (tr.n && typeof tr.n === "object") Object.keys(tr.n).forEach(function (key) { var v = Number(tr.n[key]); if (Number.isFinite(v) && v > 0) out.trophy.n[key] = v; });
      if (Array.isArray(tr.kinds)) out.trophy.kinds = tr.kinds.filter(function (id, at, list) { return PACK_BY_ID[id] && list.indexOf(id) === at; });
      out.trophy.day = typeof tr.day === "string" ? tr.day : "";
      out.trophy.streak = Math.max(0, Number(tr.streak) || 0);
      out.trophy.hot = Math.max(0, Number(tr.hot) || 0);
      out.trophy.initialized = !!tr.initialized;
    }
    if (raw.shelf && typeof raw.shelf === "object") {
      var sh = raw.shelf;
      out.shelf.slot = typeof sh.slot === "string" ? sh.slot : "";
      if (Array.isArray(sh.offers)) out.shelf.offers = sh.offers.filter(function (id) { return !!PACK_BY_ID[id]; });
      if (Array.isArray(sh.claimed)) out.shelf.claimed = sh.claimed.map(Number).filter(function (n, at, list) { return Number.isFinite(n) && n >= 0 && list.indexOf(n) === at; });
    }
    if (raw.cards && typeof raw.cards === "object") {
      Object.keys(raw.cards).forEach(function (id) {
        var count = Number(raw.cards[id]);
        if (id && Number.isFinite(count) && count > 0) out.cards[String(id)] = Math.floor(count);
      });
    }
    if (raw.setDone && typeof raw.setDone === "object") {
      Object.keys(raw.setDone).forEach(function (key) {
        if (raw.setDone[key]) out.setDone[String(key)] = 1;
      });
    }
    out.dupUsed = Math.max(0, Math.floor(Number(raw.dupUsed) || 0));
    out.vow = Math.max(0, Math.min(VOW_CAP, Math.floor(Number(raw.vow) || 0)));
    var seen = new Set();
    if (Array.isArray(raw.order)) {
      raw.order.forEach(function (id) {
        id = String(id);
        if (out.cards[id] && !seen.has(id)) { seen.add(id); out.order.push(id); }
      });
    }
    Object.keys(out.cards).forEach(function (id) {
      if (!seen.has(id)) { seen.add(id); out.order.push(id); }
    });
    if (Array.isArray(raw.fav)) {
      var favSeen = new Set();
      raw.fav.forEach(function (id) {
        id = String(id);
        if (out.cards[id] && !favSeen.has(id)) { favSeen.add(id); out.fav.push(id); }
      });
    }
    var counted = 0;
    Object.keys(out.cards).forEach(function (id) { counted += out.cards[id]; });
    if (counted > out.opened) out.opened = counted;
    return out;
  }

  function loadSave() {
    try {
      var parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      save = sanitizeSave(parsed);
    } catch (error) { save = freshSave(); }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
    catch (error) { /* private mode: just keep it in memory */ }
  }

  function normalizeSaveWithData() {
    Object.keys(save.cards).forEach(function (id) {
      if (!byId.has(Number(id))) delete save.cards[id];
    });
    save.order = save.order.filter(function (id) { return !!save.cards[id] && byId.has(Number(id)); });
    Object.keys(save.cards).forEach(function (id) {
      if (save.order.indexOf(id) < 0) save.order.push(id);
    });
    save.fav = save.fav.filter(function (id) { return !!save.cards[id] && byId.has(Number(id)); });
    var counted = 0;
    Object.keys(save.cards).forEach(function (id) { counted += save.cards[id]; });
    save.opened = Math.max(save.opened, counted);
    var cleanPacks = {};
    PACK_KINDS.forEach(function (kind) {
      var count = Math.floor(Number(save.packs && save.packs[kind.id]) || 0);
      if (count > 0) cleanPacks[kind.id] = Math.min(count, kind.id === "base" ? PACK_CAP : 999);
    });
    save.packs = cleanPacks;
    if (!PACK_BY_ID[save.currentPack]) save.currentPack = "base";
  }

  /* ---------------------------------------------------------------- card pool */

  function percentText(weight, digit) {
    return (weight / TIER_TOTAL * 100).toFixed(digit == null ? 2 : digit) + "%";
  }

  function ensureData() {
    if (data) return Promise.resolve(true);
    if (dataPromise) return dataPromise;
    if (els.packHint) els.packHint.textContent = "正在加载 41,899 张卡…";
    dataPromise = fetch("./assets/gacha/cards.json", { cache: "force-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("卡池读取失败（" + response.status + "）");
        return response.json();
      })
      .then(function (payload) {
        data = payload;
        cards = payload.cards;
        works = payload.works || [];
        media = payload.media || {};
        total = cards.id.length;
        byId = new Map();
        tierBuckets = [[], [], [], [], []];
        kindBuckets = {};
        kindCardTotal = {};
        workCounts = new Array(works.length).fill(0);
        for (var i = 0; i < total; i += 1) {
          var id = cards.id[i];
          byId.set(Number(id), i);
          var t = Number(cards.tier[i]) || 0;
          if (tierBuckets[t]) tierBuckets[t].push(i);
          var wi = Number(cards.work[i]);
          if (workCounts[wi] != null) workCounts[wi] += 1;
        }
        normalizeSaveWithData();
        checkTrophies(true);
        persist();
        if (els.total) els.total.textContent = number(total);
        renderAll();
        return true;
      })
      .catch(function (error) {
        dataError = error && error.message ? error.message : "卡池没加载";
        if (els.packHint) els.packHint.textContent = "卡池没加载：" + dataError + "。刷新再试。";
        dataPromise = null;
        return false;
      });
    return dataPromise;
  }

  function cardOfIndex(index) {
    if (!cards || index < 0 || index >= total) return null;
    var tier = Number(cards.tier[index]) || 0;
    var workIndex = Number(cards.work[index]);
    var work = works[workIndex] || [0, "未知作品", 0, 0];
    return {
      index: index,
      id: Number(cards.id[index]),
      tier: tier,
      tierName: tierName(tier),
      name: String(cards.name[index] || "无名角色"),
      ja: String(cards.ja[index] || ""),
      gender: String(cards.gender[index] || ""),
      workIndex: workIndex,
      workTitle: String(work[1] || "未知作品"),
      workYear: work[3] || "",
      workMedia: media[String(work[2])] || "",
      workCount: workCounts[workIndex] || 0
    };
  }

  function cardById(id) {
    var index = byId.get(Number(id));
    return index == null ? null : cardOfIndex(index);
  }

  /* ---------------------------------------------------------------- pack filters */

  function kindMatches(kind, index) {
    var w = works[Number(cards.work[index])] || [0, "", 0, 0];
    var y = Number(w[3]) || 0;
    switch (kind.filter) {
      case "media": return Number(w[2]) === kind.arg;
      case "yearLt": return y > 0 && y < kind.arg;
      case "yearLte": return y > 0 && y <= kind.arg;
      case "yearGte": return y >= kind.arg;
      case "yearBetween": return y >= kind.arg[0] && y < kind.arg[1];
      case "gender": return String(cards.gender[index] || "") === kind.arg;
      case "attr": return statValue(cards.id[index], Number(cards.tier[index]) || 0, kind.arg) >= 85;
      case "youth": return Number(cards.work[index]) < 100;
      default: return true;
    }
  }

  function getKindBuckets(id) {
    if (kindBuckets[id]) return kindBuckets[id];
    var kind = PACK_BY_ID[id] || PACK_BY_ID.base;
    var buckets = [[], [], [], [], []];
    for (var i = 0; i < total; i += 1) {
      if (!kindMatches(kind, i)) continue;
      var t = Number(cards.tier[i]) || 0;
      if (buckets[t]) buckets[t].push(i);
    }
    kindBuckets[kind.id] = buckets;
    kindCardTotal[kind.id] = buckets.reduce(function (sum, bucket) { return sum + bucket.length; }, 0);
    return buckets;
  }

  function kindCount(id) {
    getKindBuckets(id);
    return kindCardTotal[id] || 0;
  }

  function kindTierSummary(kind) {
    var buckets = getKindBuckets(kind.id);
    var tiers = [];
    for (var t = 0; t < TIER_NAMES.length; t += 1) if (kind.weights[t] > 0 && buckets[t].length) tiers.push(TIER_NAMES[t]);
    return tiers.join(" / ") || "—";
  }

  /* deterministic six stats per card id + tier: the editorial layer of our version */
  function statValue(id, tier, k) {
    var x = (Number(id) + (k + 1) * 2654435761) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x7feb352d);
    x ^= x >>> 15;
    x = Math.imul(x, 0x846ca68b);
    x ^= x >>> 16;
    x >>>= 0;
    var bases = [8, 22, 40, 62, 82];
    var spans = [40, 40, 30, 24, 18];
    var base = bases[tier] != null ? bases[tier] : 8;
    var span = spans[tier] != null ? spans[tier] : 40;
    return base + Math.floor((x / 4294967296) * (span + 1));
  }

  function drawCard(kindId) {
    kindId = kindId || save.currentPack || "base";
    var kind = PACK_BY_ID[kindId] || PACK_BY_ID.base;
    var buckets = getKindBuckets(kind.id);
    var tier = 0;
    var forcedFirstN = save.opened === 0 && kind.id === "base";
    if (!forcedFirstN) {
      var weights = kind.weights.map(function (w, t) { return buckets[t] && buckets[t].length ? w : 0; });
      if (!weights.some(function (w) { return w > 0; })) weights = TIER_WEIGHTS.map(function (w, t) { return buckets[t] && buckets[t].length ? w : 0; });
      var totalWeight = weights.reduce(function (sum, w) { return sum + w; }, 0);
      if (totalWeight <= 0) return null;
      var roll = Math.random() * totalWeight;
      var acc = 0;
      tier = TIER_NAMES.length - 1;
      for (var t = 0; t < TIER_NAMES.length; t += 1) {
        acc += weights[t];
        if (weights[t] > 0 && roll < acc) { tier = t; break; }
      }
    }
    var bucket = buckets[tier];
    if (!bucket || !bucket.length) {
      for (var fallback = TIER_NAMES.length - 1; fallback >= 0; fallback -= 1) {
        if (buckets[fallback] && buckets[fallback].length) { bucket = buckets[fallback]; break; }
      }
    }
    if (!bucket || !bucket.length) return null;
    var pick = Math.min(bucket.length - 1, Math.floor(Math.random() * bucket.length));
    return cardOfIndex(bucket[pick]);
  }

  function collect(card, kindId) {
    kindId = kindId || save.currentPack || "base";
    var key = String(card.id);
    var wasNew = !save.cards[key];
    if (wasNew) {
      save.cards[key] = 0;
      save.order.push(key);
    } else {
      save.duplicates += 1;
    }
    if (kindId === "base" && packCount("base") >= PACK_CAP) save.lastRefill = Date.now();
    save.cards[key] += 1;
    save.opened += 1;
    setPackCount(kindId, packCount(kindId) - 1);
    return { isNew: wasNew, count: save.cards[key] };
  }

  /* ---------------------------------------------------------------- character art */

  function artUrl(card) {
    var id = Number(card.id);
    return "https://ani-img" + (id % 3) + ".linxy.dev/" + id + ".webp";
  }

  function createArtBox(card, className, altText, eager) {
    var box = node("div", className);
    var img = document.createElement("img");
    img.className = "gacha-art-img";
    img.src = artUrl(card);
    img.alt = altText || "";
    img.decoding = "async";
    img.loading = eager ? "eager" : "lazy";
    img.referrerPolicy = "no-referrer";
    img.setAttribute("referrerpolicy", "no-referrer");
    img.addEventListener("error", function () {
      box.classList.add("is-missing");
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    box.appendChild(img);
    return box;
  }

  /* ---------------------------------------------------------------- card DOM */

  function isFavorite(id) { return save.fav.indexOf(String(id)) >= 0; }

  function createFullCard(card, options) {
    options = options || {};
    var owned = Number(save.cards[String(card.id)] || 0);
    var article = node("article", "gacha-card tier-" + card.tierName);
    article.dataset.gachaFull = String(card.id);
    article.dataset.tier = card.tierName;

    var head = node("div", "gacha-card-head");
    head.appendChild(node("span", "gacha-card-code", "NO. " + padId(card.id)));
    var flags = node("span", "gacha-card-flags");
    if (options.isNew) flags.appendChild(node("span", "gacha-new", "NEW"));
    flags.appendChild(node("span", "gacha-card-tier", card.tierName));
    flags.appendChild(node("span", "gacha-card-quality", TIER_TITLES[card.tierName] || ""));
    head.appendChild(flags);
    article.appendChild(head);

    article.appendChild(createArtBox(card, "gacha-card-art", card.name + " 的角色立绘", true));

    var main = node("div", "gacha-card-main");
    var glyph = node("span", "gacha-card-glyph", firstGlyph(card));
    glyph.setAttribute("aria-hidden", "true");
    main.appendChild(glyph);
    var titleBox = node("div", "gacha-card-titlebox");
    if (card.ja) titleBox.appendChild(node("p", "gacha-card-kana", card.ja));
    titleBox.appendChild(node("h4", "gacha-card-name", card.name));
    titleBox.appendChild(node("p", "gacha-card-work-title", card.workTitle));
    titleBox.appendChild(node("p", "gacha-card-work-meta", [card.workYear ? card.workYear + " 年" : "", card.workMedia].filter(Boolean).join(" · ")));
    main.appendChild(titleBox);
    article.appendChild(main);

    var stats = node("dl", "gacha-card-stats");
    for (var k = 0; k < STAT_NAMES.length; k += 1) {
      var value = statValue(card.id, card.tier, k);
      var item = node("div", "gacha-stat");
      item.style.setProperty("--stat", value + "%");
      item.appendChild(node("dt", "", STAT_NAMES[k]));
      item.appendChild(node("dd", "", String(value)));
      item.appendChild(node("i", "gacha-stat-bar", ""));
      stats.appendChild(item);
    }
    article.appendChild(stats);

    var foot = node("div", "gacha-card-foot");
    foot.appendChild(node("span", "gacha-card-owned", owned > 0 ? "已拥有 ×" + owned : "尚未收录"));
    var fav = node("button", "gacha-fav", isFavorite(card.id) ? "♥ 已收藏" : "♡ 收藏");
    fav.type = "button";
    fav.dataset.gachaFav = String(card.id);
    fav.setAttribute("aria-pressed", String(isFavorite(card.id)));
    fav.setAttribute("aria-label", (isFavorite(card.id) ? "取消收藏 " : "收藏 ") + card.name);
    foot.appendChild(fav);
    article.appendChild(foot);

    if (card.workCount > 0) {
      article.appendChild(node("p", "gacha-card-source", "作品内共 " + card.workCount + " 个角色 · 卡池顺序 #" + number(card.index + 1) + " / " + number(total)));
    }
    return article;
  }

  function createMiniCard(card) {
    var id = String(card.id);
    var owned = Number(save.cards[id] || 0);
    var btn = node("button", "gacha-mini tier-" + card.tierName + (owned ? "" : " is-unowned"));
    btn.type = "button";
    btn.dataset.gachaCard = id;
    btn.dataset.tier = card.tierName;
    btn.setAttribute("aria-label", "查看 " + card.tierName + " " + card.name + " 的卡片详情");
    var top = node("span", "gacha-mini-top");
    top.appendChild(node("span", "gacha-mini-tier", card.tierName));
    top.appendChild(node("span", "gacha-mini-id", "#" + padId(card.id)));
    btn.appendChild(top);
    var art = createArtBox(card, "gacha-mini-art", "", false);
    art.setAttribute("aria-hidden", "true");
    btn.appendChild(art);
    btn.appendChild(node("strong", "gacha-mini-name", card.name));
    btn.appendChild(node("span", "gacha-mini-work", card.workTitle));
    btn.appendChild(node("span", "gacha-mini-count", owned ? "×" + owned : "未收"));
    return btn;
  }

  function syncFavoriteButtons() {
    $$(".gacha-fav").forEach(function (button) {
      var id = button.dataset.gachaFav;
      var on = isFavorite(id);
      button.textContent = on ? "♥ 已收藏" : "♡ 收藏";
      button.setAttribute("aria-pressed", String(on));
      var card = data ? cardById(id) : null;
      button.setAttribute("aria-label", (on ? "取消收藏 " : "收藏 ") + (card ? card.name : "这张卡"));
    });
  }

  /* ---------------------------------------------------------------- tabs / views */

  function showOpenSubview(name) {
    if (els.packWrap) els.packWrap.hidden = name !== "pack";
    if (els.reveal) els.reveal.hidden = name !== "reveal";
    if (els.ten) els.ten.hidden = name !== "ten";
    if (els.openStage) els.openStage.dataset.subview = name;
  }

  function showTab(name) {
    if (["open", "binder", "favorites", "shop", "trophy"].indexOf(name) < 0) return;
    activeTab = name;
    $$("[data-gacha-tab]", els.tabs).forEach(function (tab) {
      var on = tab.dataset.gachaTab === name;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      tab.classList.toggle("is-active", on);
    });
    if (els.paneOpen) els.paneOpen.hidden = name !== "open";
    if (els.paneBinder) els.paneBinder.hidden = name !== "binder";
    if (els.paneFavorites) els.paneFavorites.hidden = name !== "favorites";
    if (els.paneShop) els.paneShop.hidden = name !== "shop";
    if (els.paneTrophy) els.paneTrophy.hidden = name !== "trophy";
    if (name !== "open") ensureData();
    if (name === "open") renderPackState();
    if (data) renderTab();
    else if (name === "trophy" && els.trophyCount) els.trophyCount.textContent = "加载中…";
    else if (name === "shop" && els.shopTimer) els.shopTimer.textContent = "加载卡池中…";
  }

  function onTabsKeydown(event) {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(event.key) < 0) return;
    var tabs = $$("[data-gacha-tab]", els.tabs);
    var at = tabs.indexOf(document.activeElement);
    if (at < 0) return;
    var next = event.key === "Home" ? 0 : (event.key === "End" ? tabs.length - 1 : (at + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length);
    event.preventDefault();
    showTab(tabs[next].dataset.gachaTab);
    tabs[next].focus();
  }

  /* ---------------------------------------------------------------- render */

  function renderTop() {
    var kind = currentKind();
    var count = packCount(kind.id);
    if (els.opened) els.opened.textContent = number(save.opened);
    if (els.packs) els.packs.textContent = number(count);
    if (els.packCount) els.packCount.textContent = "×" + number(count);
    if (els.collected) els.collected.textContent = number(save.order.length);
    if (els.total) els.total.textContent = number(total || 41899);
    if (els.favcount) els.favcount.textContent = number(save.fav.length);
    if (els.dupcount) els.dupcount.textContent = number(save.duplicates);
  }

  function formatCountdown(ms) {
    var seconds = Math.max(0, Math.ceil(ms / 1000));
    var mm = Math.floor(seconds / 60);
    var ss = seconds % 60;
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }

  function renderPackVisual() {
    if (!els.pack) return;
    var kind = currentKind();
    els.pack.dataset.kind = kind.id;
    els.pack.dataset.shelf = kind.shelf || "normal";
    els.pack.setAttribute("aria-label", packCount(kind.id) > 0 ? "点击开包，或向右拖动封口" : kind.name + "暂时没有，去卡包铺看看");
    var nameEl = $(".gacha-pack-name", els.pack);
    var shownName = kind.packLabel || kind.name;
    if (nameEl) nameEl.textContent = shownName;
    els.pack.classList.toggle("has-long-name", Array.from(shownName).length > 5);
    var sig = $(".gacha-pack-sigil i", els.pack);
    if (sig) sig.textContent = kind.sigil;
    if (els.packFoot && data) {
      els.packFoot.textContent = kind.id === "base" ? "41,899 CARDS · 1 CARD INSIDE" : number(kindCount(kind.id)) + " CARDS · " + kindTierSummary(kind);
    }
  }

  function renderPackState() {
    if (!els.pack) return;
    var kind = currentKind();
    var count = packCount(kind.id);
    var base = packCount("base");
    renderPackVisual();
    els.pack.disabled = !!opening || count <= 0;
    els.pack.setAttribute("aria-busy", String(!!opening));
    if (els.openTen) {
      els.openTen.hidden = save.opened === 0 || count < 10;
      els.openTen.disabled = !!opening || count < 10;
    }
    if (els.allOpen) {
      els.allOpen.hidden = save.opened === 0 || count <= 0;
      els.allOpen.disabled = !!opening || count <= 0;
    }
    if (els.tenNext) els.tenNext.disabled = !!opening || count < 10;
    if (els.next) {
      var label = els.next.querySelector("span");
      if (label) label.textContent = count > 0 ? "下一包" : "回到卡包";
    }
    var left = Math.max(0, REFILL_INTERVAL - (Date.now() - (save.lastRefill || Date.now())));
    if (els.packTimer) {
      if (kind.id === "base") els.packTimer.textContent = base >= PACK_CAP ? "基础包满了 · 每 2 分钟补 20 包" : "距下 20 包 " + formatCountdown(left) + " · 最多 100 包";
      else els.packTimer.textContent = "基础包补给 · " + (base >= PACK_CAP ? "已满" : formatCountdown(left));
    }
    if (els.packHint && data) {
      if (count <= 0) els.packHint.textContent = kind.id === "base" ? "基础包用完了，下一批 20 包还要 " + formatCountdown(left) + "。" : "这个卡包用完了，去卡包铺领新的。";
      else if (save.opened === 0) els.packHint.textContent = number(total) + " 张卡就位。点卡包或向右拖封口。";
      else els.packHint.textContent = kind.id === "base" ? "再点卡包，或直接全开。" : kind.name + " ×" + count + "，点卡包开一张。";
    }
    renderVow();
  }

  function renderVow() {
    if (!els.vowBtn) return;
    var vow = Math.max(0, Math.min(VOW_CAP, Number(save.vow) || 0));
    var full = vow >= VOW_CAP;
    if (els.vowCount) els.vowCount.textContent = vow + " / " + VOW_CAP;
    if (els.vowFill) els.vowFill.style.width = Math.round((vow / VOW_CAP) * 100) + "%";
    var bar = els.vowBtn ? els.vowBtn.parentElement.querySelector(".gacha-vow-bar") : null;
    if (bar) bar.setAttribute("aria-valuenow", String(vow));
    if (els.vow) els.vow.classList.toggle("is-ready", full && !opening);
    els.vowBtn.disabled = !!opening || !full;
    els.vowBtn.textContent = full ? "祈愿一抽 · 必得 SSR" : "还差 " + (VOW_CAP - vow) + " 包";
  }

  function refillTick() {
    var now = Date.now();
    var gained = false;
    if (!save.lastRefill) save.lastRefill = now;
    var base = packCount("base");
    if (base >= PACK_CAP) {
      save.lastRefill = now;
    } else {
      var elapsed = now - save.lastRefill;
      if (elapsed >= REFILL_INTERVAL) {
        var cycles = Math.floor(elapsed / REFILL_INTERVAL);
        var add = Math.min(PACK_CAP - base, cycles * REFILL_AMOUNT);
        if (add > 0) {
          setPackCount("base", base + add);
          save.lastRefill = packCount("base") >= PACK_CAP ? now : save.lastRefill + cycles * REFILL_INTERVAL;
          gained = true;
          persist();
        }
      }
    }
    ensureShelf(now);
    if (gained) renderTop();
    renderPackState();
    if (activeTab === "shop") updateShopTimer();
    if (activeTab === "trophy") refreshTrophyHeader();
  }

  /* ---------------------------------------------------------------- pack shelf */

  function shelfSlot(now) { return String(Math.floor(now / SHELF_INTERVAL)); }

  function rollShelf() {
    var offers = [];
    var used = {};
    for (var i = 0; i < 6; i += 1) {
      var roll = Math.random() * 50;
      var acc = 0;
      var cat = "normal";
      for (var c = 0; c < SHELF_WEIGHTS.length; c += 1) { acc += SHELF_WEIGHTS[c][0]; if (roll < acc) { cat = SHELF_WEIGHTS[c][1]; break; } }
      var pool = PACK_KINDS.filter(function (k) { return k.shelf === cat && !used[k.id]; });
      if (!pool.length) pool = PACK_KINDS.filter(function (k) { return !used[k.id]; });
      if (!pool.length) break;
      var kind = pool[Math.min(pool.length - 1, Math.floor(Math.random() * pool.length))];
      used[kind.id] = true;
      offers.push(kind.id);
    }
    return offers;
  }

  function ensureShelf(now) {
    var slot = shelfSlot(now || Date.now());
    if (!save.shelf || save.shelf.slot !== slot || !Array.isArray(save.shelf.offers) || save.shelf.offers.length !== 6) {
      save.shelf = freshShelf();
      save.shelf.slot = slot;
      save.shelf.offers = rollShelf();
      persist();
      if (activeTab === "shop" && data) renderShop();
    }
    return save.shelf;
  }

  function shopTick() {
    var shelf = ensureShelf();
    updateShopTimer(shelf);
  }

  function updateShopTimer(shelf) {
    if (!els.shopTimer) return;
    var left = SHELF_INTERVAL - (Date.now() % SHELF_INTERVAL);
    els.shopTimer.textContent = "下次换货 " + formatCountdown(left);
  }

  function createOfferCard(kind, index, claimed) {
    var card = node("article", "gacha-offer shelf-" + (kind.shelf || "normal") + (claimed ? " is-claimed" : ""));
    card.style.setProperty("--i", String(index));
    var glyph = node("span", "gacha-offer-glyph", kind.sigil);
    glyph.setAttribute("aria-hidden", "true");
    card.appendChild(glyph);
    card.appendChild(node("strong", "gacha-offer-name", kind.name));
    card.appendChild(node("span", "gacha-offer-meta", kindTierSummary(kind)));
    card.appendChild(node("span", "gacha-offer-note", kind.note));
    var actions = node("div", "gacha-offer-actions");
    var claim = node("button", "btn btn-pop gacha-claim", claimed ? "已领取" : "领取");
    claim.type = "button";
    claim.dataset.gachaClaim = String(index);
    claim.disabled = !!claimed || !!opening;
    actions.appendChild(claim);
    var count = packCount(kind.id);
    if (count > 0) {
      var use = node("button", "btn btn-outline gacha-use", "去开 ×" + number(count));
      use.type = "button";
      use.dataset.gachaUseKind = kind.id;
      use.disabled = !!opening;
      actions.appendChild(use);
    }
    card.appendChild(actions);
    return card;
  }

  function renderKindGrid() {
    if (!els.kindGrid) return;
    els.kindGrid.replaceChildren();
    PACK_KINDS.forEach(function (kind) {
      var count = packCount(kind.id);
      var button = node("button", "gacha-kind" + (count > 0 ? "" : " is-empty") + (save.currentPack === kind.id ? " is-current" : ""));
      button.type = "button";
      button.dataset.gachaPickKind = kind.id;
      button.disabled = count <= 0 || !!opening;
      button.setAttribute("aria-pressed", String(save.currentPack === kind.id));
      var top = node("span", "gacha-kind-top");
      top.appendChild(node("b", "gacha-kind-name", kind.name));
      top.appendChild(node("span", "gacha-kind-count", "×" + number(count)));
      button.appendChild(top);
      button.appendChild(node("span", "gacha-kind-range", kindTierSummary(kind)));
      button.appendChild(node("span", "gacha-kind-note", kind.note));
      els.kindGrid.appendChild(button);
    });
  }

  function renderShop() {
    if (!els.shopGrid || !data) return;
    var shelf = ensureShelf();
    updateShopTimer(shelf);
    els.shopGrid.replaceChildren();
    shelf.offers.forEach(function (id, index) {
      var kind = PACK_BY_ID[id];
      if (kind) els.shopGrid.appendChild(createOfferCard(kind, index, shelf.claimed.indexOf(index) >= 0));
    });
    renderKindGrid();
  }

  function syncShopClaimState() {
    if (activeTab !== "shop") return;
    renderShop();
  }

  function claimShelfOffer(index) {
    if (opening || !data) return;
    var shelf = ensureShelf();
    if (shelf.claimed.indexOf(index) >= 0) return;
    var kindId = shelf.offers[index];
    var kind = PACK_BY_ID[kindId];
    if (!kind) return;
    setPackCount(kindId, packCount(kindId) + 1);
    shelf.claimed.push(index);
    save.currentPack = kindId;
    var n = save.trophy.n;
    n.market = (Number(n.market) || 0) + 1;
    persist();
    renderTop();
    renderPackState();
    renderShop();
    checkTrophies();
  }

  function pickKind(kindId) {
    if (opening || !PACK_BY_ID[kindId] || packCount(kindId) <= 0) return;
    save.currentPack = kindId;
    persist();
    showOpenSubview("pack");
    resetTear();
    renderTop();
    renderPackState();
    showTab("open");
    if (els.pack) window.setTimeout(function () { els.pack.focus({ preventScroll: true }); }, 50);
  }

  var POOL_TIER_CACHE = null;

  function poolTierCounts() {
    if (POOL_TIER_CACHE) return POOL_TIER_CACHE;
    var counts = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    if (data) {
      for (var i = 0; i < total; i += 1) {
        var name = tierName(Number(cards.tier[i]) || 0);
        counts[name] = (counts[name] || 0) + 1;
      }
    }
    POOL_TIER_CACHE = counts;
    return counts;
  }

  function renderRarityButtons() {
    if (!els.rarityFilter) return;
    var counts = { all: 0, N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    save.order.forEach(function (id) {
      var card = cardById(id);
      if (card) counts[card.tierName] = (counts[card.tierName] || 0) + 1;
    });
    var pool = poolTierCounts();
    $$("[data-gacha-rarity]", els.rarityFilter).forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.gachaRarity === rarityFilter));
    });
    ["UR", "SSR", "SR", "R", "N"].forEach(function (t) {
      var countEl = $("#gacha-rarity-" + t);
      if (countEl) countEl.textContent = (counts[t] || 0) + "/" + number(pool[t] || 0);
    });
  }

  /* ---------------------------------------------------------------- binder: 按作品收 */

  var SETS = [];
  var setsBuilt = false;
  var SET_CELL_LIMIT = 12;
  var SET_GAP_LIMIT = 6;
  var setLimit = 8;
  var binderView = "cards";
  var setCheckTimer = 0;

  function buildSetIndex() {
    if (!data) return;
    if (setsBuilt) return;
    setsBuilt = true;
    var buckets = new Array(works.length);
    for (var i = 0; i < total; i += 1) {
      var wi = Number(cards.work[i]);
      if (!buckets[wi]) buckets[wi] = [];
      buckets[wi].push(i);
    }
    SETS = [];
    for (var w = 0; w < works.length; w += 1) {
      var list = buckets[w];
      if (!list || !list.length) continue;
      var work = works[w] || [0, "无名作品", 0, 0];
      SETS.push({
        wi: w,
        title: String(work[1] || "无名作品"),
        media: media[String(work[2])] || "",
        year: work[3] || "",
        total: list.length,
        indices: list,
        owned: 0
      });
    }
    SETS.forEach(function (set) { set.owned = setOwned(set); });
    /* 已集齐的最先，然后离集齐近的，再然后套小的 */
    SETS.sort(function (a, b) {
      var aDone = a.owned >= a.total;
      var bDone = b.owned >= b.total;
      if (aDone !== bDone) return aDone ? -1 : 1;
      var aGap = a.total - a.owned;
      var bGap = b.total - b.owned;
      if (aGap !== bGap) return aGap - bGap;
      if (a.total !== b.total) return a.total - b.total;
      return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
    });
  }

  function setOwned(set) {
    var n = 0;
    for (var i = 0; i < set.indices.length; i += 1) {
      if (save.cards[String(cards.id[set.indices[i]])]) n += 1;
    }
    return n;
  }

  function renderSets() {
    var wrap = els.setList;
    if (!wrap || !data) return;
    buildSetIndex();
    wrap.replaceChildren();
    /* 只列收着的作品：一张都没收到的套不占地方 */
    SETS.forEach(function (set) { set.owned = setOwned(set); });
    var pool = SETS.filter(function (set) { return set.owned > 0; });
    var query = String(binderQuery || "").trim().toLowerCase();
    if (query) {
      pool = pool.filter(function (set) {
        return String(set.title).toLowerCase().indexOf(query) >= 0 ||
          String(set.media || "").toLowerCase().indexOf(query) >= 0;
      });
    }
    if (binderOnlyNew) pool = pool.filter(function (set) { return set.owned < set.total; });
    if (!pool.length) {
      wrap.appendChild(node("p", "gacha-empty",
        query ? "没搜到这个作品。" : (binderOnlyNew ? "都集齐了，厉害。" : "还没收着卡的作品，先去开一包。")));
    }
    var shown = pool.slice(0, setLimit);
    shown.forEach(function (set) { wrap.appendChild(createSetBlock(set)); });
    var doneCount = 0;
    SETS.forEach(function (set) { if (set.owned >= set.total) doneCount += 1; });
    if (els.setMore) {
      var remain = pool.length - shown.length;
      els.setMore.hidden = remain <= 0;
      els.setMore.textContent = remain > 0 ? "多看一些（还有 " + number(remain) + " 套）" : "";
    }
    if (els.binderCount) {
      els.binderCount.textContent = (query ? "找到 " + number(pool.length) + " 套" : "收着 " + number(pool.length) + " 套") +
        " · 集齐 " + number(doneCount) + " 套 · 卡 " + number(save.order.length) + " / " + number(total);
    }
  }

  function createSetBlock(set) {
    var done = set.owned >= set.total;
    var block = node("article", "gacha-set" + (done ? " is-done" : ""));
    block.dataset.work = String(set.wi);

    var head = node("header", "gacha-set-head");
    var title = node("div", "gacha-set-title");
    title.appendChild(node("strong", null, set.title));
    var meta = [set.media, set.year].filter(Boolean).join(" · ");
    if (meta) title.appendChild(node("span", "gacha-set-meta", meta));
    head.appendChild(title);

    var side = node("div", "gacha-set-side");
    var rate = node("span", "gacha-set-rate");
    rate.appendChild(node("b", null, String(set.owned)));
    rate.appendChild(document.createTextNode(" / " + set.total));
    side.appendChild(rate);
    if (done) side.appendChild(node("span", "gacha-set-stamp", "集齐了"));
    head.appendChild(side);
    block.appendChild(head);

    var bar = node("span", "gacha-set-bar");
    var fill = node("i");
    fill.style.width = (set.total ? (set.owned / set.total) * 100 : 0).toFixed(2) + "%";
    bar.appendChild(fill);
    block.appendChild(bar);

    var row = node("div", "gacha-set-cells");
    var ownedList = [];
    var gapList = [];
    set.indices.forEach(function (index) {
      var card = cardOfIndex(index);
      if (!card) return;
      if (save.cards[String(card.id)]) ownedList.push(card);
      else gapList.push(card);
    });
    ownedList.slice(0, SET_CELL_LIMIT).forEach(function (card) {
      var mini = node("button", "gacha-set-cell is-owned tier-" + card.tierName);
      mini.type = "button";
      mini.dataset.gachaCard = String(card.id);
      mini.setAttribute("aria-label", "查看 " + card.name);
      var art = createArtBox(card, "gacha-set-art", "", false);
      art.setAttribute("aria-hidden", "true");
      mini.appendChild(art);
      mini.appendChild(node("span", "gacha-set-name", card.name));
      row.appendChild(mini);
    });
    var gapRoom = Math.max(0, SET_CELL_LIMIT - Math.min(ownedList.length, SET_CELL_LIMIT));
    var shownGap = gapList.slice(0, Math.min(SET_GAP_LIMIT, gapRoom));
    shownGap.forEach(function (card) {
      var gap = node("span", "gacha-set-cell is-gap");
      gap.appendChild(node("span", "gacha-set-q", "?"));
      gap.appendChild(node("span", "gacha-set-name", "NO." + padId(card.id)));
      row.appendChild(gap);
    });
    var restGap = gapList.length - shownGap.length;
    var restOwned = ownedList.length - Math.min(ownedList.length, SET_CELL_LIMIT);
    var rest = restGap + restOwned;
    if (rest > 0) row.appendChild(node("span", "gacha-set-cell is-more", "+" + rest));
    block.appendChild(row);

    return block;
  }

  function queueSetCheck() {
    if (!data) return;
    window.clearTimeout(setCheckTimer);
    setCheckTimer = window.setTimeout(checkSets, 460);
  }

  function checkSets() {
    if (!data) return;
    buildSetIndex();
    var hits = [];
    SETS.forEach(function (set) {
      set.owned = setOwned(set);
      if (set.owned >= set.total && !save.setDone[String(set.wi)]) {
        save.setDone[String(set.wi)] = 1;
        hits.push(set);
      }
    });
    if (!hits.length) return;
    setPackCount("base", Math.min(PACK_CAP, packCount("base") + hits.length));
    persist();
    renderAll();
    flashSetDone(hits[0], hits.length);
  }

  /* 重复卡换包：攒够 5 张重复换 1 包 */
  var DUP_PER_PACK = 5;

  function dupBank() {
    return Math.max(0, (Number(save.duplicates) || 0) - (Number(save.dupUsed) || 0));
  }

  function renderTrade() {
    var button = els.trade;
    if (!button) return;
    var bank = dupBank();
    var packs = Math.floor(bank / DUP_PER_PACK);
    button.hidden = false;
    if (packs > 0) {
      button.disabled = false;
      button.dataset.ready = "1";
      button.textContent = "重复 " + number(bank) + " 张 · 换 " + packs + " 包";
    } else {
      button.disabled = true;
      button.dataset.ready = "0";
      button.textContent = "重复 " + number(bank) + " / " + DUP_PER_PACK + " 张换 1 包";
    }
  }

  function tradeDuplicates() {
    var bank = dupBank();
    var packs = Math.floor(bank / DUP_PER_PACK);
    if (packs <= 0) return;
    save.dupUsed = (Number(save.dupUsed) || 0) + packs * DUP_PER_PACK;
    setPackCount("base", Math.min(PACK_CAP, packCount("base") + packs));
    persist();
    renderAll();
    if (els.trade) {
      els.trade.textContent = "换到 " + packs + " 包";
      els.trade.classList.remove("is-pop");
      void els.trade.offsetWidth;
      els.trade.classList.add("is-pop");
      window.setTimeout(function () { renderTrade(); }, 1100);
    }
    if (window.QishSfx && typeof window.QishSfx.stamp === "function") window.QishSfx.stamp();
  }

  /* 详情里的「这一套还差几张」，点一下跳去集邮册 */
  function setNoteFor(card) {
    if (!data || !card) return null;
    buildSetIndex();
    var set = null;
    for (var i = 0; i < SETS.length; i += 1) {
      if (SETS[i].wi === card.workIndex) { set = SETS[i]; break; }
    }
    if (!set) return null;
    set.owned = setOwned(set);
    var box = node("div", "gacha-set-note");
    var line = node("div", "gacha-set-note-line");
    line.appendChild(node("span", "gacha-set-note-kicker", "这一套"));
    line.appendChild(node("span", "gacha-set-note-name", set.title));
    box.appendChild(line);
    var bar = node("span", "gacha-set-bar");
    var fill = node("i");
    fill.style.width = (set.total ? (set.owned / set.total) * 100 : 0).toFixed(2) + "%";
    bar.appendChild(fill);
    box.appendChild(bar);
    var foot = node("div", "gacha-set-note-foot");
    foot.appendChild(node("span", "gacha-set-note-rate", set.owned + " / " + set.total + (set.owned >= set.total ? " · 已集齐" : " · 还差 " + (set.total - set.owned) + " 张")));
    var go = node("button", "gacha-set-note-go", "看这一套");
    go.type = "button";
    go.dataset.gachaGoSet = String(set.wi);
    foot.appendChild(go);
    box.appendChild(foot);
    return box;
  }

  function openSetOf(wi) {
    closeDetail();
    var at = -1;
    for (var i = 0; i < SETS.length; i += 1) {
      if (SETS[i].wi === Number(wi)) { at = i; break; }
    }
    if (at > 0) {
      var picked = SETS.splice(at, 1)[0];
      SETS.unshift(picked);
    } else if (at === 0) {
      var first = SETS.shift();
      SETS.unshift(first);
    }
    setLimit = Math.max(setLimit, 8);
    showTab("binder");
    binderView = "sets";
    syncViewButtons();
    if (els.rarityFilter) els.rarityFilter.hidden = true;
    renderBinder();
    window.setTimeout(function () {
      var target = document.querySelector('.gacha-set[data-work="' + wi + '"]');
      if (!target) return;
      target.classList.add("is-flash");
      target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" });
      window.setTimeout(function () { target.classList.remove("is-flash"); }, 1600);
    }, 220);
  }

  function flashSetDone(set, gain) {
    var box = els.setDone;
    if (!box) return;
    box.replaceChildren();
    box.appendChild(node("span", "gacha-set-done-kicker", "集齐一套"));
    box.appendChild(node("strong", null, set.title));
    box.appendChild(node("span", "gacha-set-done-note", "白送 " + gain + " 包"));
    box.classList.remove("is-on");
    void box.offsetWidth;
    box.classList.add("is-on");
    if (!reduceMotion() && window.SakugaFX && typeof window.SakugaFX.kira === "function") {
      try { window.SakugaFX.kira(box); } catch (error) { /* fx 挂了不影响 */ }
    }
    if (window.QishSfx && typeof window.QishSfx.stamp === "function") window.QishSfx.stamp();
    window.setTimeout(function () { box.classList.remove("is-on"); }, 2600);
  }

  /* ---------------------------------------------------------------- 图鉴搜索 / 排序 */

  var searchRows = null;
  var allIdCache = null;
  var binderQuery = "";
  var binderSort = "new";
  var binderOnlyNew = false;
  var SEARCH_CAP = 600;

  function buildSearchRows() {
    if (searchRows || !data) return searchRows;
    var rows = new Array(total);
    for (var i = 0; i < total; i += 1) {
      var work = works[Number(cards.work[i])] || [0, "", 0, 0];
      rows[i] = {
        i: i,
        id: String(cards.id[i]),
        name: String(cards.name[i] || "").toLowerCase(),
        ja: String(cards.ja[i] || "").toLowerCase(),
        work: String(work[1] || "").toLowerCase()
      };
    }
    searchRows = rows;
    return searchRows;
  }

  function searchHits(query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return null;
    var rows = buildSearchRows();
    if (!rows) return null;
    var digits = /^#?\d{2,6}$/.test(q) ? q.replace("#", "") : "";
    var out = [];
    for (var i = 0; i < rows.length; i += 1) {
      var r = rows[i];
      if (digits && (r.id === digits || r.id.indexOf(digits) === 0)) { out.push(r.i); continue; }
      if (r.name.indexOf(q) >= 0 || r.ja.indexOf(q) >= 0 || r.work.indexOf(q) >= 0) {
        out.push(r.i);
        if (out.length >= SEARCH_CAP) break;
      }
    }
    out.sort(function (a, b) {
      var ao = save.cards[String(cards.id[a])] ? 1 : 0;
      var bo = save.cards[String(cards.id[b])] ? 1 : 0;
      if (ao !== bo) return bo - ao;
      return (Number(cards.tier[b]) || 0) - (Number(cards.tier[a]) || 0);
    });
    return out;
  }

  function idsBySort(list) {
    var ids = list.slice();
    if (binderSort === "tier") {
      ids.sort(function (a, b) {
        var ca = cardById(a);
        var cb = cardById(b);
        var d = (cb ? cb.tier : 0) - (ca ? ca.tier : 0);
        return d !== 0 ? d : String(b).localeCompare(String(a));
      });
    } else {
      ids.reverse();
    }
    return ids;
  }

  function allIdsByTier() {
    if (allIdCache) return allIdCache;
    var list = new Array(total);
    for (var i = 0; i < total; i += 1) list[i] = i;
    list.sort(function (a, b) {
      var d = (Number(cards.tier[b]) || 0) - (Number(cards.tier[a]) || 0);
      return d !== 0 ? d : a - b;
    });
    allIdCache = list.map(function (i) { return String(cards.id[i]); });
    return allIdCache;
  }

  function syncViewButtons() {
    $$("[data-gacha-view]").forEach(function (button) {
      var on = button.dataset.gachaView === binderView;
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("is-active", on);
    });
  }

  function setBinderView(view) {
    binderView = view === "sets" ? "sets" : "cards";
    syncViewButtons();
    if (els.rarityFilter) els.rarityFilter.hidden = binderView === "sets";
    renderBinder();
  }

  function renderBinder() {
    if (!data) return;
    /* 两栏都留着筛选：搜索只管这一栏（单张搜卡、按作品搜作品名） */
    if (els.binderTools) els.binderTools.hidden = false;
    if (els.sortBtn) els.sortBtn.hidden = binderView === "sets";
    /* 按作品收只列收着的作品，「只看未收」在这里没意义，收起来 */
    if (els.unownedBtn) els.unownedBtn.hidden = binderView === "sets";
    if (binderView === "sets") {
      if (els.binderGrid) els.binderGrid.hidden = true;
      if (els.binderEmpty) els.binderEmpty.hidden = true;
      if (els.binderMore) els.binderMore.hidden = true;
      if (els.rarityFilter) els.rarityFilter.hidden = true;
      if (els.setList) els.setList.hidden = false;
      renderSets();
      return;
    }
    if (els.rarityFilter) els.rarityFilter.hidden = false;
    if (els.setList) els.setList.hidden = true;
    if (els.setMore) els.setMore.hidden = true;
    if (!els.binderGrid) return;
    els.binderGrid.hidden = false;

    var hits = searchHits(binderQuery);
    var ids = hits
      ? hits.map(function (i) { return String(cards.id[i]); })
      : (binderOnlyNew ? allIdsByTier().slice() : idsBySort(save.order.slice()));
    if (rarityFilter !== "all") ids = ids.filter(function (id) { var c = cardById(id); return c && c.tierName === rarityFilter; });
    if (binderOnlyNew) ids = ids.filter(function (id) { return !save.cards[id]; });
    var ownedHits = 0;
    for (var h = 0; h < ids.length; h += 1) { if (save.cards[ids[h]]) ownedHits += 1; }
    var shown = ids.slice(0, binderLimit);
    els.binderGrid.replaceChildren();
    shown.forEach(function (id) {
      var card = cardById(id);
      if (card) els.binderGrid.appendChild(createMiniCard(card));
    });
    renderRarityButtons();
    if (els.binderCount) {
      if (binderOnlyNew) {
        els.binderCount.textContent = hits
          ? "没收到 " + number(ids.length) + " 张"
          : "还差 " + number(ids.length) + " 张";
      } else if (hits) {
        els.binderCount.textContent = "找到 " + number(hits.length) + (hits.length >= SEARCH_CAP ? "+" : "") +
          " 张 · 收了 " + number(ownedHits) + " 张";
      } else {
        els.binderCount.textContent = "已收集 " + number(save.order.length) + " / " + number(total) +
          (rarityFilter === "all" ? "" : " · " + rarityFilter + " " + number(ids.length) + " 张");
      }
    }
    if (els.binderEmpty) {
      els.binderEmpty.hidden = ids.length > 0;
      if (binderOnlyNew) els.binderEmpty.textContent = "这一档都收到了。";
      else if (hits) els.binderEmpty.textContent = "没搜到这个。换个词，或者输入编号。";
      else els.binderEmpty.textContent = rarityFilter === "all" ? "还没有卡，先去开一包。" : "这档还空着，换一档或去开包。";
    }
    if (els.binderMore) {
      var remain = ids.length - shown.length;
      els.binderMore.hidden = remain <= 0;
      els.binderMore.textContent = remain > 0 ? "多看一些（还有 " + number(remain) + " 张）" : "";
    }
  }

  function renderFavorites() {
    if (!els.favGrid || !data) return;
    var ids = save.fav.slice().reverse().filter(function (id) { return !!save.cards[id]; });
    els.favGrid.replaceChildren();
    ids.forEach(function (id) {
      var card = cardById(id);
      if (card) els.favGrid.appendChild(createMiniCard(card));
    });
    if (els.favCount) els.favCount.textContent = "收藏 " + number(ids.length) + " 张";
    if (els.favEmpty) els.favEmpty.hidden = ids.length > 0;
  }

  /* ---------------------------------------------------------------- achievements / trophies */

  var TROPHY_TRACKS_CACHE = null;
  var trophyQueue = [];
  var trophyBusy = false;

  function fitSteps(steps, max) {
    var top = steps[steps.length - 1][0];
    if (top <= max) return steps.map(function (step) { return [step[0], step[1]]; });
    return steps.map(function (step) { return [Math.max(1, Math.round(step[0] * max / top)), step[1]]; });
  }

  function trophyTracks() {
    if (TROPHY_TRACKS_CACHE) return TROPHY_TRACKS_CACHE;
    var tracks = [
      { id: "open", name: "开包", steps: [[50, 0], [300, 1], [1000, 2], [2500, 3], [3600, 4]], goal: function (n) { return "开启 " + n + " 包"; }, value: function (s) { return s.opened; } },
      { id: "cards", name: "收藏", steps: [[50, 0], [300, 1], [1000, 2], [2500, 3], [3600, 4]], goal: function (n) { return "拥有 " + n + " 张卡"; }, value: function (s) { return s.cards; } },
      { id: "r", name: "R", steps: [[10, 0], [100, 1], [300, 2], [800, 3], [1200, 4]], goal: function (n) { return "拥有 " + n + " 张 R"; }, value: function (s) { return s.tiers[1]; } },
      { id: "sr", name: "SR", steps: [[1, 0], [20, 1], [80, 2], [250, 3], [350, 4]], goal: function (n) { return "拥有 " + n + " 张 SR"; }, value: function (s) { return s.tiers[2]; } },
      { id: "ssr", name: "SSR", steps: [[1, 1], [5, 2], [15, 3], [25, 4]], goal: function (n) { return "拥有 " + n + " 张 SSR"; }, value: function (s) { return s.tiers[3]; } },
      { id: "ur", name: "UR", steps: [[1, 2], [3, 3], [6, 4]], goal: function (n) { return "拥有 " + n + " 张 UR"; }, value: function (s) { return s.tiers[4]; } },
      { id: "rainbow", name: "全家福", steps: [[5, 2]], goal: function (n) { return "集齐 " + n + " 种稀有度"; }, value: function (s) { return s.rainbow; } },
      { id: "places", name: "环游", steps: [[20, 0], [40, 1], [55, 2], [63, 3], [66, 4]], goal: function (n) { return "收集 " + n + " 部作品的角色"; }, value: function (s) { return s.places; } },
      { id: "home", name: "同好会", steps: [[30, 0], [100, 1], [250, 2], [450, 3], [500, 4]], goal: function (n) { return "同一部作品收集 " + n + " 个角色"; }, value: function (s) { return s.home; } },
      { id: "done", name: "全收集", steps: [[1, 0], [5, 0], [20, 1], [50, 1], [100, 2], [500, 2], [1000, 3], [2000, 3], [2728, 4]], goal: function (n) { return "集齐 " + n + " 部作品的全部角色"; }, value: function (s) { return s.done; } },
      { id: "eras", name: "穿越", steps: [[10, 0], [50, 1], [150, 2], [350, 3], [480, 4]], goal: function (n) { return "五个年代各收集 " + n + " 个角色"; }, value: function (s) { return s.eraMin; } },
      { id: "old", name: "怀旧", steps: [[10, 0], [50, 1], [150, 2], [400, 3], [480, 4]], goal: function (n) { return "收集 " + n + " 个 1990 年以前作品的角色"; }, value: function (s) { return s.old; } },
      { id: "now", name: "新番", steps: [[10, 0], [40, 1], [120, 2], [300, 3], [350, 4]], goal: function (n) { return "收集 " + n + " 个 2020 年以后作品的角色"; }, value: function (s) { return s.now; } },
      { id: "roles", name: "编年", steps: fitSteps([[40, 0], [80, 1], [110, 2], [135, 3], [145, 4]], 63), goal: function (n) { return "收集 " + n + " 个不同年份作品的角色"; }, value: function (s) { return s.roles; } },
      { id: "fav", name: "心头好", steps: [[5, 0], [20, 1], [50, 2], [100, 3], [120, 4]], goal: function (n) { return "收藏 " + n + " 张卡"; }, value: function (s) { return s.fav; } },
      { id: "kinds", name: "尝鲜", steps: fitSteps([[3, 0], [10, 1], [25, 2], [40, 3], [55, 4]], PACK_KINDS.length), goal: function (n) { return "开过 " + n + " 种卡包"; }, value: function (s) { return s.kinds; } },
      { id: "ten", name: "豪气", steps: [[1, 1], [5, 2], [20, 3], [30, 4]], goal: function (n) { return "开启 " + n + " 次十连"; }, value: function (s) { return s.ten; } },
      { id: "gold", name: "淘金", steps: [[1, 0], [5, 1], [15, 2], [30, 3], [36, 4]], goal: function (n) { return "开启 " + n + " 个黄金包"; }, value: function (s) { return s.gold; } },
      { id: "blue", name: "识货", steps: [[3, 0], [15, 1], [50, 2], [120, 3], [150, 4]], goal: function (n) { return "开启 " + n + " 个稀有类卡包"; }, value: function (s) { return s.blue; } },
      { id: "market", name: "常客", steps: [[10, 0], [40, 1], [100, 2], [250, 3], [300, 4]], goal: function (n) { return "在卡包铺领取 " + n + " 包"; }, value: function (s) { return s.market; } },
      { id: "night", name: "夜猫子", steps: [[1, 1], [20, 2], [60, 3], [90, 4]], goal: function (n) { return "在凌晨 0–5 点开启 " + n + " 包"; }, value: function (s) { return s.night; } },
      { id: "dawn", name: "早起", steps: [[1, 1], [20, 2], [60, 3], [90, 4]], goal: function (n) { return "在清晨 5–8 点开启 " + n + " 包"; }, value: function (s) { return s.dawn; } },
      { id: "streak", name: "常来", steps: [[2, 0], [4, 1], [7, 2], [14, 3], [20, 4]], goal: function (n) { return "连续 " + n + " 天开包"; }, value: function (s) { return s.streak; } },
      { id: "hot", name: "欧气", steps: [[3, 0], [5, 1], [7, 2], [9, 3], [10, 4]], goal: function (n) { return "连续 " + n + " 包都开出 R 以上"; }, value: function (s) { return s.hot; } },
      { id: "twin", name: "双喜", steps: [[1, 1], [5, 2], [15, 3], [24, 4]], goal: function (n) { return n + " 次十连开出 2 张以上 SR"; }, value: function (s) { return s.twin; } }
    ];
    var maxTotal = tracks.reduce(function (sum, track) { return sum + track.steps.length; }, 0);
    tracks.push({ id: "total", name: "奖杯", total: true, steps: fitSteps([[20, 0], [50, 1], [90, 2], [140, 3], [190, 4]], maxTotal), goal: function (n) { return "获得 " + n + " 个奖杯"; } });
    TROPHY_TRACKS_CACHE = tracks;
    return tracks;
  }

  function dayKey(date) {
    date = date || new Date();
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function yesterdayKey() {
    var date = new Date();
    date.setDate(date.getDate() - 1);
    return dayKey(date);
  }

  function trophyStats() {
    var s = { opened: save.opened, cards: save.order.length, tiers: [0, 0, 0, 0, 0], fav: save.fav.length, kinds: save.trophy.kinds.length, old: 0, now: 0, places: 0, home: 0, eraMin: 0, done: 0, roles: 0 };
    var byWork = {};
    var years = {};
    var eras = [0, 0, 0, 0, 0];
    save.order.forEach(function (id) {
      var c = cardById(id);
      if (!c) return;
      s.tiers[c.tier] += 1;
      byWork[c.workIndex] = (byWork[c.workIndex] || 0) + 1;
      var y = Number(c.workYear) || 0;
      if (y > 0) {
        years[y] = true;
        if (y < 1990) s.old += 1;
        if (y >= 2020) s.now += 1;
      }
      var era = y > 0 && y < 1990 ? 0 : y >= 1990 && y < 2000 ? 1 : y >= 2000 && y < 2010 ? 2 : y >= 2010 && y < 2020 ? 3 : y >= 2020 ? 4 : -1;
      if (era >= 0) eras[era] += 1;
    });
    s.rainbow = s.tiers.filter(function (n) { return n > 0; }).length;
    s.places = Object.keys(byWork).length;
    s.home = Object.keys(byWork).reduce(function (max, wi) { return Math.max(max, byWork[wi]); }, 0);
    s.eraMin = Math.min.apply(null, eras);
    s.roles = Object.keys(years).length;
    Object.keys(byWork).forEach(function (wi) { if (byWork[wi] >= (workCounts[wi] || 0)) s.done += 1; });
    var n = save.trophy.n || {};
    s.ten = Number(n.ten) || 0; s.gold = Number(n.gold) || 0; s.blue = Number(n.blue) || 0;
    s.market = Number(n.market) || 0; s.night = Number(n.night) || 0; s.dawn = Number(n.dawn) || 0;
    s.streak = Number(n.streakMax) || 0; s.hot = Number(n.hotMax) || 0; s.twin = Number(n.twin) || 0;
    return s;
  }

  function stateFromTrack(track, value) {
    var reached = 0;
    for (var i = 0; i < track.steps.length; i += 1) if (value >= track.steps[i][0]) reached = i + 1;
    var next = reached < track.steps.length ? track.steps[reached][0] : null;
    var prev = reached > 0 ? track.steps[reached - 1][0] : 0;
    var ratio = next == null ? 1 : Math.max(0, Math.min(1, (value - prev) / Math.max(1, next - prev)));
    return { id: track.id, name: track.name, steps: track.steps, goal: track.goal, value: value, reached: reached, next: next, ratio: ratio };
  }

  function trophyStates() {
    var stats = trophyStats();
    var tracks = trophyTracks();
    var states = [];
    var earned = 0;
    tracks.forEach(function (track) {
      if (track.total) return;
      var state = stateFromTrack(track, track.value(stats));
      earned += state.reached;
      states.push(state);
    });
    var totalTrack = tracks[tracks.length - 1];
    states.push(stateFromTrack(totalTrack, earned));
    return states;
  }

  function refreshTrophyHeader() {
    if (!els.trophyCount || !data) return;
    var states = trophyStates();
    var got = states.reduce(function (sum, s) { return sum + s.reached; }, 0);
    var max = states.reduce(function (sum, s) { return sum + s.steps.length; }, 0);
    els.trophyCount.textContent = "已达成 " + got + " / " + max;
  }

  function renderTrophies() {
    if (!els.trophyGrid || !data) return;
    var states = trophyStates();
    els.trophyGrid.replaceChildren();
    var got = 0;
    var max = 0;
    states.forEach(function (state, index) {
      got += state.reached;
      max += state.steps.length;
      var row = node("article", "gacha-trophy-row" + (state.reached >= state.steps.length ? " is-done" : "") + (state.reached > 0 ? " has-progress" : ""));
      row.style.setProperty("--i", String(Math.min(index, 12)));
      var grade = state.reached > 0 ? state.steps[state.reached - 1][1] : 0;
      var medal = node("span", "gacha-trophy-medal grade-" + grade, "杯");
      medal.setAttribute("aria-hidden", "true");
      row.appendChild(medal);
      var main = node("div", "gacha-trophy-main");
      var head = node("div", "gacha-trophy-head");
      head.appendChild(node("b", "gacha-trophy-name", state.name));
      var pips = node("span", "gacha-trophy-pips");
      state.steps.forEach(function (step, k) { pips.appendChild(node("i", k < state.reached ? "is-on" : "")); });
      head.appendChild(pips);
      main.appendChild(head);
      var nextGoal = state.next == null ? state.steps[state.steps.length - 1][0] : state.next;
      main.appendChild(node("p", "gacha-trophy-goal", state.next == null ? "已全部达成：" + state.goal(nextGoal) : state.goal(nextGoal)));
      var bar = node("div", "gacha-trophy-bar");
      var fill = node("i");
      fill.style.width = Math.round(state.ratio * 100) + "%";
      bar.appendChild(fill);
      main.appendChild(bar);
      row.appendChild(main);
      row.appendChild(node("span", "gacha-trophy-count", state.reached + "/" + state.steps.length));
      els.trophyGrid.appendChild(row);
    });
    if (els.trophyCount) els.trophyCount.textContent = "已达成 " + got + " / " + max;
  }

  function recordPackOpen(kindId, cards, isTen) {
    var t = save.trophy;
    var n = t.n;
    save.vow = Math.min(VOW_CAP, (Number(save.vow) || 0) + cards.length);
    var kind = PACK_BY_ID[kindId] || PACK_BY_ID.base;
    if (t.kinds.indexOf(kindId) < 0) t.kinds.push(kindId);
    if (kind.id === "gold") n.gold = (Number(n.gold) || 0) + 1;
    if (kind.shelf === "blue") n.blue = (Number(n.blue) || 0) + 1;
    if (isTen) n.ten = (Number(n.ten) || 0) + 1;
    var hour = new Date().getHours();
    cards.forEach(function (card) {
      if (hour < 5) n.night = (Number(n.night) || 0) + 1;
      else if (hour < 8) n.dawn = (Number(n.dawn) || 0) + 1;
      if (card.tier >= 1) { t.hot = (Number(t.hot) || 0) + 1; n.hotMax = Math.max(Number(n.hotMax) || 0, t.hot); }
      else t.hot = 0;
    });
    if (isTen && cards.filter(function (card) { return card.tier >= 2; }).length >= 2) n.twin = (Number(n.twin) || 0) + 1;
    var today = dayKey();
    if (t.day !== today) {
      t.streak = t.day === yesterdayKey() ? (Number(t.streak) || 0) + 1 : 1;
      t.day = today;
      n.streakMax = Math.max(Number(n.streakMax) || 0, t.streak);
    }
  }

  function nextTrophyToast() {
    if (!els.trophyStack) { trophyBusy = false; return; }
    if (!trophyQueue.length) { trophyBusy = false; return; }
    trophyBusy = true;
    var item = trophyQueue.shift();
    var toast = node("div", "gacha-trophy-toast grade-" + item.grade);
    var medal = node("span", "gacha-trophy-toast-medal", "杯");
    medal.setAttribute("aria-hidden", "true");
    toast.appendChild(medal);
    var text = node("span", "gacha-trophy-toast-text");
    text.appendChild(node("b", "", "成就解锁 · " + item.name));
    text.appendChild(node("small", "", item.goal));
    toast.appendChild(text);
    els.trophyStack.appendChild(toast);
    window.requestAnimationFrame(function () { toast.classList.add("is-in"); });
    window.setTimeout(function () {
      toast.classList.remove("is-in");
      toast.classList.add("is-out");
      window.setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); nextTrophyToast(); }, 340);
    }, 2200);
  }

  function queueTrophies(items) {
    items.forEach(function (item) { trophyQueue.push(item); });
    if (!trophyBusy) nextTrophyToast();
  }

  function checkTrophies(silent) {
    if (!data || !save.trophy) return;
    var states = trophyStates();
    var raised = [];
    states.forEach(function (state) {
      var seen = Number(save.trophy.seen[state.id] || 0);
      if (state.reached > seen) {
        if (!silent) {
          for (var k = seen; k < state.reached; k += 1) {
            raised.push({ id: state.id, name: state.name, goal: state.goal(state.steps[k][0]), grade: state.steps[k][1] });
          }
        }
        save.trophy.seen[state.id] = state.reached;
      }
    });
    save.trophy.initialized = true;
    persist();
    if (raised.length) queueTrophies(raised);
    if (activeTab === "trophy") renderTrophies();
    else refreshTrophyHeader();
  }

  function renderTab() {
    if (!data) return;
    renderTop();
    if (activeTab === "binder") renderBinder();
    else if (activeTab === "favorites") renderFavorites();
    else if (activeTab === "shop") renderShop();
    else if (activeTab === "trophy") renderTrophies();
  }

  function renderAll() {
    renderTop();
    renderPackState();
    if (!data) return;
    if (activeTab === "binder") renderBinder();
    else if (activeTab === "favorites") renderFavorites();
    else if (activeTab === "shop") renderShop();
    else if (activeTab === "trophy") renderTrophies();
    else refreshTrophyHeader();
    syncFavoriteButtons();
    renderTrade();
    queueSetCheck();
  }

  /* ---------------------------------------------------------------- opening FX */

  var revealTimer = 0;
  var tenTimer = 0;

  /* UR / SSR 的全屏冲击层：一片白闪 + 速度线 + 巨大稀有度 + 拟声词 + 扩散环。
     挂在 body 上，免得被抽卡面板的 overflow 裁掉。 */
  var blastBox = null;
  var blastTimer = 0;
  var shakeTimer = 0;

  function ensureBlast() {
    if (blastBox && blastBox.isConnected) return blastBox;
    blastBox = node("div", "gacha-blast");
    blastBox.id = "gacha-blast";
    blastBox.setAttribute("aria-hidden", "true");
    blastBox.innerHTML =
      '<span class="blast-flash"></span>' +
      '<span class="blast-lines"></span>' +
      '<span class="blast-ring"></span>' +
      '<span class="blast-tier"></span>' +
      '<span class="blast-sfx"></span>';
    document.body.appendChild(blastBox);
    return blastBox;
  }

  function blast(tier) {
    if (reduceMotion()) return;
    if (tier !== "UR" && tier !== "SSR") return;
    var box = ensureBlast();
    box.dataset.tier = tier;
    var tierEl = box.querySelector(".blast-tier");
    var sfxEl = box.querySelector(".blast-sfx");
    if (tierEl) tierEl.textContent = tier;
    if (sfxEl) sfxEl.textContent = tier === "UR" ? "ドン!" : "バン!";
    box.classList.remove("is-on");
    void box.offsetWidth;
    box.classList.add("is-on");
    if (window.QishSfx) {
      try {
        QishSfx.stamp();
        if (tier === "UR") QishSfx.chime();
      } catch (error) { /* 音效开关关掉时静默 */ }
    }
    var stage = $(".gacha-open-stage");
    if (stage) {
      stage.classList.remove("is-shaking");
      void stage.offsetWidth;
      stage.classList.add("is-shaking");
      window.clearTimeout(shakeTimer);
      shakeTimer = window.setTimeout(function () { stage.classList.remove("is-shaking"); }, 620);
    }
    window.clearTimeout(blastTimer);
    blastTimer = window.setTimeout(function () {
      box.classList.remove("is-on");
    }, tier === "UR" ? 1400 : 980);
  }

  function startRevealFx(card) {
    if (!els.reveal) return;
    var rare = card.tierName === "UR" || card.tierName === "SSR";
    els.reveal.dataset.tier = card.tierName;
    if (els.revealFx) els.revealFx.dataset.tier = card.tierName;
    if (els.fxTier) els.fxTier.textContent = card.tierName;
    if (els.revealQuality) els.revealQuality.textContent = card.tierName + " · " + (TIER_TITLES[card.tierName] || "");
    els.reveal.classList.toggle("is-rare", rare);
    els.reveal.classList.remove("is-revealing");
    void els.reveal.offsetWidth;
    els.reveal.classList.add("is-revealing");
    blast(card.tierName);
    window.clearTimeout(revealTimer);
    var hold = card.tierName === "UR" ? 4400 : card.tierName === "SSR" ? 3200 : card.tierName === "SR" ? 2100 : card.tierName === "R" ? 1500 : 1100;
    revealTimer = window.setTimeout(function () { if (els.reveal) els.reveal.classList.remove("is-revealing"); }, hold);
  }

  function startTenFx(best) {
    if (!els.ten) return;
    var top = typeof best === "number" ? tierName(best) : "N";
    var rare = top === "UR" || top === "SSR";
    els.ten.classList.toggle("is-rare", rare);
    els.ten.classList.remove("is-revealing");
    void els.ten.offsetWidth;
    els.ten.classList.add("is-revealing");
    blast(top);
    window.clearTimeout(tenTimer);
    tenTimer = window.setTimeout(function () { if (els.ten) els.ten.classList.remove("is-revealing"); }, rare ? 3200 : 2200);
  }

  /* ---------------------------------------------------------------- draw actions */

  var packDrag = null;
  var suppressPackClick = false;
  var suppressTimer = 0;

  function suppressNextClick() {
    suppressPackClick = true;
    window.clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(function () { suppressPackClick = false; }, 450);
  }

  function resetTear() {
    if (els.pack) { els.pack.style.setProperty("--tear", "0"); els.pack.classList.remove("is-pulling"); }
    if (els.packProgress) els.packProgress.style.width = "0%";
  }

  function packPointerDown(event) {
    if (opening || packCount(currentKind().id) <= 0 || activeTab !== "open") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    packDrag = { id: event.pointerId, startX: event.clientX, moved: false, fired: false };
    try { els.pack.setPointerCapture(event.pointerId); } catch (error) { /* older browsers */ }
    els.pack.classList.add("is-pulling");
  }

  function finishPackDrag() {
    if (!packDrag) return;
    var drag = packDrag;
    packDrag = null;
    try { if (els.pack) els.pack.releasePointerCapture(drag.id); } catch (error) { /* already released */ }
    if (els.pack) els.pack.classList.remove("is-pulling");
    if (!drag.fired) { resetTear(); if (drag.moved) suppressNextClick(); }
  }

  function packPointerMove(event) {
    if (!packDrag || event.pointerId !== packDrag.id) return;
    var dx = Math.max(0, event.clientX - packDrag.startX);
    if (dx > 5) packDrag.moved = true;
    var progress = Math.min(1, dx / 90);
    if (els.pack) els.pack.style.setProperty("--tear", progress.toFixed(3));
    if (els.packProgress) els.packProgress.style.width = Math.round(progress * 100) + "%";
    if (dx >= 90 && !packDrag.fired) {
      packDrag.fired = true;
      suppressNextClick();
      finishPackDrag();
      openOne();
    }
  }

  function packPointerCancel() {
    if (!packDrag) return;
    packDrag = null;
    if (els.pack) els.pack.classList.remove("is-pulling");
    resetTear();
    suppressNextClick();
  }

  function onPackClick(event) {
    if (suppressPackClick) {
      suppressPackClick = false;
      window.clearTimeout(suppressTimer);
      event.preventDefault();
      return;
    }
    openOne();
  }

  function backToPack() {
    showOpenSubview("pack");
    resetTear();
    renderPackState();
    if (packCount(currentKind().id) > 0 && els.pack) window.setTimeout(function () { els.pack.focus({ preventScroll: true }); }, 50);
  }

  async function openOne() {
    if (opening) return null;
    var kind = currentKind();
    var kindId = kind.id;
    if (packCount(kindId) <= 0) { renderPackState(); return null; }
    opening = true;
    renderPackState();
    var loaded = await ensureData();
    if (!loaded || !data) { opening = false; renderPackState(); return null; }
    if (packCount(kindId) <= 0) { opening = false; renderPackState(); return null; }
    if (els.packWrap) els.packWrap.classList.add("is-ripping");
    if (!reduceMotion()) await sleep(720);
    if (els.packWrap) els.packWrap.classList.remove("is-ripping");
    resetTear();
    var card = drawCard(kindId);
    if (!card) { opening = false; renderPackState(); return null; }
    var result = collect(card, kindId);
    recordPackOpen(kindId, [card], false);
    persist();
    renderTop();
    renderPackState();
    if (els.revealCard) els.revealCard.replaceChildren(createFullCard(card, { isNew: result.isNew }));
    if (els.revealStatus) {
      var quality = card.tierName + " " + (TIER_TITLES[card.tierName] || "");
      els.revealStatus.textContent = result.isNew
        ? "NEW · " + quality + "「" + card.name + "」已收入图鉴。"
        : "重复卡 ×" + result.count + " · " + quality + "「" + card.name + "」已有，重复 +1。";
    }
    showOpenSubview("reveal");
    startRevealFx(card);
    opening = false;
    renderPackState();
    checkTrophies();
    return { card: card, result: result };
  }

  async function openPacks(count, label) {
    if (opening) return [];
    var kind = currentKind();
    var kindId = kind.id;
    count = Math.min(Number(count) || 0, packCount(kindId));
    if (count <= 0) { renderPackState(); return []; }
    opening = true;
    renderPackState();
    var loaded = await ensureData();
    if (!loaded || !data) { opening = false; renderPackState(); return []; }
    if (packCount(kindId) <= 0) { opening = false; renderPackState(); return []; }
    count = Math.min(count, packCount(kindId));
    var drawnCards = [];
    var results = [];
    for (var i = 0; i < count; i += 1) {
      var card = drawCard(kindId);
      if (!card) continue;
      drawnCards.push(card);
      results.push({ card: card, result: collect(card, kindId) });
    }
    recordPackOpen(kindId, drawnCards, label !== "全开" && drawnCards.length >= 10);
    persist();
    renderTop();
    renderPackState();
    if (els.tenTitle) els.tenTitle.textContent = label === "全开" ? "全开 " + results.length + " 包。" : "十连结果。";
    if (els.tenList) {
      els.tenList.replaceChildren();
      results.forEach(function (entry, at) {
        var li = node("li", "gacha-ten-item");
        var button = node("button", "gacha-ten-card tier-" + entry.card.tierName + (entry.card.tier >= 3 ? " is-rare" : ""));
        button.type = "button";
        button.dataset.gachaCard = String(entry.card.id);
        button.dataset.tier = entry.card.tierName;
        button.setAttribute("aria-label", "查看 " + entry.card.tierName + " " + entry.card.name + " 的卡片详情");
        var top = node("span", "gacha-ten-top");
        top.appendChild(node("b", "gacha-ten-tier", entry.card.tierName));
        top.appendChild(node("span", "gacha-ten-badge", entry.result.isNew ? "NEW" : "×" + entry.result.count));
        button.appendChild(top);
        var tenArt = createArtBox(entry.card, "gacha-ten-art", "", false);
        tenArt.setAttribute("aria-hidden", "true");
        button.appendChild(tenArt);
        button.appendChild(node("strong", "gacha-ten-name", entry.card.name));
        button.appendChild(node("span", "gacha-ten-work", entry.card.workTitle));
        li.style.setProperty("--i", String(at));
        li.appendChild(button);
        els.tenList.appendChild(li);
      });
    }
    var best = results.reduce(function (top, entry) { return Math.max(top, entry.card.tier); }, 0);
    var freshCount = results.filter(function (entry) { return entry.result.isNew; }).length;
    if (els.tenStatus) els.tenStatus.textContent = label + " " + results.length + " 包：NEW " + freshCount + " 张 · 重复 " + (results.length - freshCount) + " 张 · 最高 " + tierName(best) + " " + (TIER_TITLES[tierName(best)] || "") + "。";
    showOpenSubview("ten");
    startTenFx(best);
    opening = false;
    renderPackState();
    checkTrophies();
    return results;
  }

  async function openTen() {
    var kind = currentKind();
    if (packCount(kind.id) < 10) { renderPackState(); return []; }
    return openPacks(10, kind.name + "十连");
  }

  async function openAll() {
    return openPacks(packCount(currentKind().id), "全开");
  }

  /* ---------------------------------------------------------------- 祈愿 */
  /* 攒满 VOW_CAP 点换一次必得 SSR 的抽卡，UR 另有 VOW_UR_RATE 的机会。
     不吃卡包、不算开包，只白给一张；抽完祈愿值归零。 */

  function drawVowCard() {
    var buckets = getKindBuckets("base");
    var ur = buckets[4] || [];
    var ssr = buckets[3] || [];
    var pool = null;
    if (ur.length && (!ssr.length || Math.random() < VOW_UR_RATE)) pool = ur;
    else if (ssr.length) pool = ssr;
    if (!pool || !pool.length) return drawCard("base");
    return cardOfIndex(pool[Math.floor(Math.random() * pool.length)]);
  }

  function collectFree(card) {
    var key = String(card.id);
    var wasNew = !save.cards[key];
    if (wasNew) { save.cards[key] = 0; save.order.push(key); } else { save.duplicates += 1; }
    save.cards[key] += 1;
    save.opened += 1;
    return { isNew: wasNew, count: save.cards[key] };
  }

  async function openVow() {
    if (opening) return null;
    if ((Number(save.vow) || 0) < VOW_CAP) return null;
    opening = true;
    renderPackState();
    var loaded = await ensureData();
    if (!loaded || !data) { opening = false; renderPackState(); return null; }
    var card = drawVowCard();
    if (!card) { opening = false; renderPackState(); return null; }
    save.vow = 0;
    var result = collectFree(card);
    persist();
    renderTop();
    renderPackState();
    if (els.revealCard) els.revealCard.replaceChildren(createFullCard(card, { isNew: result.isNew }));
    if (els.revealStatus) {
      els.revealStatus.textContent = "祈愿命中 · " + card.tierName + " " + (TIER_TITLES[card.tierName] || "") + "「" + card.name + "」" +
        (result.isNew ? "已收入图鉴。" : "已经有了，重复 +" + result.count + "。");
    }
    showOpenSubview("reveal");
    startRevealFx(card);
    opening = false;
    renderPackState();
    checkTrophies();
    return { card: card, result: result };
  }

  /* ---------------------------------------------------------------- detail / favorite */

  function openDetail(id) {
    var card = cardById(id);
    if (!card || !els.detailDialog) return;
    detailId = card.id;
    if (els.detailCard) {
      els.detailCard.replaceChildren(createFullCard(card, { isNew: false }));
      var note = setNoteFor(card);
      if (note) els.detailCard.appendChild(note);
    }
    if (!els.detailDialog.open) {
      if (typeof els.detailDialog.showModal === "function") els.detailDialog.showModal();
      else els.detailDialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    window.setTimeout(function () { if (els.detailClose) els.detailClose.focus({ preventScroll: true }); }, 60);
  }

  function syncModal() {
    document.body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
  }

  function closeDetail() {
    if (els.detailDialog && els.detailDialog.open) els.detailDialog.close();
    else syncModal();
  }

  function toggleFavorite(id) {
    var key = String(id);
    if (!save.cards[key]) return;
    var at = save.fav.indexOf(key);
    if (at < 0) save.fav.push(key);
    else save.fav.splice(at, 1);
    persist();
    renderTop();
    syncFavoriteButtons();
    if (activeTab === "favorites") renderFavorites();
    checkTrophies();
  }

  /* ---------------------------------------------------------------- init */

  function cacheElements() {
    els.root = $("#gacha");
    els.opened = $("#gacha-opened");
    els.collected = $("#gacha-collected");
    els.total = $("#gacha-total");
    els.favcount = $("#gacha-favcount");
    els.dupcount = $("#gacha-dupcount");
    els.tabs = $(".gacha-tabs", els.root);
    els.paneOpen = $("#gacha-pane-open");
    els.paneBinder = $("#gacha-pane-binder");
    els.paneFavorites = $("#gacha-pane-favorites");
    els.openStage = $("#gacha-open-stage");
    els.packWrap = $("#gacha-pack-wrap");
    els.pack = $("#gacha-pack");
    els.packHint = $("#gacha-pack-hint");
    els.packCount = $("#gacha-pack-count");
    els.packTimer = $("#gacha-pack-timer");
    els.packProgress = $("#gacha-pack-progress");
    els.packFoot = $("#gacha-pack-foot");
    els.packs = $("#gacha-packs");
    els.paneShop = $("#gacha-pane-shop");
    els.paneTrophy = $("#gacha-pane-trophy");
    els.shopGrid = $("#gacha-shop-grid");
    els.shopTimer = $("#gacha-shop-timer");
    els.kindGrid = $("#gacha-kind-grid");
    els.trophyGrid = $("#gacha-trophy-grid");
    els.trophyCount = $("#gacha-trophy-count");
    els.trophyStack = $("#gacha-trophy-stack");
    els.openTen = $("#gacha-open-ten");
    els.allOpen = $("#gacha-all-open");
    els.tenTitle = $("#gacha-ten-title");
    els.reveal = $("#gacha-reveal");
    els.revealFx = $("#gacha-reveal-fx");
    els.fxTier = $("#gacha-fx-tier");
    els.revealCard = $("#gacha-reveal-card");
    els.revealStatus = $("#gacha-reveal-status");
    els.revealQuality = $("#gacha-reveal-quality");
    els.next = $("#gacha-next");
    els.backPack = $("#gacha-back-pack");
    els.ten = $("#gacha-ten");
    els.tenList = $("#gacha-ten-list");
    els.tenStatus = $("#gacha-ten-status");
    els.tenNext = $("#gacha-ten-next");
    els.tenBack = $("#gacha-ten-back");
    els.binderGrid = $("#gacha-binder-grid");
    els.binderCount = $("#gacha-binder-count");
    els.binderEmpty = $("#gacha-binder-empty");
    els.binderMore = $("#gacha-binder-more");
    els.rarityFilter = $("#gacha-rarity-filter");
    els.setList = $("#gacha-set-list");
    els.setMore = $("#gacha-set-more");
    els.setDone = $("#gacha-set-done");
    els.trade = $("#gacha-trade");
    els.binderTools = $(".gacha-binder-tools");
    els.search = $("#gacha-search");
    els.searchClear = $("#gacha-search-clear");
    els.sortBtn = $("#gacha-sort");
    els.unownedBtn = $("#gacha-unowned-only");
    els.viewSwitch = $("#gacha-view-switch");
    els.favGrid = $("#gacha-fav-grid");
    els.favCount = $("#gacha-fav-count");
    els.favEmpty = $("#gacha-fav-empty");
    els.detailDialog = $("#gacha-detail-dialog");
    els.detailCard = $("#gacha-detail-card");
    els.detailClose = $("#gacha-detail-close");
    els.vowCount = $("#gacha-vow-count");
    els.vowFill = $("#gacha-vow-fill");
    els.vowBtn = $("#gacha-vow-btn");
    els.vow = $("#gacha-vow");
  }

  function bind() {
    /* 集齐弹层挂在 body 上，免得被抽卡面板的 overflow/transform 裁掉 */
    if (els.setDone && els.setDone.parentElement !== document.body) {
      document.body.appendChild(els.setDone);
    }
    if (els.tabs) els.tabs.addEventListener("click", function (event) {
      var tab = event.target.closest("[data-gacha-tab]");
      if (tab) showTab(tab.dataset.gachaTab);
    });
    if (els.tabs) els.tabs.addEventListener("keydown", onTabsKeydown);
    if (els.pack) {
      els.pack.addEventListener("click", onPackClick);
      els.pack.addEventListener("pointerdown", packPointerDown);
      els.pack.addEventListener("pointermove", packPointerMove);
      els.pack.addEventListener("pointerup", finishPackDrag);
      els.pack.addEventListener("pointercancel", packPointerCancel);
      els.pack.addEventListener("lostpointercapture", finishPackDrag);
    }
    if (els.openTen) els.openTen.addEventListener("click", openTen);
    if (els.allOpen) els.allOpen.addEventListener("click", openAll);
    if (els.vowBtn) els.vowBtn.addEventListener("click", function () { openVow(); });
    if (els.next) els.next.addEventListener("click", backToPack);
    if (els.tenNext) els.tenNext.addEventListener("click", openTen);
    if (els.backPack) els.backPack.addEventListener("click", backToPack);
    if (els.tenBack) els.tenBack.addEventListener("click", backToPack);
    if (els.binderMore) els.binderMore.addEventListener("click", function () {
      binderLimit += PAGE_SIZE;
      renderBinder();
    });
    if (els.rarityFilter) {
      els.rarityFilter.addEventListener("click", function (event) {
        var button = event.target.closest("[data-gacha-rarity]");
        if (!button) return;
        rarityFilter = button.dataset.gachaRarity || "all";
        binderLimit = PAGE_SIZE;
        renderBinder();
      });
    }
    if (els.viewSwitch) {
      els.viewSwitch.addEventListener("click", function (event) {
        var button = event.target.closest("[data-gacha-view]");
        if (!button) return;
        setBinderView(button.dataset.gachaView);
      });
    }
    if (els.setMore) els.setMore.addEventListener("click", function () {
      setLimit += 8;
      renderSets();
    });
    if (els.trade) els.trade.addEventListener("click", tradeDuplicates);
    var searchTimer = 0;
    function syncClear() {
      if (els.searchClear) els.searchClear.hidden = !(els.search && els.search.value);
    }
    function runSearch() {
      binderQuery = els.search ? els.search.value : "";
      binderLimit = PAGE_SIZE;
      if (binderView !== "cards") {
        binderView = "cards";
        syncViewButtons();
      }
      syncClear();
      renderBinder();
    }
    if (els.searchClear) {
      els.searchClear.addEventListener("click", function () {
        if (!els.search) return;
        els.search.value = "";
        window.clearTimeout(searchTimer);
        runSearch();
        els.search.focus();
      });
    }
    if (els.search) {
      els.search.addEventListener("input", function () {
        syncClear();
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(runSearch, 220);
      });
      els.search.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          window.clearTimeout(searchTimer);
          runSearch();
        }
        if (event.key === "Escape") {
          els.search.value = "";
          runSearch();
        }
      });
    }
    if (els.sortBtn) {
      els.sortBtn.addEventListener("click", function () {
        binderSort = binderSort === "new" ? "tier" : "new";
        els.sortBtn.dataset.sort = binderSort;
        els.sortBtn.textContent = binderSort === "new" ? "最新" : "稀有";
        els.sortBtn.setAttribute("aria-pressed", String(binderSort === "tier"));
        binderLimit = PAGE_SIZE;
        renderBinder();
      });
    }
    if (els.unownedBtn) {
      els.unownedBtn.addEventListener("click", function () {
        binderOnlyNew = !binderOnlyNew;
        els.unownedBtn.setAttribute("aria-pressed", String(binderOnlyNew));
        els.unownedBtn.dataset.on = binderOnlyNew ? "1" : "0";
        binderLimit = PAGE_SIZE;
        if (binderView !== "cards") {
          binderView = "cards";
          syncViewButtons();
        }
        renderBinder();
      });
    }
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var fav = target.closest("[data-gacha-fav]");
      if (fav) {
        event.preventDefault();
        toggleFavorite(fav.dataset.gachaFav);
        return;
      }
      var claim = target.closest("[data-gacha-claim]");
      if (claim) { event.preventDefault(); claimShelfOffer(Number(claim.dataset.gachaClaim)); return; }
      var pick = target.closest("[data-gacha-pick-kind]");
      if (pick) { event.preventDefault(); pickKind(pick.dataset.gachaPickKind); return; }
      var useKind = target.closest("[data-gacha-use-kind]");
      if (useKind) { event.preventDefault(); pickKind(useKind.dataset.gachaUseKind); return; }
      var goSet = target.closest("[data-gacha-go-set]");
      if (goSet) {
        event.preventDefault();
        openSetOf(Number(goSet.dataset.gachaGoSet));
        return;
      }
      var open = target.closest("[data-gacha-card]");
      if (open) {
        event.preventDefault();
        openDetail(open.dataset.gachaCard);
      }
    });
    if (els.detailClose) els.detailClose.addEventListener("click", closeDetail);
    if (els.detailDialog) {
      els.detailDialog.addEventListener("click", function (event) { if (event.target === els.detailDialog) closeDetail(); });
      els.detailDialog.addEventListener("close", function () { detailId = null; syncModal(); });
      els.detailDialog.addEventListener("cancel", function () { window.setTimeout(syncModal, 0); });
    }
    document.addEventListener("qish:page", function (event) {
      if (event.detail && event.detail.id === "gacha") ensureData();
    });
  }

  function init() {
    cacheElements();
    if (!els.root) return;
    loadSave();
    bind();
    ensureShelf();
    renderTop();
    renderPackState();
    refillTick();
    window.setInterval(refillTick, 1000);
    if (els.total) els.total.textContent = "41899";
    window.__QISH_GACHA__ = {
      ensureData: ensureData,
      get ready() { return !!data; },
      get total() { return total; },
      get state() { return JSON.parse(JSON.stringify(save)); },
      get activeTab() { return activeTab; },
      openOne: openOne,
      openTen: openTen,
      openAll: openAll,
      claimShelfOffer: claimShelfOffer,
      pickKind: pickKind,
      showTab: showTab,
      get kinds() { return PACK_KINDS.map(function (k) { return { id: k.id, name: k.name, shelf: k.shelf, weights: k.weights.slice(), note: k.note, count: kindCount(k.id), tiers: kindTierSummary(k) }; }); },
      get trophies() { return trophyStates().map(function (s) { return { id: s.id, name: s.name, reached: s.reached, steps: s.steps.map(function (p) { return [p[0], p[1]]; }), value: s.value, next: s.next, goal: s.goal(s.next == null ? s.steps[s.steps.length - 1][0] : s.next) }; }); },
      openDetail: openDetail,
      closeDetail: closeDetail,
      weights: TIER_WEIGHTS.slice()
    };
    if (window.location.hash === "#gacha" || (window.__QISH_PAGER__ && window.__QISH_PAGER__.slides[window.__QISH_PAGER__.index] && window.__QISH_PAGER__.slides[window.__QISH_PAGER__.index].id === "gacha")) ensureData();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
