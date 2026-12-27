/* ============================================================================
   QISHの窝 · v10.7 四万分之一 · 窝内文字卡包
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

  var els = {};
  var data = null;
  var dataPromise = null;
  var dataError = "";
  var cards = null;
  var works = null;
  var media = {};
  var byId = new Map();
  var tierBuckets = [[], [], [], [], []];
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
  function freshSave() { return { version: 2, opened: 0, packs: 10, lastRefill: Date.now(), cards: {}, order: [], fav: [], duplicates: 0 }; }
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
    out.packs = raw.packs == null ? 10 : Math.max(0, Math.min(10, Math.floor(Number(raw.packs) || 0)));
    out.lastRefill = Number(raw.lastRefill) > 0 ? Number(raw.lastRefill) : Date.now();
    if (raw.cards && typeof raw.cards === "object") {
      Object.keys(raw.cards).forEach(function (id) {
        var count = Number(raw.cards[id]);
        if (id && Number.isFinite(count) && count > 0) out.cards[String(id)] = Math.floor(count);
      });
    }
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
    save.packs = Math.max(0, Math.min(10, Number(save.packs) || 0));
  }

  /* ---------------------------------------------------------------- card pool */

  function percentText(weight, digit) {
    return (weight / TIER_TOTAL * 100).toFixed(digit == null ? 2 : digit) + "%";
  }

  function ensureData() {
    if (data) return Promise.resolve(true);
    if (dataPromise) return dataPromise;
    if (els.packHint) els.packHint.textContent = "正在把 41,899 张卡搬进窝里……";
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
        persist();
        if (els.total) els.total.textContent = number(total);
        if (els.packHint) els.packHint.textContent = number(total) + " 张角色卡已经搬好；点卡包或按钮，撕开今天的手气。";
        renderAll();
        return true;
      })
      .catch(function (error) {
        dataError = error && error.message ? error.message : "卡池没有载入";
        if (els.packHint) els.packHint.textContent = "卡池没搬下来：" + dataError + "。刷新页面再试一次。";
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

  function drawCard() {
    var tier = 0;
    if (save.opened > 0) {
      var roll = Math.random() * TIER_TOTAL;
      var acc = 0;
      for (var t = 0; t < TIER_NAMES.length; t += 1) {
        acc += TIER_WEIGHTS[t];
        if (roll < acc) { tier = t; break; }
      }
    }
    var bucket = tierBuckets[tier];
    if (!bucket || !bucket.length) {
      for (var fallback = tier - 1; fallback >= 0; fallback -= 1) {
        if (tierBuckets[fallback] && tierBuckets[fallback].length) { bucket = tierBuckets[fallback]; break; }
      }
    }
    if (!bucket || !bucket.length) return null;
    var pick = Math.min(bucket.length - 1, Math.floor(Math.random() * bucket.length));
    return cardOfIndex(bucket[pick]);
  }

  function collect(card) {
    var key = String(card.id);
    var wasNew = !save.cards[key];
    if (wasNew) {
      save.cards[key] = 0;
      save.order.push(key);
    } else {
      save.duplicates += 1;
    }
    if ((Number(save.packs) || 0) >= 10) save.lastRefill = Date.now();
    save.cards[key] += 1;
    save.opened += 1;
    save.packs = Math.max(0, (Number(save.packs) || 0) - 1);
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
    var btn = node("button", "gacha-mini tier-" + card.tierName);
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
    btn.appendChild(node("span", "gacha-mini-count", "×" + save.cards[id]));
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
    if (["open", "binder", "favorites"].indexOf(name) < 0) return;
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
    if (name === "binder" || name === "favorites") ensureData();
    if (name === "open") renderPackState();
    if (data) renderTab();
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
    if (els.opened) els.opened.textContent = number(save.opened);
    if (els.packs) els.packs.textContent = number(save.packs);
    if (els.packCount) els.packCount.textContent = "×" + number(save.packs);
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

  function renderPackState() {
    if (!els.pack) return;
    if (els.packs) els.packs.textContent = number(save.packs);
    if (els.packCount) els.packCount.textContent = "×" + number(save.packs);
    els.pack.disabled = !!opening || save.packs <= 0;
    els.pack.setAttribute("aria-busy", String(!!opening));
    if (els.openTen) {
      els.openTen.hidden = save.opened === 0 || save.packs < 10;
      els.openTen.disabled = !!opening || save.packs < 10;
    }
    if (els.allOpen) {
      els.allOpen.hidden = save.opened === 0 || save.packs <= 0;
      els.allOpen.disabled = !!opening || save.packs <= 0;
    }
    if (els.tenNext) els.tenNext.disabled = !!opening || save.packs < 10;
    if (els.next) {
      var label = els.next.querySelector("span");
      if (label) label.textContent = save.packs > 0 ? "下一包" : "回到卡包";
    }
    var left = Math.max(0, 120000 - (Date.now() - (save.lastRefill || Date.now())));
    if (els.packTimer) els.packTimer.textContent = save.packs >= 10 ? "卡包已满 · 每 2 分钟补 1 包" : "距下一包 " + formatCountdown(left) + " · 最多 10 包";
    if (els.packHint && data) {
      if (save.packs <= 0) els.packHint.textContent = "卡包用完了，下一包补给还要 " + formatCountdown(left) + "。";
      else if (save.opened === 0) els.packHint.textContent = number(total) + " 张角色卡已就位。点击卡包，或按住向右拖动封口。";
      else els.packHint.textContent = "再点卡包接着开；也可以直接全开。";
    }
  }

  function refillTick() {
    var now = Date.now();
    var gained = false;
    if (save.packs < 10) {
      if (!save.lastRefill) save.lastRefill = now;
      var elapsed = now - save.lastRefill;
      if (elapsed >= 120000) {
        var gain = Math.min(10 - save.packs, Math.floor(elapsed / 120000));
        if (gain > 0) {
          save.packs += gain;
          save.lastRefill = save.packs >= 10 ? now : save.lastRefill + gain * 120000;
          gained = true;
          persist();
        }
      }
    }
    if (gained) renderTop();
    renderPackState();
  }

  function renderRarityButtons() {
    if (!els.rarityFilter) return;
    var counts = { all: 0, N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    save.order.forEach(function (id) {
      var card = cardById(id);
      if (card) counts[card.tierName] = (counts[card.tierName] || 0) + 1;
    });
    $$("[data-gacha-rarity]", els.rarityFilter).forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.gachaRarity === rarityFilter));
    });
    ["UR", "SSR", "SR", "R", "N"].forEach(function (t) {
      var countEl = $("#gacha-rarity-" + t);
      if (countEl) countEl.textContent = String(counts[t] || 0);
    });
  }

  function renderBinder() {
    if (!els.binderGrid || !data) return;
    var ids = save.order.slice().reverse(); // newest first
    if (rarityFilter !== "all") ids = ids.filter(function (id) { var c = cardById(id); return c && c.tierName === rarityFilter; });
    var shown = ids.slice(0, binderLimit);
    els.binderGrid.replaceChildren();
    shown.forEach(function (id) {
      var card = cardById(id);
      if (card) els.binderGrid.appendChild(createMiniCard(card));
    });
    renderRarityButtons();
    if (els.binderCount) els.binderCount.textContent = "已收集 " + number(save.order.length) + " / " + number(total) + (rarityFilter === "all" ? "" : " · " + rarityFilter + " " + number(ids.length) + " 张");
    if (els.binderEmpty) {
      els.binderEmpty.hidden = ids.length > 0;
      els.binderEmpty.textContent = rarityFilter === "all" ? "还没有卡。先去撕一包，把角色们接回窝里吧。" : "这个稀有度还空着。换个档位看看，或先去撕一包。";
    }
    if (els.binderMore) {
      var remain = ids.length - shown.length;
      els.binderMore.hidden = remain <= 0;
      els.binderMore.textContent = remain > 0 ? "再看一些（还有 " + number(remain) + " 张）" : "";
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

  function renderTab() {
    if (!data) return;
    renderTop();
    if (activeTab === "binder") renderBinder();
    else if (activeTab === "favorites") renderFavorites();
  }

  function renderAll() {
    renderTop();
    renderPackState();
    if (!data) return;
    if (activeTab === "binder") renderBinder();
    else if (activeTab === "favorites") renderFavorites();
    syncFavoriteButtons();
  }

  /* ---------------------------------------------------------------- opening FX */

  var revealTimer = 0;
  var tenTimer = 0;

  function startRevealFx(card) {
    if (!els.reveal) return;
    els.reveal.dataset.tier = card.tierName;
    if (els.revealFx) els.revealFx.dataset.tier = card.tierName;
    if (els.fxTier) els.fxTier.textContent = card.tierName;
    if (els.revealQuality) els.revealQuality.textContent = card.tierName + " · " + (TIER_TITLES[card.tierName] || "");
    els.reveal.classList.remove("is-revealing");
    void els.reveal.offsetWidth;
    els.reveal.classList.add("is-revealing");
    window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(function () { if (els.reveal) els.reveal.classList.remove("is-revealing"); }, 1500);
  }

  function startTenFx() {
    if (!els.ten) return;
    els.ten.classList.remove("is-revealing");
    void els.ten.offsetWidth;
    els.ten.classList.add("is-revealing");
    window.clearTimeout(tenTimer);
    tenTimer = window.setTimeout(function () { if (els.ten) els.ten.classList.remove("is-revealing"); }, 1300);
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
    if (opening || save.packs <= 0 || activeTab !== "open") return;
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
    if (save.packs > 0 && els.pack) window.setTimeout(function () { els.pack.focus({ preventScroll: true }); }, 50);
  }

  async function openOne() {
    if (opening) return null;
    if (save.packs <= 0) { renderPackState(); return null; }
    opening = true;
    renderPackState();
    var loaded = await ensureData();
    if (!loaded || !data) { opening = false; renderPackState(); return null; }
    if (save.packs <= 0) { opening = false; renderPackState(); return null; }
    if (els.packWrap) els.packWrap.classList.add("is-ripping");
    if (!reduceMotion()) await sleep(720);
    if (els.packWrap) els.packWrap.classList.remove("is-ripping");
    resetTear();
    var card = drawCard();
    if (!card) { opening = false; renderPackState(); return null; }
    var result = collect(card);
    persist();
    renderTop();
    renderPackState();
    if (els.revealCard) els.revealCard.replaceChildren(createFullCard(card, { isNew: result.isNew }));
    if (els.revealStatus) {
      var quality = card.tierName + " " + (TIER_TITLES[card.tierName] || "");
      els.revealStatus.textContent = result.isNew
        ? "NEW · " + quality + "「" + card.name + "」已收入图鉴。"
        : "重复卡 ×" + result.count + " · " + quality + "「" + card.name + "」已经拥有，重复计数 +1。";
    }
    showOpenSubview("reveal");
    startRevealFx(card);
    opening = false;
    renderPackState();
    return { card: card, result: result };
  }

  async function openPacks(count, label) {
    if (opening) return [];
    count = Math.min(Number(count) || 0, save.packs);
    if (count <= 0) { renderPackState(); return []; }
    opening = true;
    renderPackState();
    var loaded = await ensureData();
    if (!loaded || !data) { opening = false; renderPackState(); return []; }
    var results = [];
    for (var i = 0; i < count; i += 1) {
      var card = drawCard();
      if (!card) continue;
      results.push({ card: card, result: collect(card) });
    }
    persist();
    renderTop();
    renderPackState();
    if (els.tenTitle) els.tenTitle.textContent = label === "全开" ? "全开 " + results.length + " 包，看看出了什么。" : "基础包十连，看看出了什么。";
    if (els.tenList) {
      els.tenList.replaceChildren();
      results.forEach(function (entry) {
        var li = node("li", "gacha-ten-item");
        var button = node("button", "gacha-ten-card tier-" + entry.card.tierName);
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
        li.style.setProperty("--i", String(results.indexOf(entry)));
        li.appendChild(button);
        els.tenList.appendChild(li);
      });
    }
    var best = results.reduce(function (top, entry) { return Math.max(top, entry.card.tier); }, 0);
    var freshCount = results.filter(function (entry) { return entry.result.isNew; }).length;
    if (els.tenStatus) els.tenStatus.textContent = label + " " + results.length + " 包：NEW " + freshCount + " 张 · 重复 " + (results.length - freshCount) + " 张 · 最高 " + tierName(best) + " " + (TIER_TITLES[tierName(best)] || "") + "。";
    showOpenSubview("ten");
    startTenFx();
    opening = false;
    renderPackState();
    return results;
  }

  async function openTen() {
    if (save.packs < 10) { renderPackState(); return []; }
    return openPacks(10, "基础包十连");
  }

  async function openAll() {
    return openPacks(save.packs, "全开");
  }

  /* ---------------------------------------------------------------- detail / favorite */

  function openDetail(id) {
    var card = cardById(id);
    if (!card || !els.detailDialog) return;
    detailId = card.id;
    if (els.detailCard) els.detailCard.replaceChildren(createFullCard(card, { isNew: false }));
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
    els.packs = $("#gacha-packs");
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
    els.favGrid = $("#gacha-fav-grid");
    els.favCount = $("#gacha-fav-count");
    els.favEmpty = $("#gacha-fav-empty");
    els.detailDialog = $("#gacha-detail-dialog");
    els.detailCard = $("#gacha-detail-card");
    els.detailClose = $("#gacha-detail-close");
  }

  function bind() {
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
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var fav = target.closest("[data-gacha-fav]");
      if (fav) {
        event.preventDefault();
        toggleFavorite(fav.dataset.gachaFav);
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
      showTab: showTab,
      openDetail: openDetail,
      closeDetail: closeDetail,
      weights: TIER_WEIGHTS.slice()
    };
    if (window.location.hash === "#gacha" || (window.__QISH_PAGER__ && window.__QISH_PAGER__.index === 6)) ensureData();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
