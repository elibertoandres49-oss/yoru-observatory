/* ============================================================================
   NETEASE PLAYER · 网易云播放器（v15）
   旧的本地收音机整体删掉，改成网易云：搜索 → 播 → 队列 → 歌词。
   接口是公开镜像：gdstudio（搜索/地址/封面/歌词），不通时退到 i-meto（搜索）
   和 injahow meting（地址/封面/歌词）。
   ========================================================================== */
(function () {
  "use strict";

  var GD = "https://music-api.gdstudio.xyz/api.php";
  var METO = "https://api.i-meto.com/meting/api";
  var METING = "https://api.injahow.cn/meting/";
  var VKEYS = "https://api.vkeys.cn/v2/music/netease";
  var KEY = "qish-music-v2";
  var CACHE_TTL = 30 * 60 * 1000;
  var MAX_QUEUE = 40;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(value, min, max) { return value < min ? min : value > max ? max : value; }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    return Math.floor(sec / 60) + ":" + pad(Math.floor(sec % 60));
  }

  var audio = $("#music-audio");
  var dock = $("#music-dock");
  var stage = $("#music-stage");
  if (!audio || !dock || !stage) return;

  var els = {
    open: $("#music-open"),
    coverImg: $("#music-cover-img"),
    title: $("#music-title"),
    artist: $("#music-artist"),
    miniPlay: $("#music-play"),
    miniPrev: $("#music-prev"),
    miniNext: $("#music-next"),

    close: $("#music-close"),
    source: $("#music-source"),
    art: $("#music-art"),
    artImg: $("#music-art-img"),
    nowTitle: $("#music-now-title"),
    nowArtist: $("#music-now-artist"),
    nowAlbum: $("#music-now-album"),
    seek: $("#music-seek"),
    seekFill: $("#music-seek-fill"),
    seekKnob: $("#music-seek-knob"),
    time: $("#music-time"),
    mode: $("#music-mode"),
    prev: $("#music-prev2"),
    play: $("#music-play2"),
    next: $("#music-next2"),
    volume: $("#music-volume"),

    form: $("#music-search"),
    input: $("#music-search-input"),
    quick: $("#music-quick"),
    tabs: $$(".music-tab"),
    panes: $$(".music-pane"),
    results: $("#music-results"),
    searchNote: $("#music-search-note"),
    queue: $("#music-queue"),
    lyricNote: $("#music-lyric-note"),
    lyricBox: $("#music-lyric-box"),
    nowLyric: $("#music-now-lyric"),
    wave: $("#music-wave")
  };

  var state = {
    queue: [],
    index: -1,
    mode: "list",
    volume: 0.78,
    playing: false,
    open: false,
    tab: "search",
    results: [],
    resultsFor: "",
    searchBusy: false,
    lyric: [],
    lyricIndex: -1,
    loadToken: 0,
    failures: 0,
    seeded: false,
    label: ""
  };
  var MODES = ["list", "one", "shuffle"];
  var MODE_TEXT = { list: "列表循环", one: "单曲循环", shuffle: "随机" };

  /* ---------- 网络 ---------- */
  function fetchText(url, timeout) {
    var ctrl = typeof window.AbortController === "function" ? new window.AbortController() : null;
    var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, timeout || 9000);
    var init = { cache: "no-store" };
    if (ctrl) init.signal = ctrl.signal;
    return fetch(url, init).then(function (res) {
      return res.text().then(function (text) {
        window.clearTimeout(timer);
        if (!res.ok) throw new Error("HTTP " + res.status);
        return text;
      });
    }, function (err) {
      window.clearTimeout(timer);
      throw err;
    });
  }

  function asJSON(text) {
    try { return JSON.parse(text); } catch (error) { return null; }
  }

  function withRetry(makeUrl, tries) {
    var attempt = 0;
    var limit = tries || 2;
    function run() {
      attempt += 1;
      return fetchText(makeUrl()).catch(function (error) {
        if (attempt >= limit) throw error;
        return new Promise(function (resolve) { window.setTimeout(resolve, 420 * attempt); }).then(run);
      });
    }
    return run();
  }

  function q(value) { return encodeURIComponent(String(value == null ? "" : value)); }

  /* 几个公开镜像都不稳，谁先回来用谁 */
  function firstOf(makeTasks) {
    return new Promise(function (resolve, reject) {
      var pending = makeTasks.length;
      var done = false;
      var firstError = null;
      if (!pending) { reject(new Error("no provider")); return; }
      makeTasks.forEach(function (make) {
        make().then(function (value) {
          if (done) return;
          done = true;
          resolve(value);
        }, function (error) {
          if (!firstError) firstError = error;
          pending -= 1;
          if (!pending && !done) reject(firstError);
        });
      });
    });
  }

  /* ---------- 接口：搜索 ---------- */
  function mapGD(rows) {
    return rows.map(function (row) {
      return {
        id: String(row.id),
        urlId: String(row.url_id || row.id),
        picId: row.pic_id ? String(row.pic_id) : "",
        lyricId: String(row.lyric_id || row.id),
        title: String(row.name || "未知"),
        artist: Array.isArray(row.artist) ? row.artist.join(" / ") : String(row.artist || "网易云"),
        album: String(row.album || ""),
        cover: "",
        direct: "",
        lyricUrl: ""
      };
    });
  }

  function mapMeto(rows) {
    return rows.filter(function (row) {
      return /[?&]id=(\d+)/.test(String(row.url || ""));
    }).map(function (row) {
      var hit = /[?&]id=(\d+)/.exec(String(row.url || ""));
      var id = hit ? hit[1] : "";
      return {
        id: id || String(row.title || ""),
        urlId: id,
        picId: "",
        lyricId: id,
        title: String(row.title || "未知"),
        artist: String(row.author || "网易云"),
        album: "",
        cover: "",
        direct: "",
        lyricUrl: ""
      };
    });
  }

  function gdSearch(keyword) {
    return withRetry(function () {
      return GD + "?types=search&source=netease&name=" + q(keyword) + "&count=30&pages=1";
    }, 1).then(function (text) {
      var data = asJSON(text);
      if (!Array.isArray(data) || !data.length) throw new Error("empty");
      return mapGD(data);
    });
  }

  function metoSearch(keyword) {
    return withRetry(function () {
      return METO + "?server=netease&type=search&id=" + q(keyword);
    }, 1).then(function (text) {
      var data = asJSON(text);
      if (!Array.isArray(data) || !data.length) throw new Error("empty");
      return mapMeto(data);
    });
  }

  function vkeysSearch(keyword) {
    return withRetry(function () {
      return VKEYS + "?word=" + q(keyword) + "&num=20";
    }, 1).then(function (text) {
      var data = asJSON(text);
      if (!data || Number(data.code) !== 200 || !Array.isArray(data.data) || !data.data.length) throw new Error("empty");
      return data.data.map(function (row) {
        return {
          id: String(row.id),
          urlId: String(row.id),
          picId: "",
          lyricId: String(row.id),
          title: String(row.song || row.name || "未知"),
          artist: String(row.singer || row.artist || "网易云"),
          album: String(row.album || ""),
          cover: String(row.cover || ""),
          direct: "",
          lyricUrl: ""
        };
      });
    });
  }

  function cacheKey(keyword) { return KEY + "-s:" + keyword; }

  function readCache(keyword) {
    try {
      var raw = window.localStorage.getItem(cacheKey(keyword));
      if (!raw) return null;
      var saved = asJSON(raw);
      if (!saved || !Array.isArray(saved.list) || !saved.list.length) return null;
      if (Date.now() - Number(saved.at || 0) > CACHE_TTL) return null;
      return saved.list;
    } catch (error) { return null; }
  }

  function writeCache(keyword, list) {
    try { window.localStorage.setItem(cacheKey(keyword), JSON.stringify({ at: Date.now(), list: list })); } catch (error) { /* 满就算了 */ }
  }

  /* 有的镜像不给封面 id，等它回来再补一次，别卡住搜索 */
  function normTitle(text) {
    return String(text || "").toLowerCase().replace(/[\s\-_·・（）()\[\]【】]/g, "");
  }

  function enrichCovers(list, word) {
    if (!Array.isArray(list) || !list.length) return;
    var need = list.filter(function (track) { return !track.cover && !track.picId; });
    if (!need.length) return;
    vkeysSearch(word).catch(function () { return gdSearch(word); }).then(function (extra) {
      if (!Array.isArray(extra) || !extra.length) return;
      var map = {};
      extra.forEach(function (track) { map[normTitle(track.title)] = track; });
      var hit = 0;
      list.forEach(function (track) {
        if (track.cover || track.picId) return;
        var found = map[normTitle(track.title)];
        if (!found) return;
        if (found.cover) { track.cover = found.cover; hit += 1; }
        if (found.picId) track.picId = found.picId;
        if (found.album && !track.album) track.album = found.album;
      });
      if (!hit) return;
      writeCache(word, list);
      renderResults();
      var now = current();
      if (!now || now.cover) return;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === now.id) {
          now.cover = list[i].cover || now.cover;
          now.picId = list[i].picId || now.picId;
          break;
        }
      }
      if (!now.cover && !now.picId) return;
      resolveCover(now).then(function (cover) {
        now.cover = cover || now.cover;
        paintTrack(now, cover);
        persist();
      });
    }).catch(function () { /* 补不到就留唱片 */ });
  }

  function neteaseSearch(keyword) {
    return firstOf([
      function () { return gdSearch(keyword); },
      function () { return metoSearch(keyword); },
      function () { return vkeysSearch(keyword); }
    ]);
  }

  /* ---------- 接口：地址 / 封面 / 歌词 ---------- */
  var GD_BUDGET = 4600;
  var URL_TTL = 25 * 60 * 1000;

  /* 给一路接口限时：到点先走备用，主接口慢就认慢 */
  function budget(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = window.setTimeout(function () { reject(new Error("slow")); }, ms || GD_BUDGET);
      promise.then(function (value) {
        window.clearTimeout(timer);
        resolve(value);
      }, function (error) {
        window.clearTimeout(timer);
        reject(error);
      });
    });
  }

  function streamUrl(id) {
    return METING + "?type=url&id=" + q(id) + "&server=netease";
  }

  function cacheKeyUrl(id) { return KEY + "-u:" + id; }

  function readUrl(id) {
    try {
      var raw = window.localStorage.getItem(cacheKeyUrl(id));
      if (!raw) return "";
      var saved = asJSON(raw);
      if (!saved || !saved.url) return "";
      if (Date.now() - Number(saved.at || 0) > URL_TTL) return "";
      return String(saved.url);
    } catch (error) { return ""; }
  }

  function writeUrl(id, url, label) {
    try { window.localStorage.setItem(cacheKeyUrl(id), JSON.stringify({ url: url, label: label || "", at: Date.now() })); } catch (error) { /* 满就算了 */ }
  }

  function gdApi(query, seconds) {
    return withRetry(function () { return GD + "?" + query; }, 1).then(function (text) {
      var data = asJSON(text);
      if (!data) throw new Error("bad json");
      return data;
    }).then(function (data) { return budget(Promise.resolve(data), seconds || 1); });
  }

  /* 顺序：直链 → 本地缓存 → gdstudio 直链（限时）→ meting 流地址 */
  function resolveAudio(track) {
    if (track.direct) return Promise.resolve({ url: track.direct, label: "网易云 · 外链" });
    if (!track.urlId) return Promise.reject(new Error("no id"));
    var cached = readUrl(track.urlId);
    if (cached) return Promise.resolve({ url: cached, label: "网易云 · 秒开" });
    return budget(withRetry(function () {
      return GD + "?types=url&source=netease&id=" + q(track.urlId) + "&br=320000";
    }, 1).then(function (text) {
      var data = asJSON(text);
      if (data && data.url) return String(data.url);
      throw new Error("no url");
    }), GD_BUDGET).then(function (url) {
      writeUrl(track.urlId, url, "320k");
      return { url: url, label: "网易云 · 320k" };
    }).catch(function () {
      /* meting 直接吐音频流，当地址用；起播要几秒，先挂上去 */
      return { url: streamUrl(track.urlId), label: "网易云 · 流" };
    });
  }

  function resolveCover(track) {
    if (track.cover) return Promise.resolve(track.cover);
    if (track.picId) {
      return budget(withRetry(function () {
        return GD + "?types=pic&source=netease&id=" + q(track.picId) + "&size=500";
      }, 1).then(function (text) {
        var data = asJSON(text);
        if (data && data.url) return String(data.url);
        throw new Error("no pic");
      }), GD_BUDGET).catch(function () {
        return METING + "?type=pic&id=" + q(track.picId) + "&server=netease";
      }).catch(function () { return ""; });
    }
    /* 只有 picId 能出封面；拿曲目 id 硬凑会 404，不如留唱片 */
    return Promise.resolve("");
  }

  function resolveLyric(track) {
    if (track.lyricUrl) return fetchText(track.lyricUrl, 10000).catch(function () { return ""; });
    if (!track.lyricId) return Promise.resolve("");
    var viaMeting = fetchText(METING + "?type=lrc&id=" + q(track.lyricId) + "&server=netease", 9000).catch(function () { return ""; });
    var viaGd = budget(withRetry(function () {
      return GD + "?types=lyric&source=netease&id=" + q(track.lyricId);
    }, 1).then(function (text) {
      var data = asJSON(text);
      if (data && typeof data.lyric === "string" && data.lyric) return data.lyric;
      throw new Error("no lyric");
    }), GD_BUDGET).catch(function () { return ""; });
    return Promise.all([viaGd, viaMeting]).then(function (pair) {
      if (pair[0]) return String(pair[0]);
      return String(pair[1] || "");
    });
  }

  /* ---------- 歌词 ---------- */
  function parseLrc(text) {
    var out = [];
    String(text || "").split(/\r?\n/).forEach(function (line) {
      var hit = /^\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]\s*(.*)$/.exec(line.trim());
      if (!hit) return;
      var body = hit[4].trim();
      if (!body) return;
      var sec = Number(hit[1]) * 60 + Number(hit[2]) + (hit[3] ? Number("0." + hit[3]) : 0);
      out.push({ t: sec, text: body });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  function renderLyric() {
    if (!els.lyricBox) return;
    if (!state.lyric.length) {
      els.lyricBox.replaceChildren();
      els.lyricNote.textContent = "这首歌没有歌词。";
      els.lyricNote.hidden = false;
      return;
    }
    els.lyricNote.hidden = true;
    var frag = document.createDocumentFragment();
    state.lyric.forEach(function (line, i) {
      var p = document.createElement("p");
      p.className = "music-lyric-line";
      p.dataset.at = String(i);
      p.textContent = line.text;
      frag.appendChild(p);
    });
    els.lyricBox.replaceChildren(frag);
    state.lyricIndex = -1;
  }

  function trimLine(text) {
    var cut = String(text || "").split(/[（(]/)[0].trim();
    if (cut.length > 26) cut = cut.slice(0, 26) + "…";
    return cut;
  }

  function paintNowLyric(index) {
    if (!els.nowLyric) return;
    if (index < 0 || !state.lyric[index]) { els.nowLyric.textContent = ""; return; }
    els.nowLyric.textContent = trimLine(state.lyric[index].text);
  }

  function syncLyric(time) {
    if (!state.lyric.length) { paintNowLyric(-1); return; }
    var near = -1;
    for (var n = 0; n < state.lyric.length; n += 1) {
      if (state.lyric[n].t <= time + 0.12) near = n; else break;
    }
    paintNowLyric(near);
    if (state.tab !== "lyric") return;
    var index = near;
    if (index === state.lyricIndex) return;
    state.lyricIndex = index;
    var lines = els.lyricBox ? els.lyricBox.children : [];
    for (var j = 0; j < lines.length; j += 1) lines[j].classList.toggle("is-on", j === index);
    var on = lines[index];
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  /* ---------- 声波 ---------- */
  function buildWave() {
    if (!els.wave) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 30; i += 1) {
      var bar = document.createElement("i");
      bar.style.animationDelay = (-Math.random() * 1.1).toFixed(2) + "s";
      bar.style.animationDuration = (0.9 + Math.random() * 0.8).toFixed(2) + "s";
      bar.style.height = (44 + Math.random() * 56).toFixed(0) + "%";
      frag.appendChild(bar);
    }
    els.wave.replaceChildren(frag);
  }

  function paintWave() {
    if (!els.wave) return;
    els.wave.classList.toggle("is-paused", audio.paused);
  }

  /* ---------- 播放状态 ---------- */
  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        queue: state.queue.slice(0, MAX_QUEUE).map(function (track) {
          return {
            id: track.id, urlId: track.urlId, picId: track.picId, lyricId: track.lyricId,
            title: track.title, artist: track.artist, album: track.album,
            cover: track.cover, direct: track.direct, lyricUrl: track.lyricUrl
          };
        }),
        index: state.index,
        mode: state.mode,
        volume: state.volume
      }));
    } catch (error) { /* 隐私模式 */ }
  }

  function loadState() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (error) { raw = null; }
    if (!raw) return;
    var saved = asJSON(raw);
    if (!saved) return;
    if (Array.isArray(saved.queue)) {
      state.queue = saved.queue.filter(function (track) {
        return track && track.title && (track.urlId || track.direct);
      }).slice(0, MAX_QUEUE);
      if (!state.queue.length) state.index = -1;
      else if (Number.isInteger(saved.index) && saved.index >= 0 && saved.index < state.queue.length) state.index = saved.index;
      else state.index = 0;
    }
    if (MODES.indexOf(saved.mode) >= 0) state.mode = saved.mode;
    if (typeof saved.volume === "number") state.volume = clamp(saved.volume, 0, 1);
  }

  function current() {
    return state.index >= 0 && state.index < state.queue.length ? state.queue[state.index] : null;
  }

  var srcTimer = 0;
  function setSource(text, modeName) {
    if (!els.source) return;
    modeName = modeName || "idle";
    if (els.source.textContent === text && els.source.dataset.state === modeName) return;
    els.source.textContent = text;
    els.source.dataset.state = modeName;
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
    if (!on) state.playing = false;
    refreshRows();
    document.dispatchEvent(new CustomEvent("qish:music", { detail: { playing: !!on, title: (current() || {}).title || "" } }));
  }

  /* v16.3：列表里正在放的那首，按钮显示“暂停” */
  function refreshRows() {
    var now = current();
    [els.results, els.queue].forEach(function (list) {
      if (!list) return;
      var rows = list.querySelectorAll(".music-row");
      for (var i = 0; i < rows.length; i += 1) {
        var row = rows[i];
        var on = !!(now && now.id === row.dataset.musicId);
        row.classList.toggle("is-on", on);
        var button = row.querySelector(".music-row-play");
        if (!button) continue;
        var playing = on && !audio.paused;
        button.textContent = playing ? "暂停" : "播放";
        button.setAttribute("aria-label", (playing ? "暂停 " : "播放 ") + ((now && now.title) || ""));
      }
    });
  }

  function updateTime() {
    var duration = audio.duration;
    var ratio = isFinite(duration) && duration > 0 ? audio.currentTime / duration : 0;
    if (els.seekFill) els.seekFill.style.width = (ratio * 100).toFixed(2) + "%";
    if (els.seekKnob) els.seekKnob.style.left = (ratio * 100).toFixed(2) + "%";
    if (els.seek) els.seek.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    if (els.time) els.time.textContent = formatTime(audio.currentTime) + " / " + formatTime(duration);
    syncLyric(audio.currentTime);
  }

  function applyCover(url, imageEl, wrapEl) {
    if (!url) {
      if (imageEl) { imageEl.hidden = true; imageEl.removeAttribute("src"); }
      if (wrapEl) wrapEl.classList.remove("has-cover");
      return;
    }
    if (imageEl) {
      imageEl.onload = function () {
        imageEl.hidden = false;
        if (wrapEl) wrapEl.classList.add("has-cover");
      };
      imageEl.onerror = function () { imageEl.hidden = true; };
      imageEl.src = url;
    }
  }

  function paintTrack(track, cover) {
    var name = track ? track.title : "";
    var artist = track ? track.artist : "";
    if (els.title) els.title.textContent = name || "点开听歌";
    if (els.artist) els.artist.textContent = artist || "搜索 · 队列 · 歌词";
    if (els.nowTitle) els.nowTitle.textContent = name || "还没选歌";
    if (els.nowArtist) els.nowArtist.textContent = artist || "右边搜一首，或者点队列里的第一首";
    if (els.nowAlbum) els.nowAlbum.textContent = track && track.album ? track.album : "";
    applyCover(cover || (track && track.cover) || "", els.coverImg, $("#music-cover"));
    applyCover(cover || (track && track.cover) || "", els.artImg, els.art);
  }

  /* ---------- 播放控制 ---------- */
  function playCurrent(force) {
    var track = current();
    if (!track) { openStage(); return; }
    if (!force && !audio.paused) return;
    var token = ++state.loadToken;
    setPlaying(false);
    setSource("取地址…", "loading");
    resolveAudio(track).then(function (source) {
      if (token !== state.loadToken) return;
      if (!source || !source.url) throw new Error("没有地址");
      state.label = source.label || "网易云";
      audio.src = source.url;
      audio.volume = state.volume;
      audio.muted = state.volume === 0;
      var play = audio.play();
      if (play && play.catch) play.catch(function () { setSource("点一下播放键", "idle"); });
      setSource(source.label === "网易云 · 外链" ? "网易云 · 外链" : "缓冲中…", "loading");
      resolveCover(track).then(function (cover) {
        if (token !== state.loadToken) return;
        track.cover = cover || track.cover;
        paintTrack(track, cover);
      });
      loadLyric(track);
      paintTrack(track);
      persist();
    }).catch(function () {
      if (token !== state.loadToken) return;
      setSource("这首取不到，换一首", "error");
      setPlaying(false);
    });
  }

  function loadLyric(track) {
    state.lyric = [];
    renderLyric();
    var token = state.loadToken;
    resolveLyric(track).then(function (text) {
      if (token !== state.loadToken) return;
      state.lyric = parseLrc(text);
      renderLyric();
    });
  }

  function selectTrack(track, autoplay) {
    if (!track) return;
    var exists = -1;
    for (var i = 0; i < state.queue.length; i += 1) {
      if (state.queue[i].id === track.id) { exists = i; break; }
    }
    if (exists >= 0) {
      state.index = exists;
      state.queue[exists] = Object.assign({}, state.queue[exists], track);
    } else {
      state.queue.unshift(track);
      if (state.queue.length > MAX_QUEUE) state.queue.length = MAX_QUEUE;
      state.index = 0;
    }
    renderQueue();
    paintTrack(current());
    persist();
    if (autoplay !== false) playCurrent(true);
  }

  function step(delta, autoplay) {
    if (!state.queue.length) return;
    if (state.mode === "shuffle" && delta > 0 && state.queue.length > 1) {
      var pick = state.index;
      while (pick === state.index) pick = Math.floor(Math.random() * state.queue.length);
      state.index = pick;
    } else {
      state.index = ((state.index + delta) % state.queue.length + state.queue.length) % state.queue.length;
    }
    paintTrack(current());
    renderQueue();
    persist();
    if (autoplay !== false) playCurrent(true);
  }

  function togglePlay() {
    if (!state.queue.length) { openStage(); seed(); return; }
    if (audio.paused) playCurrent();
    else audio.pause();
  }

  function seekToRatio(ratio) {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = clamp(ratio, 0, 1) * audio.duration;
    updateTime();
  }

  function cycleMode() {
    var at = MODES.indexOf(state.mode);
    state.mode = MODES[(at + 1) % MODES.length];
    if (els.mode) {
      els.mode.textContent = MODE_TEXT[state.mode];
      els.mode.setAttribute("aria-pressed", String(state.mode !== "list"));
    }
    persist();
  }

  /* ---------- 列表渲染 ---------- */
  function resultRow(track, kind) {
    var li = document.createElement("li");
    li.className = "music-row" + (current() && current().id === track.id ? " is-on" : "");
    li.dataset.musicId = track.id;

    var thumb = document.createElement("span");
    thumb.className = "music-row-thumb";
    thumb.setAttribute("aria-hidden", "true");
    thumb.textContent = "♪";
    li.appendChild(thumb);

    var body = document.createElement("span");
    body.className = "music-row-body";
    var name = document.createElement("strong");
    name.className = "music-row-name";
    name.textContent = track.title;
    var meta = document.createElement("span");
    meta.className = "music-row-meta";
    meta.textContent = [track.artist, track.album].filter(Boolean).join(" · ");
    body.appendChild(name);
    body.appendChild(meta);
    li.appendChild(body);

    var play = document.createElement("button");
    play.type = "button";
    play.className = "music-row-play";
    play.dataset.musicPlay = track.id;
    play.setAttribute("aria-label", "播放 " + track.title);
    play.textContent = "播放";
    li.appendChild(play);

    if (kind === "queue") {
      var drop = document.createElement("button");
      drop.type = "button";
      drop.className = "music-row-drop";
      drop.dataset.musicDrop = track.id;
      drop.setAttribute("aria-label", "从队列里移掉 " + track.title);
      drop.textContent = "×";
      li.appendChild(drop);
    }
    return li;
  }

  function renderResults() {
    if (!els.results) return;
    var frag = document.createDocumentFragment();
    state.results.forEach(function (track) { frag.appendChild(resultRow(track, "search")); });
    els.results.replaceChildren(frag);
    refreshRows();
    if (!state.resultsBusy && state.resultsFor) {
      els.searchNote.textContent = state.results.length ? "「" + state.resultsFor + "」· " + state.results.length + " 首" : "没搜到，换个词。";
      els.searchNote.hidden = false;
    }
    // 慢慢补缩略图，别一口气打 30 个请求
    state.results.slice(0, 12).forEach(function (track, i) {
      window.setTimeout(function () {
        resolveCover(track).then(function (cover) {
          if (!cover) return;
          track.cover = cover;
          var row = els.results.querySelector('[data-music-id="' + cssEscape(track.id) + '"] .music-row-thumb');
          if (!row) return;
          var img = document.createElement("img");
          img.alt = "";
          img.loading = "lazy";
          img.src = cover;
          row.textContent = "";
          row.appendChild(img);
        });
      }, 120 * i);
    });
  }

  function cssEscape(value) {
    if (window.CSS && window.CSS.escape) return window.CSS.escape(value);
    return String(value).replace(/["\\]/g, "\\$&");
  }

  function renderQueue() {
    if (!els.queue) return;
    var frag = document.createDocumentFragment();
    state.queue.forEach(function (track) { frag.appendChild(resultRow(track, "queue")); });
    els.queue.replaceChildren(frag);
    refreshRows();
    if (!state.queue.length) {
      var empty = document.createElement("li");
      empty.className = "music-row-empty";
      empty.textContent = "队列空的，去搜索加几首。";
      els.queue.appendChild(empty);
    }
  }

  /* ---------- 打开 / 关闭 ---------- */
  function setTab(name) {
    state.tab = name;
    els.tabs.forEach(function (button) {
      var on = button.dataset.musicTab === name;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-selected", String(on));
    });
    els.panes.forEach(function (pane) { pane.hidden = pane.dataset.pane !== name; });
    if (name === "lyric") {
      state.lyricIndex = -1;
      syncLyric(audio.currentTime);
    }
  }

  function openStage() {
    if (state.open) return;
    state.open = true;
    stage.hidden = false;
    document.documentElement.classList.add("music-open");
    dock.dataset.mode = "mini";
    if (els.close) els.close.focus({ preventScroll: true });
    renderQueue();
    paintTrack(current());
    if (!state.queue.length && !state.results.length) seed();
    if ("mediaSession" in navigator) { try { navigator.mediaSession.playbackState = audio.paused ? "paused" : "playing"; } catch (e) {} }
  }

  function closeStage() {
    if (!state.open) return;
    state.open = false;
    stage.hidden = true;
    document.documentElement.classList.remove("music-open");
    if (els.open) els.open.focus({ preventScroll: true });
  }

  function seed() {
    if (state.seeded) return;
    state.seeded = true;
    doSearch("ヨルシカ", true);
  }

  function doSearch(keyword, silent) {
    var word = String(keyword || "").trim();
    if (!word) { els.input.focus(); return; }
    if (state.searchBusy) return;
    state.searchBusy = true;
    if (audio.paused) setSource("搜索中…", "loading");
    if (els.searchNote) { els.searchNote.textContent = "搜「" + word + "」…"; els.searchNote.hidden = false; }
    els.input.value = word;
    setTab("search");
    var cached = readCache(word);
    if (cached) {
      state.results = cached;
      state.resultsFor = word;
      state.searchBusy = false;
      renderResults();
      if (audio.paused) setSource("网易云 · 缓存", "ok");
      enrichCovers(cached, word);
      return;
    }
    neteaseSearch(word).catch(function (error) {
      /* 镜像经常抽风，给它一次机会 */
      return new Promise(function (resolve) { window.setTimeout(resolve, 1100); }).then(function () {
        return neteaseSearch(word);
      });
    }).then(function (list) {
      state.searchBusy = false;
      state.results = list;
      state.resultsFor = word;
      writeCache(word, list);
      renderResults();
      if (audio.paused) setSource("网易云 · 通了", "ok");
      enrichCovers(list, word);
      if (silent) setTab("search");
    }).catch(function () {
      state.searchBusy = false;
      state.results = [];
      state.resultsFor = word;
      renderResults();
      if (els.searchNote) els.searchNote.textContent = "接口没通，等一下再点。";
      setSource("接口没通", "error");
    });
  }

  /* ---------- 绑定 ---------- */
  els.open.addEventListener("click", openStage);
  els.close.addEventListener("click", closeStage);
  stage.addEventListener("click", function (event) {
    if (event.target === stage) closeStage();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && state.open) closeStage();
  });

  [els.miniPlay, els.play].forEach(function (button) {
    if (button) button.addEventListener("click", togglePlay);
  });
  [els.miniPrev, els.prev].forEach(function (button) {
    if (button) button.addEventListener("click", function () { step(-1, !audio.paused); });
  });
  [els.miniNext, els.next].forEach(function (button) {
    if (button) button.addEventListener("click", function () { step(1, !audio.paused); });
  });
  if (els.mode) els.mode.addEventListener("click", cycleMode);

  els.form.addEventListener("submit", function (event) {
    event.preventDefault();
    doSearch(els.input.value);
  });
  els.quick.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-music-query]") : null;
    if (button) doSearch(button.getAttribute("data-music-query"));
  });
  els.tabs.forEach(function (button) {
    button.addEventListener("click", function () { setTab(button.dataset.musicTab); });
  });

  els.results.addEventListener("click", function (event) {
    var playButton = event.target.closest ? event.target.closest("[data-music-play]") : null;
    var id = playButton ? playButton.getAttribute("data-music-play") : null;
    if (!id) {
      var row = event.target.closest ? event.target.closest("[data-music-id]") : null;
      if (row) id = row.getAttribute("data-music-id");
    }
    if (!id) return;
    var track = null;
    for (var i = 0; i < state.results.length; i += 1) if (state.results[i].id === id) track = state.results[i];
    selectTrack(track);
  });

  els.queue.addEventListener("click", function (event) {
    var drop = event.target.closest ? event.target.closest("[data-music-drop]") : null;
    if (drop) {
      var dropId = drop.getAttribute("data-music-drop");
      var at = -1;
      for (var i = 0; i < state.queue.length; i += 1) if (state.queue[i].id === dropId) at = i;
      if (at >= 0) {
        var wasCurrent = at === state.index;
        state.queue.splice(at, 1);
        if (!state.queue.length) { state.index = -1; audio.pause(); audio.removeAttribute("src"); setPlaying(false); paintTrack(null); }
        else if (wasCurrent) { state.index = clamp(at, 0, state.queue.length - 1); paintTrack(current()); playCurrent(true); }
        else if (at < state.index) state.index -= 1;
        renderQueue();
        persist();
      }
      return;
    }
    var row = event.target.closest ? event.target.closest("[data-music-id]") : null;
    if (!row) return;
    var id = row.getAttribute("data-music-id");
    for (var j = 0; j < state.queue.length; j += 1) {
      if (state.queue[j].id === id) { state.index = j; paintTrack(current()); renderQueue(); persist(); playCurrent(true); return; }
    }
  });

  els.seek.addEventListener("pointerdown", function (event) {
    els.seek.setPointerCapture(event.pointerId);
    var rect = els.seek.getBoundingClientRect();
    seekToRatio((event.clientX - rect.left) / Math.max(1, rect.width));
  });
  els.seek.addEventListener("pointermove", function (event) {
    if (els.seek.hasPointerCapture && els.seek.hasPointerCapture(event.pointerId)) {
      var rect = els.seek.getBoundingClientRect();
      seekToRatio((event.clientX - rect.left) / Math.max(1, rect.width));
    }
  });
  els.seek.addEventListener("keydown", function (event) {
    if (!isFinite(audio.duration)) return;
    if (event.key === "ArrowRight") { event.preventDefault(); audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); updateTime(); }
    if (event.key === "ArrowLeft") { event.preventDefault(); audio.currentTime = Math.max(0, audio.currentTime - 5); updateTime(); }
  });

  els.volume.addEventListener("input", function () {
    state.volume = clamp(Number(els.volume.value) / 100, 0, 1);
    audio.volume = state.volume;
    audio.muted = state.volume === 0;
    persist();
  });

  audio.addEventListener("play", function () {
    setPlaying(true);
    paintWave();
    state.failures = 0;
    var track = current();
    if (track && "mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: track.title,
          artist: track.artist || "网易云",
          album: track.album || "QISHの窝"
        });
      } catch (error) { /* 旧浏览器 */ }
    }
  });
  audio.addEventListener("pause", function () {
    setPlaying(false);
    paintWave();
    if (srcTimer) { window.clearTimeout(srcTimer); srcTimer = 0; }
    setSource("暂停", "idle");
  });
  audio.addEventListener("waiting", function () {
    if (!audio.src) return;
    // 手机流地址起播时会不停 waiting/canplay 来回跳，晚 0.5 秒再显示，避免标签闪
    if (srcTimer || audio.readyState >= 3) return;
    srcTimer = window.setTimeout(function () {
      srcTimer = 0;
      if (!audio.paused && audio.readyState < 3) setSource("缓冲中…", "loading");
    }, 520);
  });
  audio.addEventListener("playing", function () {
    if (srcTimer) { window.clearTimeout(srcTimer); srcTimer = 0; }
    setSource(state.label || "网易云 · 播放中", "ok");
    paintWave();
  });
  audio.addEventListener("canplay", function () {
    if (srcTimer) { window.clearTimeout(srcTimer); srcTimer = 0; }
    if (!audio.paused && els.source && els.source.dataset.state === "loading") setSource(state.label || "网易云 · 播放中", "ok");
  });
  audio.addEventListener("timeupdate", updateTime);
  audio.addEventListener("loadedmetadata", updateTime);
  audio.addEventListener("durationchange", updateTime);
  audio.addEventListener("ended", function () {
    if (state.mode === "one") { audio.currentTime = 0; playCurrent(true); return; }
    step(1, true);
  });
  audio.addEventListener("error", function () {
    if (!audio.src) return;
    state.failures += 1;
    if (state.failures >= 3) { setPlaying(false); setSource("这首放不了，换一首", "error"); return; }
    // 连着坏的时候慢半拍再跳，不然标题和封面一下一下地闪
    window.setTimeout(function () { step(1, true); }, 700);
  });

  if ("mediaSession" in navigator && navigator.mediaSession.setActionHandler) {
    try {
      navigator.mediaSession.setActionHandler("play", function () { playCurrent(); });
      navigator.mediaSession.setActionHandler("pause", function () { audio.pause(); });
      navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1, true); });
      navigator.mediaSession.setActionHandler("nexttrack", function () { step(1, true); });
    } catch (error) { /* 不支持就算了 */ }
  }

  /* ---------- 初始化 ---------- */
  loadState();
  audio.volume = state.volume;
  els.volume.value = String(Math.round(state.volume * 100));
  els.mode.textContent = MODE_TEXT[state.mode];
  els.mode.setAttribute("aria-pressed", String(state.mode !== "list"));
  paintTrack(current());
  renderQueue();
  renderLyric();
  buildWave();
  paintWave();
  if (current()) {
    dock.dataset.hasTrack = "true";
  }

  window.__QISH_MUSIC__ = {
    get open() { return state.open; },
    get queue() { return state.queue.map(function (t) { return { id: t.id, title: t.title, artist: t.artist }; }); },
    get index() { return state.index; },
    get current() { var t = current(); return t ? { id: t.id, title: t.title, artist: t.artist } : null; },
    get playing() { return !audio.paused; },
    get volume() { return state.volume; },
    get mode() { return state.mode; },
    get tab() { return state.tab; },
    get lyricLines() { return state.lyric.length; },
    get results() { return state.results.map(function (t) { return { id: t.id, title: t.title, artist: t.artist }; }); },
    get searchWord() { return state.resultsFor; },
    open: openStage,
    close: closeStage,
    search: function (word) { doSearch(word); return true; },
    select: function (index) {
      var at = Number(index);
      if (!(at >= 0 && at < state.queue.length)) return false;
      state.index = at;
      paintTrack(current());
      renderQueue();
      playCurrent(true);
      return true;
    },
    toggle: togglePlay,
    next: function () { step(1, true); },
    prev: function () { step(-1, true); },
    setTab: setTab,
    // QA 用：直接塞一首歌进来，绕开接口
    feed: function (track) { selectTrack(Object.assign({ cover: "", direct: "", lyricUrl: "", album: "" }, track)); }
  };
})();
