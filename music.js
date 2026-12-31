/* ============================================================================
   QISHの窝 · v17 窝内电台（网易云）
   ---------------------------------------------------------------------------
   重写的一版：界面、搜索、播放、队列、歌词、失败重试全部重做。

   接口是公开镜像，谁家挂了都不稀奇，所以：
   · 搜索按 injahow meting → gdstudio → vkeys 依次试，谁先给结果用谁
   · 地址按 meting → gdstudio 依次试，都挂就换下一首
   · 每次成功的接口记进 localStorage，下次先试它
   ========================================================================== */
(function () {
  "use strict";

  var IMT = "https://api.i-meto.com/meting/api";
  var METING = "https://api.injahow.cn/meting/";
  var GD = "https://music-api.gdstudio.xyz/api.php";
  var VKEYS = "https://api.vkeys.cn/v2/music/netease";
  var KEY = "qish-music-v17";
  var HEALTH_KEY = "qish-music-health-v17";
  var CACHE_KEY = "qish-music-cache-v17";
  var COVER_KEY = "qish-music-cover-v17";
  var MAX_QUEUE = 60;
  var SEARCH_TIMEOUT = 9000;

  var MODE_TEXT = { list: "列表循环", single: "单曲循环", shuffle: "随机" };
  var MODE_ORDER = ["list", "single", "shuffle"];

  /* ---------------- DOM ---------------- */
  var dock = document.getElementById("music-dock");
  var stage = document.getElementById("music-stage");
  var audio = document.getElementById("music-audio");
  if (!dock || !stage || !audio) return;

  var els = {
    open: document.getElementById("music-open"),
    close: document.getElementById("music-close"),
    cover: document.getElementById("music-cover-img"),
    coverBox: document.getElementById("music-cover"),
    title: document.getElementById("music-title"),
    artist: document.getElementById("music-artist"),
    dockFill: document.getElementById("music-dock-fill"),
    miniPlay: document.getElementById("music-play"),
    miniPrev: document.getElementById("music-prev"),
    miniNext: document.getElementById("music-next"),

    art: document.getElementById("music-art"),
    artImg: document.getElementById("music-art-img"),
    plateNo: document.getElementById("music-plate-no"),
    nowTitle: document.getElementById("music-now-title"),
    nowArtist: document.getElementById("music-now-artist"),
    nowAlbum: document.getElementById("music-now-album"),
    nowLyric: document.getElementById("music-now-lyric"),

    time: document.getElementById("music-time"),
    timeTotal: document.getElementById("music-time-total"),
    seek: document.getElementById("music-seek"),
    seekFill: document.getElementById("music-seek-fill"),
    seekKnob: document.getElementById("music-seek-knob"),

    mode: document.getElementById("music-mode"),
    prev: document.getElementById("music-prev2"),
    play: document.getElementById("music-play2"),
    next: document.getElementById("music-next2"),
    mute: document.getElementById("music-mute"),
    volume: document.getElementById("music-volume"),

    wave: document.getElementById("music-wave"),

    source: document.getElementById("music-source"),
    sourceText: document.getElementById("music-source-text"),

    form: document.getElementById("music-search"),
    input: document.getElementById("music-search-input"),
    clear: document.getElementById("music-search-clear"),
    btn: document.querySelector(".music-search-btn"),
    quick: document.getElementById("music-quick"),
    note: document.getElementById("music-search-note"),
    results: document.getElementById("music-results"),
    queue: document.getElementById("music-queue"),
    queueCount: document.getElementById("music-queue-count"),
    queueClear: document.getElementById("music-queue-clear"),
    lyricNote: document.getElementById("music-lyric-note"),
    lyricBox: document.getElementById("music-lyric-box"),
    tabs: [].slice.call(document.querySelectorAll("[data-music-tab]")),
    panes: [].slice.call(document.querySelectorAll("[data-pane]"))
  };

  /* ---------------- 状态 ---------------- */
  var state = {
    queue: [],
    index: -1,
    mode: "list",
    volume: 78,
    muted: false,
    playing: false,
    query: "",
    results: [],
    busy: false,
    lyric: [],
    lyricIndex: -1,
    tab: "search",
    health: loadHealth(),
    coverCache: {},
    urlCache: {},
    failures: 0
  };

  function loadHealth() {
    try {
      var raw = window.localStorage.getItem(HEALTH_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  }

  function saveHealth() {
    try {
      window.localStorage.setItem(HEALTH_KEY, JSON.stringify(state.health));
    } catch (error) { /* 忽略 */ }
  }

  function markBad(name) {
    state.health[name] = Date.now();
    saveHealth();
  }

  function markGood(name) {
    state.health[name] = 0;
    saveHealth();
  }

  function healthy(name) {
    var at = state.health[name];
    if (!at) return true;
    return Date.now() - at > 1000 * 60 * 10;
  }

  /* ---------------- 小工具 ---------------- */
  function text(value) {
    return value == null ? "" : String(value).trim();
  }

  function artistText(value) {
    if (!value) return "";
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return text(item && item.name ? item.name : item);
      }).filter(Boolean).join(" / ");
    }
    if (typeof value === "object" && value.name) return text(value.name);
    return text(value);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mmss(seconds) {
    var total = Math.max(0, Math.round(Number(seconds) || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function withTimeout(url, ms, asJson) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? window.setTimeout(function () { ctrl.abort(); }, ms || SEARCH_TIMEOUT) : 0;
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, mode: "cors" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return asJson === false ? res.text() : res.json();
      })
      .finally(function () {
        if (timer) window.clearTimeout(timer);
      });
  }

  function grabUrl(raw) {
    if (!raw) return "";
    if (typeof raw === "string") {
      var trimmed = raw.trim();
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      try { return grabUrl(JSON.parse(trimmed)); } catch (error) { return ""; }
    }
    if (Array.isArray(raw)) return grabUrl(raw[0]);
    if (typeof raw === "object") {
      return grabUrl(raw.url || raw.pic || raw.lyric || raw.data || raw.link || "");
    }
    return "";
  }

  /* ---------------- 搜索 ---------------- */
  function trackKey(track) {
    return track.id ? "n" + track.id : "x" + (track.title + "|" + track.artist).slice(0, 60);
  }

  function normalize(list, via) {
    if (!list) return [];
    var rows = Array.isArray(list) ? list : (Array.isArray(list.data) ? list.data : []);
    var out = [];
    rows.forEach(function (row) {
      if (!row || typeof row !== "object") return;
      var title = text(row.name || row.title || row.song);
      if (!title) return;
      var rawUrl = grabUrl(row.url);
      var parsedId = "";
      [rawUrl, grabUrl(row.pic), grabUrl(row.lrc)].some(function (candidate) {
        var hit = String(candidate || "").match(/[?&]id=(\d+)/);
        if (hit) { parsedId = hit[1]; return true; }
        return false;
      });
      var track = {
        id: text(row.id || row.song_id || row.url_id || row.urlId || parsedId),
        title: title,
        artist: artistText(row.artist || row.singer || row.author),
        album: text(row.album),
        cover: grabUrl(row.pic || row.cover || row.picture),
        /* i-meto 的 url 只是它自己的一层转发，放不了，地址一律用 id 另取 */
        direct: via === "imto" ? "" : (/^https?:\/\//i.test(rawUrl) ? rawUrl : ""),
        lyricUrl: grabUrl(row.lrc || row.lyric),
        picId: text(row.pic_id || row.picId),
        lyricId: text(row.lyric_id || row.lyricId),
        urlId: text(row.url_id || row.urlId || row.id),
        via: via || ""
      };
      track.key = trackKey(track);
      out.push(track);
    });
    return out;
  }

  function imtoSearch(keyword) {
    if (!healthy("imto")) return Promise.reject(new Error("i-meto 暂时跳过"));
    return withTimeout(IMT + "?server=netease&type=search&id=" + encodeURIComponent(keyword), SEARCH_TIMEOUT)
      .then(function (raw) { return normalize(raw, "imto"); });
  }

  function metingSearch(keyword) {
    if (!healthy("meting")) return Promise.reject(new Error("meting 暂时跳过"));
    return withTimeout(METING + "?type=search&server=netease&id=" + encodeURIComponent(keyword), SEARCH_TIMEOUT)
      .then(function (raw) { return normalize(raw, "meting"); });
  }

  function gdSearch(keyword) {
    if (!healthy("gd")) return Promise.reject(new Error("gdstudio 暂时跳过"));
    return withTimeout(GD + "?types=search&source=netease&name=" + encodeURIComponent(keyword) + "&count=30&pages=1", SEARCH_TIMEOUT)
      .then(function (raw) { return normalize(raw, "gd"); });
  }

  function vkeysSearch(keyword) {
    if (!healthy("vkeys")) return Promise.reject(new Error("vkeys 暂时跳过"));
    return withTimeout(VKEYS + "?word=" + encodeURIComponent(keyword) + "&num=20", SEARCH_TIMEOUT)
      .then(function (raw) { return normalize(raw, "vkeys"); });
  }

  var PROVIDERS = [
    { name: "imto", run: function () { return imtoSearch(state.query); } },
    { name: "vkeys", run: function () { return vkeysSearch(state.query); } },
    { name: "gd", run: function () { return gdSearch(state.query); } }
  ];

  function searchChain() {
    var chain = [imtoSearch, vkeysSearch, gdSearch];
    return chain.reduce(function (prev, fn) {
      return prev.then(function (found) {
        if (found && found.length) return found;
        return fn(state.query).then(function (list) {
          if (list && list.length) markGood(fn === imtoSearch ? "imto" : fn === gdSearch ? "gd" : "vkeys");
          return list || [];
        }, function () {
          markBad(fn === imtoSearch ? "imto" : fn === gdSearch ? "gd" : "vkeys");
          return [];
        });
      });
    }, Promise.resolve([]));
  }

  function readCache() {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  }

  function writeCache(query, list) {
    if (!query || !list || !list.length) return;
    try {
      var store = readCache();
      store[query] = { at: Date.now(), list: list.slice(0, 30) };
      var keys = Object.keys(store);
      if (keys.length > 16) {
        keys.sort(function (a, b) { return (store[a].at || 0) - (store[b].at || 0); });
        keys.slice(0, keys.length - 16).forEach(function (key) { delete store[key]; });
      }
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(store));
    } catch (error) { /* 存不下就算了 */ }
  }

  function cached(query) {
    var store = readCache();
    var hit = store[query];
    if (!hit || !Array.isArray(hit.list)) return [];
    if (Date.now() - (hit.at || 0) > 1000 * 60 * 60 * 6) return [];
    return hit.list;
  }

  function search(keyword) {
    var query = text(keyword);
    if (!query) return Promise.resolve([]);
    state.query = query;
    state.busy = true;
    if (els.note) {
      els.note.hidden = false;
      els.note.textContent = "搜「" + query + "」…";
    }
    setSource("搜索中", "loading");
    var warm = cached(query);
    if (warm.length) {
      state.results = warm;
      paintResults();
      if (els.note) {
        els.note.hidden = false;
        els.note.textContent = "「" + query + "」· " + warm.length + " 首（上一回的结果）";
      }
      setSource("网易云 · 就绪", "ok");
    }

    return searchChain().then(function (list) {
      if (!list.length && warm.length) {
        state.busy = false;
        return warm;
      }
      writeCache(query, list);
      state.results = list;
      state.busy = false;
      paintResults();
      setSource(list.length ? "网易云 · 就绪" : "没搜到", list.length ? "ok" : "error");
      if (els.note) els.note.textContent = list.length
        ? "「" + query + "」· " + list.length + " 首"
        : "没搜到，换个词，或者等接口缓过来。";
      return list;
    }).catch(function (error) {
      state.busy = false;
      state.results = [];
      paintResults();
      setSource("接口都没接上", "error");
      if (els.note) {
        els.note.hidden = false;
        els.note.textContent = "接口都没接上，等一会儿再试。";
      }
      throw error;
    });
  }

  /* ---------------- 地址 ---------------- */
  function meting(id, type) {
    return withTimeout(METING + "?type=" + (type || "pic") + "&server=netease&id=" + encodeURIComponent(id), 8000, false)
      .then(grabUrl);
  }

  /* 这家镜像的 type=url 直接把音频流吐出来（不返回链接），
     那就把这条地址当播放地址用，浏览器跟着重定向去 CDN 放。 */
  function metingStream(id) {
    return Promise.resolve(METING + "?type=url&server=netease&id=" + encodeURIComponent(id));
  }

  function gdUrl(id) {
    return withTimeout(GD + "?types=url&source=netease&id=" + encodeURIComponent(id), 8000)
      .then(function (raw) {
        var url = grabUrl(raw);
        if (!url) throw new Error("gd 没给地址");
        return url;
      });
  }

  function resolveUrl(track) {
    if (track.direct) return Promise.resolve(track.direct);
    if (state.urlCache[track.key]) return Promise.resolve(state.urlCache[track.key]);
    var id = track.urlId || track.id;
    if (!id) return Promise.reject(new Error("没有歌曲 id"));
    /* 登录了自己的账号就先问网易云，拿到的才是真地址（未登录时它会回 404） */
    var own = mine.cookie
      ? function () {
        return neApi("urls", { ids: [id], br: 320000 }).then(function (res) {
          var row = res && res.ok && res.urls ? res.urls[0] : null;
          if (!row || !row.url) throw new Error("没拿到地址");
          return row.url;
        });
      }
      : null;
    var chain = [
      function () { return metingStream(id); },
      function () { return gdUrl(id); }
    ];
    if (own) chain.unshift(own);
    return chain.reduce(function (prev, fn, index) {
      return prev.catch(function () {
        return fn().then(function (url) {
          if (!url) throw new Error("没拿到地址");
          return url;
        }, function (error) {
          if (fn === metingStream) markBad("meting");
          if (fn === gdUrl) markBad("gd");
          throw error;
        });
      });
    }, Promise.reject(new Error("start"))).then(function (url) {
      state.urlCache[track.key] = url;
      return url;
    });
  }

  /* 封面单独一套：i-meto 搜出来的 pic 带签名能直接显示，
     另外两家只给歌不给图，所以实在没有就用歌名歌手再向 i-meto 要一次。 */
  function imtoPic(track) {
    var keyword = [track.title, track.artist].filter(Boolean).join(" ").trim();
    if (!keyword) return Promise.resolve("");
    return withTimeout(IMT + "?server=netease&type=search&id=" + encodeURIComponent(keyword), 8000)
      .then(function (raw) {
        var list = normalize(raw, "imto");
        for (var i = 0; i < list.length; i += 1) {
          if (list[i].cover) return list[i].cover;
        }
        return "";
      });
  }

  function gdPic(id) {
    if (!id) return Promise.resolve("");
    return withTimeout(GD + "?types=pic&source=netease&id=" + encodeURIComponent(id), 8000, false).then(grabUrl);
  }

  function saveCovers() {
    try {
      var keys = Object.keys(state.coverCache);
      if (keys.length > 240) {
        keys.slice(0, keys.length - 240).forEach(function (k) { delete state.coverCache[k]; });
      }
      window.localStorage.setItem(COVER_KEY, JSON.stringify(state.coverCache));
    } catch (error) { /* 隐私模式 */ }
  }

  function loadCovers() {
    try {
      var raw = window.localStorage.getItem(COVER_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && typeof data === "object") state.coverCache = data;
      }
    } catch (error) { state.coverCache = {}; }
  }

  function resolveCover(track) {
    if (track.cover) return Promise.resolve(track.cover);
    if (state.coverCache[track.key]) return Promise.resolve(state.coverCache[track.key]);
    var id = track.picId || track.id;
    var attempts = [
      function () { return meting(id, "pic"); },
      function () { return gdPic(id); },
      function () { return imtoPic(track); }
    ];
    var chain = attempts.reduce(function (prev, fn) {
      return prev.then(function (found) {
        if (found) return found;
        return fn().catch(function () { return ""; });
      });
    }, Promise.resolve(""));
    return chain.then(function (url) {
      if (url) {
        state.coverCache[track.key] = url;
        saveCovers();
      }
      return url || "";
    }).catch(function () { return ""; });
  }

  /* ---------------- 播放 ---------------- */
  function current() {
    return state.index >= 0 && state.index < state.queue.length ? state.queue[state.index] : null;
  }

  function setSource(label, stateName) {
    if (els.sourceText) els.sourceText.textContent = label;
    if (els.source) els.source.dataset.state = stateName || "idle";
  }

  function setPlaying(on) {
    state.playing = !!on;
    dock.dataset.playing = on ? "true" : "false";
    [els.miniPlay, els.play].forEach(function (button) {
      if (!button) return;
      button.setAttribute("aria-pressed", String(!!on));
      button.setAttribute("aria-label", on ? "暂停" : "播放");
      button.classList.toggle("is-playing", !!on);
    });
    if (els.wave) els.wave.classList.toggle("is-paused", !on);
    paintRows();
    try {
      document.dispatchEvent(new CustomEvent("qish:music", {
        detail: { playing: !!on, title: (current() || {}).title || "" }
      }));
    } catch (error) { /* 忽略 */ }
  }

  function paintNow() {
    var track = current();
    var title = track ? track.title : "点开听歌";
    if (els.title) els.title.textContent = title;
    if (els.artist) els.artist.textContent = track ? (track.artist || "网易云") : "搜歌 · 队列 · 歌词";
    if (els.nowTitle) els.nowTitle.textContent = track ? track.title : "还没选歌";
    if (els.nowArtist) els.nowArtist.textContent = track ? (track.artist || "网易云") : "搜一首，或者点队列里的第一首";
    if (els.nowAlbum) els.nowAlbum.textContent = track && track.album ? track.album : "";
    if (els.plateNo) {
      els.plateNo.textContent = track
        ? pad2(state.index + 1) + " / " + pad2(state.queue.length)
        : "00 / 00";
    }
    paintCover(track);
    paintQueueCount();
    syncMediaSession(track);
  }

  function paintCover(track) {
    var cover = track ? track.cover : "";
    if (els.artImg) {
      if (cover) {
        if (els.artImg.getAttribute("src") !== cover) els.artImg.src = cover;
        els.artImg.hidden = false;
        if (els.art) els.art.classList.add("has-cover");
      } else {
        els.artImg.hidden = true;
        if (els.art) els.art.classList.remove("has-cover");
        if (track) {
          resolveCover(track).then(function (found) {
            if (!found) return;
            track.cover = found;
            if (current() && current().key === track.key) paintCover(track);
            paintRows();
          }).catch(function () { /* 没封面就算了 */ });
        }
      }
    }
    if (els.cover) {
      if (cover) {
        if (els.cover.getAttribute("src") !== cover) els.cover.src = cover;
        els.cover.hidden = false;
        if (els.coverBox) els.coverBox.classList.add("has-cover");
      } else {
        els.cover.hidden = true;
        if (els.coverBox) els.coverBox.classList.remove("has-cover");
      }
    }
  }

  function syncMediaSession(track) {
    if (!window.navigator || !window.navigator.mediaSession || !track) return;
    try {
      window.navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.title,
        artist: track.artist || "网易云",
        album: track.album || "QISHの窝",
        artwork: track.cover ? [{ src: track.cover, sizes: "300x300", type: "image/jpeg" }] : []
      });
    } catch (error) { /* 忽略 */ }
  }

  function select(index, autoplay) {
    if (index < 0 || index >= state.queue.length) return;
    state.index = index;
    state.failures = 0;
    var track = state.queue[index];
    paintNow();
    loadLyric(track);
    persist();
    if (state.urlCache[track.key]) {
      playUrl(state.urlCache[track.key]);
      return;
    }
    setSource("取地址…", "loading");
    resolveUrl(track).then(function (found) {
      if (!found) throw new Error("空地址");
      if (current() && current().key !== track.key) return;
      playUrl(found);
    }).catch(function () {
      if (track.direct) {
        playUrl(track.direct);
        return;
      }
      setSource("这首取不到", "error");
      if (autoplay === false) return;
      window.setTimeout(function () { step(1, true); }, 900);
    });
  }

  function playUrl(url) {
    if (!url) return;
    state.failures = 0;
    audio.src = url;
    audio.volume = state.muted ? 0 : state.volume / 100;
    var started = audio.play();
    if (started && started.catch) {
      started.catch(function () {
        setSource("点一下播放键", "idle");
        setPlaying(false);
      });
    }
  }

  function toggle() {
    if (!state.queue.length) {
      open();
      if (els.input) els.input.focus({ preventScroll: true });
      setSource("先搜一首", "idle");
      return;
    }
    if (state.index < 0) {
      select(0, true);
      return;
    }
    if (audio.paused) {
      if (!audio.src) select(state.index, true);
      else audio.play().catch(function () { setSource("点一下播放键", "idle"); });
    } else {
      audio.pause();
    }
  }

  function step(delta, auto) {
    if (!state.queue.length) return;
    if (state.mode === "shuffle" && state.queue.length > 1) {
      var pick = state.index;
      while (pick === state.index) pick = Math.floor(Math.random() * state.queue.length);
      select(pick, true);
      return;
    }
    var next = state.index + delta;
    if (next >= state.queue.length) {
      if (!auto) next = 0;
      else {
        select(0, true);
        return;
      }
    }
    if (next < 0) next = state.queue.length - 1;
    select(next, true);
  }

  function ended() {
    if (state.mode === "single") {
      audio.currentTime = 0;
      audio.play().catch(function () {});
      return;
    }
    step(1, true);
  }

  /* ---------------- 队列 ---------------- */
  function inQueue(track) {
    for (var i = 0; i < state.queue.length; i += 1) {
      if (state.queue[i].key === track.key) return i;
    }
    return -1;
  }

  function addToQueue(track) {
    var existing = inQueue(track);
    if (existing >= 0) {
      paintQueueCount();
      return existing;
    }
    if (state.queue.length >= MAX_QUEUE) state.queue.shift();
    state.queue.push(track);
    paintQueueCount();
    paintQueue();
    persist();
    return state.queue.length - 1;
  }

  function removeFromQueue(index) {
    if (index < 0 || index >= state.queue.length) return;
    state.queue.splice(index, 1);
    if (state.index > index) state.index -= 1;
    else if (state.index === index) {
      state.index = Math.min(index, state.queue.length - 1);
      if (state.index < 0) {
        audio.pause();
        audio.removeAttribute("src");
        paintNow();
      } else {
        select(state.index, true);
      }
    }
    paintQueue();
    paintQueueCount();
    persist();
  }

  function clearQueue() {
    state.queue = [];
    state.index = -1;
    audio.pause();
    audio.removeAttribute("src");
    paintQueue();
    paintQueueCount();
    paintNow();
    persist();
  }

  function paintQueueCount() {
    if (els.queueCount) els.queueCount.textContent = String(state.queue.length);
    if (els.queueClear) els.queueClear.hidden = !state.queue.length;
  }

  /* ---------------- 列表渲染 ---------------- */
  function rowsHtml(list, kind) {
    return list.map(function (track, index) {
      var on = kind === "queue"
        ? index === state.index
        : !!(current() && current().key === track.key);
      var playingThis = on && !audio.paused;
      var thumb = track.cover || state.coverCache[track.key] || "";
      var cover = thumb
        ? '<img src="' + esc(thumb) + '" alt="" loading="lazy" decoding="async">'
        : "♪";
      var actions = "";
      if (kind === "queue") {
        actions = '<button class="music-row-play" type="button" data-music-play="' + index +
          '" aria-label="' + (playingThis ? "暂停" : "播放") + " " + esc(track.title) + '">' +
          (playingThis ? "暂停" : "播放") + "</button>" +
          '<button class="music-row-drop" type="button" data-music-remove="' + index +
          '" aria-label="从队列移掉 ' + esc(track.title) + '">×</button>';
      } else {
        actions = '<button class="music-row-add" type="button" data-music-add="' + index +
          '" aria-label="把 ' + esc(track.title) + ' 加进队列">＋</button>' +
          '<button class="music-row-play" type="button" data-music-play="' + index +
          '" aria-label="播放 ' + esc(track.title) + '">播放</button>';
      }
      return '<li class="music-row' + (on ? " is-on" : "") + '" data-music-row="' + index +
        '" data-music-key="' + esc(track.key) + '">' +
        '<span class="music-row-thumb" aria-hidden="true">' + cover + "</span>" +
        '<span class="music-row-body">' +
          '<strong class="music-row-name">' + esc(track.title) + "</strong>" +
          '<span class="music-row-meta">' + esc([track.artist, track.album].filter(Boolean).join(" · ")) + "</span>" +
        "</span>" + actions + "</li>";
    }).join("");
  }

  function paintResults() {
    if (!els.results) return;
    if (!state.results.length) {
      els.results.innerHTML = "";
      return;
    }
    els.results.innerHTML = rowsHtml(state.results, "search");
  }

  function paintQueue() {
    if (!els.queue) return;
    if (!state.queue.length) {
      els.queue.innerHTML = '<li class="music-row-empty">队列空的，搜到喜欢的点＋。</li>';
      return;
    }
    els.queue.innerHTML = rowsHtml(state.queue, "queue");
  }

  function paintRows() {
    paintResults();
    paintQueue();
  }

  /* 队列里没图的，慢慢补上，补到一张重画一次 */
  function fillCovers() {
    var pending = state.queue.filter(function (track) {
      return !track.cover && !state.coverCache[track.key];
    }).slice(0, 8);
    pending.forEach(function (track) {
      resolveCover(track).then(function (url) {
        if (!url) return;
        track.cover = url;
        paintRows();
      }).catch(function () { /* 没图就留音符 */ });
    });
  }

  /* ---------------- 歌词 ---------------- */
  function parseLrc(raw) {
    var body = typeof raw === "string" ? raw : "";
    if (!body) return [];
    if (body.trim().charAt(0) === "[" && body.indexOf("{") === 0) {
      try { body = grabUrl(JSON.parse(body)) || body; } catch (error) { /* 原样 */ }
    }
    var lines = [];
    body.split(/\r?\n/).forEach(function (line) {
      var match = line.match(/^\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]\s*(.*)$/);
      if (!match) return;
      var millis = match[3] ? Number(("0." + match[3]).slice(0, 4)) : 0;
      var time = Number(match[1]) * 60 + Number(match[2]) + millis;
      var content = text(match[4]);
      if (content) lines.push({ t: time, text: content });
    });
    lines.sort(function (a, b) { return a.t - b.t; });
    return lines;
  }

  function loadLyric(track) {
    state.lyric = [];
    state.lyricIndex = -1;
    if (els.lyricBox) els.lyricBox.innerHTML = "";
    if (els.nowLyric) els.nowLyric.textContent = "";
    if (els.lyricNote) {
      els.lyricNote.hidden = false;
      els.lyricNote.textContent = "找歌词…";
    }
    if (!track) return;
    var fetchers = [];
    if (track.lyricUrl) {
      fetchers.push(function () { return withTimeout(track.lyricUrl, 8000, false); });
    }
    if (track.lyricId || track.id) {
      fetchers.push(function () {
        return withTimeout(METING + "?type=lrc&server=netease&id=" + encodeURIComponent(track.lyricId || track.id), 8000, false);
      });
    }
    var chain = fetchers.reduce(function (prev, fn) {
      return prev.then(function (found) {
        if (found) return found;
        return fn().then(function (raw) {
          var body = grabUrl(raw) || raw;
          return parseLrc(body).length ? body : "";
        }, function () { return ""; });
      });
    }, Promise.resolve(""));

    chain.then(function (raw) {
      if (current() && current().key !== track.key) return;
      var lines = parseLrc(raw);
      state.lyric = lines;
      if (!lines.length) {
        if (els.lyricNote) {
          els.lyricNote.hidden = false;
          els.lyricNote.textContent = "这首没有歌词。";
        }
        return;
      }
      if (els.lyricNote) els.lyricNote.hidden = true;
      if (els.lyricBox) {
        els.lyricBox.innerHTML = lines.map(function (line, index) {
          return '<button class="music-lyric-line" type="button" data-music-line="' + index + '">' + esc(line.text) + "</button>";
        }).join("");
      }
      syncLyric(true);
    }).catch(function () {
      if (els.lyricNote) els.lyricNote.textContent = "歌词没取到。";
    });
  }

  function syncLyric(force) {
    var time = audio.currentTime || 0;
    var lines = state.lyric;
    if (!lines.length) return;
    var near = -1;
    for (var i = 0; i < lines.length; i += 1) {
      if (lines[i].t <= time + 0.15) near = i;
      else break;
    }
    if (els.nowLyric) els.nowLyric.textContent = near >= 0 ? lines[near].text : "";
    if (!force && near === state.lyricIndex) return;
    state.lyricIndex = near;
    if (!els.lyricBox) return;
    var children = els.lyricBox.children;
    for (var j = 0; j < children.length; j += 1) {
      children[j].classList.toggle("is-on", j === near);
    }
    if (force) return;
    var on = children[near];
    if (on && on.scrollIntoView) {
      on.scrollIntoView({ block: "center", behavior: "smooth", inline: "nearest" });
    }
  }

  /* ---------------- 进度 ---------------- */
  function paintProgress() {
    var duration = audio.duration;
    var ratio = isFinite(duration) && duration > 0 ? audio.currentTime / duration : 0;
    if (els.seekFill) els.seekFill.style.width = (ratio * 100).toFixed(2) + "%";
    if (els.seekKnob) els.seekKnob.style.left = (ratio * 100).toFixed(2) + "%";
    if (els.seek) els.seek.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    if (els.time) els.time.textContent = mmss(audio.currentTime);
    if (els.timeTotal) els.timeTotal.textContent = mmss(isFinite(duration) ? duration : 0);
    if (els.dockFill) els.dockFill.style.width = (ratio * 100).toFixed(2) + "%";
  }

  /* ---------------- 事件 ---------------- */
  audio.addEventListener("play", function () { setPlaying(true); });
  audio.addEventListener("playing", function () {
    setPlaying(true);
    setSource("网易云 · 正在放", "ok");
  });
  audio.addEventListener("durationchange", paintProgress);
  audio.addEventListener("pause", function () { setPlaying(false); });
  audio.addEventListener("timeupdate", function () {
    paintProgress();
    syncLyric(false);
  });
  audio.addEventListener("loadedmetadata", paintProgress);
  audio.addEventListener("ended", ended);
  audio.addEventListener("error", function () {
    if (!audio.src) return;
    state.failures += 1;
    markBad("meting");
    delete state.urlCache[(current() || {}).key];
    if (state.failures >= 3) {
      setSource("这首放不了，换一首", "error");
      window.setTimeout(function () { step(1, true); }, 900);
      return;
    }
    setSource("换条线路再试", "loading");
    var track = current();
    if (!track) return;
    resolveUrl(track).then(playUrl).catch(function () {
      setSource("这首放不了，换一首", "error");
      window.setTimeout(function () { step(1, true); }, 900);
    });
  });

  if (els.open) els.open.addEventListener("click", function () { open(); });
  if (els.close) els.close.addEventListener("click", function () { close(); });
  if (stage) {
    stage.addEventListener("click", function (event) {
      if (event.target === stage) close();
    });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !stage.hidden) close();
  });

  [els.miniPlay, els.play].forEach(function (button) {
    if (button) button.addEventListener("click", toggle);
  });
  [els.miniPrev, els.prev].forEach(function (button) {
    if (button) button.addEventListener("click", function () { step(-1); });
  });
  [els.miniNext, els.next].forEach(function (button) {
    if (button) button.addEventListener("click", function () { step(1); });
  });

  if (els.mode) {
    els.mode.addEventListener("click", function () {
      var next = MODE_ORDER[(MODE_ORDER.indexOf(state.mode) + 1) % MODE_ORDER.length];
      state.mode = next;
      els.mode.textContent = MODE_TEXT[next];
      els.mode.setAttribute("aria-pressed", String(next !== "list"));
      persist();
    });
  }

  if (els.mute) {
    els.mute.addEventListener("click", function () {
      state.muted = !state.muted;
      audio.volume = state.muted ? 0 : state.volume / 100;
      els.mute.setAttribute("aria-pressed", String(state.muted));
      els.mute.classList.toggle("is-muted", state.muted);
      persist();
    });
  }

  if (els.volume) {
    els.volume.value = String(state.volume);
    els.volume.addEventListener("input", function () {
      state.volume = Number(els.volume.value) || 0;
      if (!state.muted) audio.volume = state.volume / 100;
      persist();
    });
  }

  /* 进度条：按下就跳，拖动跟着走 */
  if (els.seek) {
    var dragging = false;
    function seekTo(clientX) {
      var rect = els.seek.getBoundingClientRect();
      var ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
      var duration = audio.duration;
      if (isFinite(duration) && duration > 0) {
        var time = ratio * duration;
        audio.currentTime = time;
        if (els.seekFill) els.seekFill.style.width = (ratio * 100).toFixed(2) + "%";
        if (els.seekKnob) els.seekKnob.style.left = (ratio * 100).toFixed(2) + "%";
        if (els.time) els.time.textContent = mmss(time);
      }
    }
    els.seek.addEventListener("pointerdown", function (event) {
      dragging = true;
      els.seek.setPointerCapture && els.seek.setPointerCapture(event.pointerId);
      seekTo(event.clientX);
    });
    els.seek.addEventListener("pointermove", function (event) {
      if (dragging) seekTo(event.clientX);
    });
    els.seek.addEventListener("pointerup", function () { dragging = false; });
    els.seek.addEventListener("pointercancel", function () { dragging = false; });
    els.seek.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      var delta = event.key === "ArrowLeft" ? -5 : 5;
      audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + delta));
    });
  }

  /* 搜索 */
  if (els.form) {
    els.form.addEventListener("submit", function (event) {
      event.preventDefault();
      var query = text(els.input && els.input.value);
      if (!query) return;
      setTab("search");
      search(query).catch(function () {});
    });
  }
  if (els.input) {
    els.input.addEventListener("input", function () {
      if (els.clear) els.clear.hidden = !text(els.input.value);
    });
  }
  if (els.clear) {
    els.clear.addEventListener("click", function () {
      if (els.input) els.input.value = "";
      els.clear.hidden = true;
      els.input.focus();
    });
  }
  if (els.quick) {
    els.quick.addEventListener("click", function (event) {
      var button = event.target.closest("[data-music-query]");
      if (!button) return;
      var query = button.getAttribute("data-music-query");
      if (els.input) els.input.value = query;
      if (els.clear) els.clear.hidden = false;
      setTab("search");
      search(query).catch(function () {});
    });
  }

  /* 列表点击 */
  function onListClick(event) {
    var playBtn = event.target.closest("[data-music-play]");
    var addBtn = event.target.closest("[data-music-add]");
    var removeBtn = event.target.closest("[data-music-remove]");
    var row = event.target.closest("[data-music-row]");

    if (addBtn) {
      var add = state.results[Number(addBtn.dataset.musicAdd)];
      if (!add) return;
      addToQueue(add);
      setSource("加进队列了", "ok");
      return;
    }
    if (removeBtn) {
      removeFromQueue(Number(removeBtn.dataset.musicRemove));
      return;
    }
    if (playBtn) {
      var index = Number(playBtn.dataset.musicPlay);
      var list = playBtn.closest("#music-queue") ? "queue" : "search";
      var track = list === "queue" ? state.queue[index] : state.results[index];
      if (!track) return;
      if (list === "queue" && index === state.index) {
        toggle();
        return;
      }
      var at = addToQueue(track);
      select(at, true);
      return;
    }
    if (row) {
      var rowIndex = Number(row.dataset.musicRow);
      var inQ = row.closest("#music-queue");
      var picked = inQ ? state.queue[rowIndex] : state.results[rowIndex];
      if (!picked) return;
      var slot = addToQueue(picked);
      if (slot === state.index && !audio.paused) toggle();
      else select(slot, true);
    }
  }
  if (els.results) els.results.addEventListener("click", onListClick);
  if (els.queue) els.queue.addEventListener("click", onListClick);

  if (els.queueClear) {
    els.queueClear.addEventListener("click", clearQueue);
  }

  if (els.lyricBox) {
    els.lyricBox.addEventListener("click", function (event) {
      var line = event.target.closest("[data-music-line]");
      if (!line) return;
      var row = state.lyric[Number(line.dataset.musicLine)];
      if (!row) return;
      audio.currentTime = row.t;
      if (audio.paused) audio.play().catch(function () {});
    });
  }

  /* ---------------- 面板 ---------------- */
  function setTab(name) {
    state.tab = name;
    els.tabs.forEach(function (tab) {
      var on = tab.dataset.musicTab === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    els.panes.forEach(function (pane) {
      pane.hidden = pane.dataset.pane !== name;
    });
    if (name === "queue") paintQueue();
    if (name === "lyric") syncLyric(true);
    if (name === "mine") paintMine();
  }

  els.tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { setTab(tab.dataset.musicTab); });
  });

  /* ---------------- 我的：登录自己的网易云 ---------------- */
  var NE_URL = window.QISH_NETEASE_URL || "https://gmrzngjwwqftkwatrqcd.supabase.co/functions/v1/netease";
  var NE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtcnpuZ2p3d3FmdGt3YXRycWNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxNzM1NjMsImV4cCI6MjEwMjc0OTU2M30.iy-RrMQ-hg6-r0Y0RKkmxq3pBPbPmjkq2piifrcRh1M";
  var NE_COOKIE_KEY = "qish-ne-cookie-v1";

  var mine = {
    cookie: "",
    profile: null,
    playlists: [],
    key: "",
    poll: 0,
    loaded: false
  };
  try { mine.cookie = window.localStorage.getItem(NE_COOKIE_KEY) || ""; } catch (error) { mine.cookie = ""; }

  var neEls = {
    login: document.getElementById("ne-login"),
    note: document.getElementById("ne-note"),
    qrWrap: document.getElementById("ne-qr-wrap"),
    qrImg: document.getElementById("ne-qr-img"),
    qrState: document.getElementById("ne-qr-state"),
    loginBtn: document.getElementById("ne-login-btn"),
    cookieBtn: document.getElementById("ne-cookie-btn"),
    cookie: document.getElementById("ne-cookie"),
    cookieInput: document.getElementById("ne-cookie-input"),
    cookieSave: document.getElementById("ne-cookie-save"),
    me: document.getElementById("ne-me"),
    avatar: document.getElementById("ne-avatar"),
    name: document.getElementById("ne-name"),
    vip: document.getElementById("ne-vip"),
    logout: document.getElementById("ne-logout"),
    plNote: document.getElementById("ne-pl-note"),
    pl: document.getElementById("ne-pl")
  };

  function saveNeCookie(value) {
    mine.cookie = value || "";
    try {
      if (mine.cookie) window.localStorage.setItem(NE_COOKIE_KEY, mine.cookie);
      else window.localStorage.removeItem(NE_COOKIE_KEY);
    } catch (error) { /* 忽略 */ }
  }

  function neApi(action, extra) {
    var body = { action: action, cookie: mine.cookie };
    if (extra) Object.keys(extra).forEach(function (k) { body[k] = extra[k]; });
    return fetch(NE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: NE_ANON,
        Authorization: "Bearer " + NE_ANON
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return { ok: false, message: "函数没回 JSON（检查部署）" }; });
    }, function () {
      return { ok: false, message: "连不上代理函数" };
    });
  }

  function neTrack(row) {
    var track = {
      id: String(row.id || ""),
      title: row.title || "",
      artist: row.artist || "",
      album: row.album || "",
      cover: row.cover || "",
      direct: "",
      lyricUrl: "",
      picId: "",
      lyricId: "",
      urlId: String(row.id || ""),
      via: "ne"
    };
    track.key = trackKey(track);
    return track;
  }

  function paintMine() {
    if (!neEls.me) return;
    var logged = !!mine.cookie;
    neEls.login.hidden = logged;
    neEls.me.hidden = !logged;
    if (logged && !mine.loaded) loadMine();
  }

  function loadMine() {
    if (!mine.cookie) return Promise.resolve();
    return neApi("me").then(function (res) {
      if (!res.ok) {
        if (neEls.note) neEls.note.textContent = res.message || "登录失效了";
        saveNeCookie("");
        paintMine();
        return;
      }
      if (res.cookie) saveNeCookie(res.cookie);
      mine.profile = res.profile || null;
      if (neEls.name) neEls.name.textContent = (mine.profile && mine.profile.name) || "网易云用户";
      if (neEls.avatar && mine.profile) {
        neEls.avatar.src = mine.profile.avatar || "";
        neEls.avatar.hidden = !mine.profile.avatar;
      }
      if (neEls.vip) neEls.vip.textContent = mine.profile && mine.profile.vip ? "黑胶" : "普通";
      mine.loaded = true;
      return neApi("playlists", { uid: mine.profile && mine.profile.uid }).then(function (out) {
        if (!out.ok) return;
        mine.playlists = out.playlist || [];
        paintPlaylists();
      });
    });
  }

  function paintPlaylists() {
    if (!neEls.pl) return;
    if (!mine.playlists.length) {
      if (neEls.plNote) neEls.plNote.textContent = "没读到歌单";
      neEls.pl.innerHTML = "";
      return;
    }
    if (neEls.plNote) neEls.plNote.textContent = "我的歌单 · " + mine.playlists.length + " 个，点一个换成队列";
    neEls.pl.innerHTML = mine.playlists.map(function (p, i) {
      return '<li class="ne-pl-item" data-ne-pl="' + i + '">' +
        '<span class="ne-pl-cover">' + (p.cover ? '<img src="' + esc(p.cover) + '" alt="" loading="lazy">' : "") + "</span>" +
        '<span class="ne-pl-text"><b>' + esc(p.name) + "</b><i>" + (p.count || 0) + " 首</i></span>" +
        '<span class="ne-pl-go">换成队列</span>' +
        "</li>";
    }).join("");
  }

  function loadPlaylist(index) {
    var pl = mine.playlists[index];
    if (!pl) return;
    if (neEls.plNote) neEls.plNote.textContent = "正在读「" + pl.name + "」…";
    neApi("playlist", { id: pl.id }).then(function (res) {
      if (!res.ok || !res.tracks || !res.tracks.length) {
        if (neEls.plNote) neEls.plNote.textContent = "这个歌单没读到：" + (res.message || "空的");
        return;
      }
      var tracks = res.tracks.map(neTrack).filter(function (t) { return t.id; });
      state.queue = tracks.slice(0, MAX_QUEUE);
      state.index = -1;
      state.urlCache = {};
      paintQueue();
      paintNow();
      persist();
      select(0, true);
      setSource("队列：" + pl.name, "ok");
      if (neEls.plNote) neEls.plNote.textContent = "「" + pl.name + "」" + tracks.length + " 首，已经换成队列";
    });
  }

  function stopPoll() {
    if (mine.poll) {
      window.clearInterval(mine.poll);
      mine.poll = 0;
    }
  }

  function startQr() {
    stopPoll();
    if (neEls.qrState) neEls.qrState.textContent = "拿二维码…";
    if (neEls.qrWrap) neEls.qrWrap.hidden = false;
    neApi("qrkey").then(function (res) {
      if (!res.ok || !res.key) {
        if (neEls.qrState) neEls.qrState.textContent = res.message || "拿不到二维码";
        return;
      }
      mine.key = res.key;
      if (neEls.qrImg) {
        neEls.qrImg.src = "https://api.qrserver.com/v1/create-qr-code/?size=176x176&margin=8&data=" +
          encodeURIComponent("https://music.163.com/login?codekey=" + res.key);
      }
      if (neEls.qrState) neEls.qrState.textContent = "扫一下，再在手机上点确认";
      mine.poll = window.setInterval(checkQr, 2200);
    });
  }

  function checkQr() {
    if (!mine.key) { stopPoll(); return; }
    neApi("qrcheck", { key: mine.key }).then(function (res) {
      var code = Number(res.code || 0);
      if (code === 801) {
        if (neEls.qrState) neEls.qrState.textContent = "等扫码…";
        return;
      }
      if (code === 802) {
        if (neEls.qrState) neEls.qrState.textContent = "扫到了，手机上点确认";
        return;
      }
      if (code === 800) {
        stopPoll();
        if (neEls.qrState) neEls.qrState.textContent = "二维码过时了，再点一次";
        return;
      }
      if (code === 803) {
        stopPoll();
        saveNeCookie(res.cookie || "");
        mine.loaded = false;
        if (neEls.qrWrap) neEls.qrWrap.hidden = true;
        if (neEls.note) neEls.note.textContent = "登录上了";
        paintMine();
        setSource("网易云：已登录", "ok");
        state.urlCache = {};
      }
    });
  }

  if (neEls.loginBtn) {
    neEls.loginBtn.addEventListener("click", function () {
      neEls.loginBtn.disabled = true;
      window.setTimeout(function () { neEls.loginBtn.disabled = false; }, 1500);
      startQr();
    });
  }
  if (neEls.cookieBtn) {
    neEls.cookieBtn.addEventListener("click", function () {
      if (!neEls.cookie) return;
      neEls.cookie.hidden = !neEls.cookie.hidden;
      if (!neEls.cookie.hidden && neEls.cookieInput) neEls.cookieInput.focus({ preventScroll: true });
    });
  }
  if (neEls.cookieSave) {
    neEls.cookieSave.addEventListener("click", function () {
      var raw = neEls.cookieInput ? neEls.cookieInput.value.trim() : "";
      var hit = raw.match(/MUSIC_U=([^;\s]+)/);
      if (!hit) {
        if (neEls.note) neEls.note.textContent = "没看到 MUSIC_U，整段 Cookie 发来也行";
        return;
      }
      saveNeCookie("MUSIC_U=" + hit[1]);
      stopPoll();
      mine.loaded = false;
      if (neEls.qrWrap) neEls.qrWrap.hidden = true;
      paintMine();
    });
  }
  if (neEls.logout) {
    neEls.logout.addEventListener("click", function () {
      saveNeCookie("");
      stopPoll();
      mine.profile = null;
      mine.playlists = [];
      mine.loaded = false;
      if (neEls.pl) neEls.pl.innerHTML = "";
      paintMine();
    });
  }
  if (neEls.pl) {
    neEls.pl.addEventListener("click", function (event) {
      var row = event.target.closest("[data-ne-pl]");
      if (!row) return;
      loadPlaylist(Number(row.getAttribute("data-ne-pl")));
    });
  }

  /* 一打开就有封面可看：队列空的时候先无声预载一批歌，不自动放音 */
  var WARM_TEXT = "ヨルシカ";
  var warmed = false;
  function warmUp() {
    if (warmed || state.queue.length) return;
    warmed = true;
    var run = typeof imtoSearch === "function" ? imtoSearch(WARM_TEXT) : Promise.reject(new Error("no"));
    run.catch(function () { return vkeysSearch(WARM_TEXT); })
      .then(function (list) {
        if (!list || !list.length || state.queue.length) return;
        state.queue = list.slice(0, 24);
        state.index = 0;
        paintQueueCount();
        paintQueue();
        paintNow();
        persist();
        setSource("待播放 · 点一下播放", "idle");
        if (!state.query && !state.results.length) setTab("queue");
      })
      .catch(function () { /* 接口全挂就算了，界面照旧 */ });
  }

  function open() {
    stage.hidden = false;
    document.body.classList.add("modal-open");
    paintNow();
    paintResults();
    paintMine();
    warmUp();
    fillCovers();
    if (els.input) window.setTimeout(function () { els.input.focus({ preventScroll: true }); }, 120);
  }

  function close() {
    stage.hidden = true;
    document.body.classList.remove("modal-open");
  }

  /* ---------------- 存档 ---------------- */
  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        queue: state.queue.slice(0, MAX_QUEUE).map(function (track) {
          return {
            key: track.key, id: track.id, title: track.title, artist: track.artist, album: track.album,
            cover: track.cover, direct: track.direct, lyricUrl: track.lyricUrl,
            picId: track.picId, lyricId: track.lyricId, urlId: track.urlId, via: track.via
          };
        }),
        index: state.index,
        mode: state.mode,
        volume: state.volume,
        muted: state.muted
      }));
    } catch (error) { /* 隐私模式 */ }
  }

  function restore() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (error) { raw = null; }
    if (!raw) return;
    try {
      var data = JSON.parse(raw);
      if (Array.isArray(data.queue)) {
        state.queue = data.queue.filter(function (track) { return track && track.title && track.key; });
      }
      if (typeof data.index === "number") state.index = data.index;
      if (data.mode && MODE_TEXT[data.mode]) state.mode = data.mode;
      if (typeof data.volume === "number") state.volume = Math.max(0, Math.min(100, data.volume));
      state.muted = !!data.muted;
    } catch (error) { /* 坏档就从头来 */ }
  }

  /* ---------------- 声波 ---------------- */
  function buildWave() {
    if (!els.wave) return;
    var frag = document.createDocumentFragment();
    var pattern = [10, 22, 34, 16, 28, 42, 18, 32, 12, 26, 40, 20, 30, 14, 36, 24, 44, 18, 28, 12, 34, 22, 16, 30, 38, 20];
    pattern.forEach(function (base, i) {
      var bar = document.createElement("i");
      bar.style.height = (base + Math.random() * 6).toFixed(0) + "px";
      bar.style.animationDelay = (-Math.random() * 1.4).toFixed(2) + "s";
      bar.style.animationDuration = (1 + Math.random() * 0.9).toFixed(2) + "s";
      bar.style.opacity = (0.55 + (i % 5) * 0.09).toFixed(2);
      frag.appendChild(bar);
    });
    els.wave.replaceChildren(frag);
    els.wave.classList.add("is-paused");
  }

  /* ---------------- 启动 ---------------- */
  restore();
  loadCovers();
  buildWave();
  if (els.mode) {
    els.mode.textContent = MODE_TEXT[state.mode];
    els.mode.setAttribute("aria-pressed", String(state.mode !== "list"));
  }
  if (els.volume) els.volume.value = String(state.volume);
  audio.volume = state.muted ? 0 : state.volume / 100;
  paintNow();
  paintQueue();
  setTab("search");
  paintProgress();

  if (window.navigator && window.navigator.mediaSession) {
    try {
      window.navigator.mediaSession.setActionHandler("play", function () { toggle(); });
      window.navigator.mediaSession.setActionHandler("pause", function () { toggle(); });
      window.navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
      window.navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
    } catch (error) { /* 老浏览器 */ }
  }

  window.QISH_MUSIC = {
    get tracks() {
      return state.queue.map(function (track) {
        return { title: track.title, artist: track.artist };
      });
    }
  };

  window.__QISH_MUSIC__ = {
    get playing() { return state.playing; },
    get current() { return current(); },
    get queue() { return state.queue.slice(); },
    get results() { return state.results.slice(); },
    get mode() { return state.mode; },
    open: open,
    close: close,
    search: search,
    select: function (index) { select(Number(index) || 0, true); },
    selectAndOpen: function (index) {
      open();
      select(Number(index) || 0, true);
    },
    toggle: toggle,
    next: function () { step(1); },
    prev: function () { step(-1); },
    setTab: setTab,
    add: function (track) { return addToQueue(track || {}); },
    clearQueue: clearQueue,
    setMode: function (mode) {
      if (!MODE_TEXT[mode]) return state.mode;
      state.mode = mode;
      if (els.mode) els.mode.textContent = MODE_TEXT[mode];
      persist();
      return state.mode;
    },
    feed: function (list) {
      var rows = Array.isArray(list) ? list : [list];
      rows.forEach(function (track) {
        if (!track || !track.title) return;
        var item = {
          key: track.key || trackKey(track),
          id: track.id || "", title: track.title,
          artist: track.artist || "", album: track.album || "",
          cover: track.cover || "", direct: track.direct || "",
          lyricUrl: track.lyricUrl || "", picId: track.picId || "",
          lyricId: track.lyricId || "", urlId: track.urlId || track.id || "",
          via: track.via || ""
        };
        addToQueue(item);
      });
      if (state.index < 0 && state.queue.length) select(0, true);
    }
  };
})();
