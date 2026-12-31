/* ==========================================================================
   QISHの窝 · 窝内账号（v9）
   - 和 QISH 小站共用同一个 Supabase 项目（账号互通，同一个 github.io 源下
     连登录态都共用 storageKey）。
   - 懒加载：没有登录态时，只有点「登录」、滚到留言板 / 聊天室或点开右下角
     聊天气泡才初始化客户端，首屏仍然 0 外部请求。
   - 云同步：番剧架 + 漫画进度，按 id / 时间戳合并，本机改动防抖上传。
   - 资料：昵称（public_user_list）+ 简介 / 头像（qish_profile），头像本地
     压到 160px 再传。
   - 留言板 / 聊天室：公开可读、登录可发、只能删自己的。
   ========================================================================== */

(function () {
  "use strict";

  var SUPABASE_URL = "https://gmrzngjwwqftkwatrqcd.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_93641cSzi9EF-iRoYbvGXw_iDqbYQwI";

  /* 和旧站 QISH 小站、相册（app.js）、内容模块（content.js）共用同一把
     storageKey，否则各自登录各自的，登录了也读不到对方的 session。 */
  var AUTH_KEY = "sb-gmrzngjwwqftkwatrqcd-auth-token";
  var SHELF_KEY = "qish-bangumi-shelf-v1";
  var PROGRESS_KEY = "qish-manga-progress-v1";
  var PROFILE_CACHE_KEY = "qish-profile-v1";
  var STATE_TABLE = "qish_user_state";
  var GUEST_TABLE = "qish_guestbook";
  var PROFILE_TABLE = "public_user_list";
  var BIO_TABLE = "qish_profile";
  var CHAT_TABLE = "qish_chat";
  var MAX_MESSAGES = 50;
  var MAX_CHAT = 60;
  var MAX_BIO = 80;
  var MAX_CHAT_CONTENT = 300;
  var AVATAR_SIZE = 160;
  var PROFILE_BIO_PREFIX = "QISH_PROFILE_V2\n";
  var COVER_PRESETS = ["ink", "paper", "grid", "dusk"];
  var COVER_SIZE = [960, 320];
  var MAX_COVER_CHARS = 520000;
  var CHAT_POLL = 8000;
  var PUSH_DELAY = 1400;
  var MISSING_TABLE_HINT = "云端表还没建，先跑 supabase 里的 SQL。";

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

  var app = {
    sb: null,
    booted: false,
    user: null,
    profile: null,
    bio: "",
    avatar: "",
    cover: "",
    rhythm: [],
    pendingAvatar: null,
    pendingCover: null,
    profiles: {},
    authMode: "login",
    busy: false,
    pushTimer: 0,
    pulling: false,
    guestbook: [],
    guestState: "idle",
    guestError: "",
    chat: [],
    chatState: "idle",
    chatError: "",
    chatSeenId: 0,
    chatUnread: 0,
    chatPoll: 0,
    chatChannel: null,
    chatReply: null,
    chatReplyOK: null,
    dockOpen: false,
    lastSyncAt: 0
  };

  var els = {};
  var personState = { userId: "", name: "", bio: "", avatar: "", cover: "", rhythm: [], self: false, loading: false, trigger: null };
  var RHYTHM_STATUSES = ["playing", "want", "retired"];
  var RHYTHM_STATUS_LABELS = { playing: "正在玩", want: "想玩", retired: "已退坑" };
  var RHYTHM_MAX_ENTRIES = 12;

  /* ---------------------------------------------------------------- utils */

  function toast(message, isError) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    if (isError) el.setAttribute("data-tone", "error");
    else el.removeAttribute("data-tone");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () {
      el.classList.remove("is-visible");
    }, 4200 + Math.min(String(message).length * 26, 1600));
  }

  function nickOf(user, profile) {
    var nick = profile && profile.nickname;
    if (!nick && user && user.user_metadata) nick = user.user_metadata.nickname;
    if (!nick && user && user.email) nick = String(user.email).split("@")[0];
    return String(nick || "无名氏").slice(0, 20);
  }

  function initialOf(name) {
    var value = String(name || "访").trim();
    return value ? value.slice(0, 1).toUpperCase() : "访";
  }

  /* v10.4 · no SQL migration: the existing qish_profile.bio text stores an
     optional profile-v2 envelope for the public cover. Legacy plain bios stay
     readable, and old clients simply see the envelope as text. */
  function cleanCover(value) {
    var text = String(value || "");
    if (COVER_PRESETS.indexOf(text.replace(/^preset:/, "")) >= 0 && text.indexOf("preset:") === 0) return text;
    if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(text) && text.length <= MAX_COVER_CHARS) return text;
    return "";
  }
  function coverForDisplay(value) {
    return cleanCover(value) || "preset:ink";
  }
  function cleanRhythm(value) {
    var list = Array.isArray(value) ? value : [];
    var out = [];
    for (var i = 0; i < list.length && out.length < RHYTHM_MAX_ENTRIES; i += 1) {
      var row = list[i];
      if (!row || typeof row !== "object") continue;
      var game = String(row.game || "").trim().slice(0, 28);
      if (!game) continue;
      out.push({
        game: game,
        status: RHYTHM_STATUSES.indexOf(row.status) >= 0 ? row.status : "playing",
        rank: String(row.rank || "").trim().slice(0, 28),
        favorite: String(row.favorite || "").trim().slice(0, 28),
        note: String(row.note || "").trim().slice(0, 44)
      });
    }
    return out;
  }
  function encodeProfileBio(bio, cover, rhythm) {
    var safeCover = cleanCover(cover);
    var safeRhythm = cleanRhythm(rhythm);
    if (!safeCover && !safeRhythm.length) return String(bio || "");
    var payload = { bio: String(bio || ""), cover: safeCover };
    if (safeRhythm.length) payload.rhythm = safeRhythm;
    return PROFILE_BIO_PREFIX + JSON.stringify(payload);
  }
  function decodeProfileBio(raw) {
    var text = String(raw == null ? "" : raw);
    if (text.indexOf(PROFILE_BIO_PREFIX) === 0) {
      try {
        var parsed = JSON.parse(text.slice(PROFILE_BIO_PREFIX.length));
        if (parsed && typeof parsed === "object") {
          var out = { bio: String(parsed.bio || "").slice(0, MAX_BIO), cover: cleanCover(parsed.cover) };
          var rhythm = cleanRhythm(parsed.rhythm);
          if (rhythm.length) out.rhythm = rhythm;
          return out;
        }
      } catch (error) { /* fall through to plain text */ }
    }
    return { bio: text, cover: "" };
  }
  function paintCover(el, cover) {
    if (!el) return;
    var value = coverForDisplay(cover);
    if (/^data:image\//.test(value)) {
      el.dataset.cover = "custom";
      el.style.backgroundImage = 'url("' + value.replace(/"/g, "%22") + '")';
    } else {
      el.dataset.cover = value.slice(7);
      el.style.backgroundImage = "";
    }
  }

  function paintAvatar(el, url, fallback) {
    if (!el) return;
    if (url) {
      el.style.backgroundImage = 'url("' + String(url).replace(/"/g, "%22") + '")';
      el.textContent = "";
      el.classList.add("has-avatar");
    } else {
      el.style.backgroundImage = "";
      el.textContent = fallback || "访";
      el.classList.remove("has-avatar");
    }
  }

  function avatarOf(userId) {
    if (!userId) return "";
    if (app.user && userId === app.user.id) return app.avatar || "";
    var entry = app.profiles[userId];
    return entry && entry.avatar ? entry.avatar : "";
  }

  function readProfileCache() {
    try {
      var parsed = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) || "null");
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (error) { return null; }
  }

  function writeProfileCache(patch) {
    var current = readProfileCache() || {};
    var base = app.user ? app.user.id : current.id;
    var next = {
      id: base,
      nickname: patch.nickname != null ? patch.nickname : (current.nickname || ""),
      bio: patch.bio != null ? patch.bio : (current.bio || ""),
      avatar: patch.avatar != null ? patch.avatar : (current.avatar || ""),
      cover: patch.cover != null ? patch.cover : (current.cover || ""),
      rhythm: patch.rhythm != null ? cleanRhythm(patch.rhythm) : cleanRhythm(current.rhythm || []),
      at: Date.now()
    };
    try { localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(next)); } catch (error) { /* private mode */ }
    return next;
  }

  function applyCachedProfile() {
    var cache = readProfileCache();
    if (!cache || !app.user || cache.id !== app.user.id) return;
    app.bio = cache.bio || "";
    app.avatar = cache.avatar || "";
    app.cover = cleanCover(cache.cover || "");
    app.rhythm = cleanRhythm(cache.rhythm || []);
    app.profile = { nickname: cache.nickname || "" };
  }

  async function loadProfiles(ids) {
    if (!app.sb) return false;
    var missing = ids.filter(function (id) { return id && !app.profiles[id]; });
    if (!missing.length) return false;
    try {
      /* list views only need the avatar; the full public profile (bio + cover)
         is fetched lazily when a person homepage is actually opened. */
      var res = await app.sb.from(BIO_TABLE).select("user_id, avatar").in("user_id", missing);
      if (!res.error && Array.isArray(res.data)) {
        res.data.forEach(function (row) {
          app.profiles[row.user_id] = { bio: "", avatar: row.avatar || "", cover: "", rhythm: [], nickname: "" };
        });
      }
      missing.forEach(function (id) {
        if (!app.profiles[id]) app.profiles[id] = { bio: "", avatar: "", cover: "", rhythm: [], nickname: "" };
      });
      return true;
    } catch (error) { return false; }
  }

  /* 头像上传前先在本机压到 160 × 160，转 data URL，尽量小 */
  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error("只能选图片文件。")); return; }
      if (file.size > 12 * 1024 * 1024) { reject(new Error("图片太大了，12MB 以内。")); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var size = AVATAR_SIZE;
          var canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext("2d");
          var side = Math.min(img.naturalWidth, img.naturalHeight);
          var sx = (img.naturalWidth - side) / 2;
          var sy = (img.naturalHeight - side) / 2;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          var out = canvas.toDataURL("image/webp", 0.82);
          if (!/^data:image\/webp/.test(out)) out = canvas.toDataURL("image/jpeg", 0.85);
          /* data URL 太长（个别浏览器 webp 压不下来）就再降一档 */
          if (out.length > 90000) {
            canvas.width = 128;
            canvas.height = 128;
            var small = document.createElement("canvas");
            small.width = 128;
            small.height = 128;
            var sctx = small.getContext("2d");
            sctx.fillStyle = "#ffffff";
            sctx.fillRect(0, 0, 128, 128);
            sctx.drawImage(canvas, 0, 0, 128, 128);
            out = small.toDataURL("image/jpeg", 0.78);
          }
          URL.revokeObjectURL(url);
          resolve(out);
        } catch (error) {
          URL.revokeObjectURL(url);
          reject(error);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("这张图读不出来，换一张。"));
      };
      img.src = url;
    });
  }

  function formatTime(iso) {
    var date = iso ? new Date(iso) : null;
    if (!date || isNaN(date.getTime())) return "刚刚";
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
      " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function friendly(error) {
    if (!error) return "失败了，稍后再试。";
    var message = String(error.message || error.error_description || error || "");
    var code = String(error.code || "");
    if (code === "42P01" || code === "PGRST205" || /relation .* does not exist/i.test(message) || /Could not find the table/i.test(message)) {
      return MISSING_TABLE_HINT;
    }
    if (/Invalid login credentials/i.test(message)) return "邮箱或密码不对，再试一次。";
    if (/Email not confirmed/i.test(message)) return "邮箱没验证，先点邮件链接。";
    if (/User already registered/i.test(message)) return "邮箱已注册，直接登录。";
    if (/Password should be at least/i.test(message)) return "密码至少 6 位。";
    if (/rate limit|too many requests/i.test(message)) return "太快了，等一分钟。";
    if (/Failed to fetch|NetworkError|network|Load failed|fetch failed/i.test(message)) return "连不上 Supabase，检查一下网络或代理。";
    if (/denied|permission|row-level security/i.test(message)) return "没权限，检查 SQL 策略。";
    if (!code && (/^\s*</.test(message) || message === "" || error.status === 0 || error.status === 404)) {
      return "连不上 Supabase，检查一下网络或代理。";
    }
    return message || "失败了，稍后再试。";
  }

  function readShelf() {
    try {
      var parsed = JSON.parse(localStorage.getItem(SHELF_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) { return []; }
  }

  function readProgress() {
    try {
      var parsed = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
      if (!parsed || typeof parsed !== "object") return {};
      if (!isFinite(Number(parsed.index))) return {};
      return { index: Number(parsed.index), total: Number(parsed.total) || 0, at: Number(parsed.at) || 0 };
    } catch (error) { return {}; }
  }

  function mergeShelf(local, cloud) {
    var map = {};
    var order = [];
    function put(item) {
      if (!item || !item.id) return;
      var key = String(item.id);
      var prev = map[key];
      if (!prev) { map[key] = item; order.push(key); return; }
      if (Number(item.addedAt || 0) > Number(prev.addedAt || 0)) map[key] = item;
    }
    (Array.isArray(local) ? local : []).forEach(put);
    (Array.isArray(cloud) ? cloud : []).forEach(put);
    return order
      .map(function (key) { return map[key]; })
      .sort(function (a, b) { return Number(b.addedAt || 0) - Number(a.addedAt || 0); })
      .slice(0, 300);
  }

  function mergeProgress(local, cloud) {
    var a = local && isFinite(Number(local.index)) ? local : null;
    var b = cloud && isFinite(Number(cloud.index)) ? cloud : null;
    if (!a && !b) return null;
    if (!a) return b;
    if (!b) return a;
    return Number(b.at || 0) > Number(a.at || 0) ? b : a;
  }

  /* v10.4 · crop a wide homepage cover in the browser: 960 × 320, WebP 0.72 */
  function shrinkCover(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error("只能选图片文件。")); return; }
      if (file.size > 16 * 1024 * 1024) { reject(new Error("图片太大了，16MB 以内。")); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      function render(width, height) {
        var canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#141414"; ctx.fillRect(0, 0, width, height);
        var scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
        var sw = width / scale, sh = height / scale;
        var sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
        return canvas;
      }
      img.onload = function () {
        try {
          var out = render(COVER_SIZE[0], COVER_SIZE[1]).toDataURL("image/webp", 0.72);
          if (!/^data:image\/webp/.test(out)) out = render(COVER_SIZE[0], COVER_SIZE[1]).toDataURL("image/jpeg", 0.78);
          if (out.length > 320000) {
            out = render(720, 240).toDataURL("image/webp", 0.65);
            if (!/^data:image\/webp/.test(out)) out = render(720, 240).toDataURL("image/jpeg", 0.7);
          }
          URL.revokeObjectURL(url);
          if (out.length > MAX_COVER_CHARS) { reject(new Error("背景图太大，换一张。")); return; }
          resolve(out);
        } catch (error) { URL.revokeObjectURL(url); reject(error); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("这张图读不出来，换一张。")); };
      img.src = url;
    });
  }

  /* ---------------------------------------------------------------- client */

  function initClient() {
    if (app.sb) return app.sb;
    if (!window.supabase || typeof window.supabase.createClient !== "function") return null;
    try {
      app.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: window.localStorage,
          storageKey: AUTH_KEY
        }
      });
      app.sb.auth.onAuthStateChange(function (event, session) {
        var nextUser = session && session.user ? session.user : null;
        var wasUser = app.user;
        app.user = nextUser;
        if (nextUser && (!wasUser || wasUser.id !== nextUser.id)) {
          afterSignIn();
        } else if (!nextUser && wasUser) {
          afterSignOut();
        } else {
          renderAccount();
        }
      });
    } catch (error) {
      return null;
    }
    return app.sb;
  }

  function hasStoredSession() {
    try { return !!localStorage.getItem(AUTH_KEY); } catch (error) { return false; }
  }

  function lockBody(on) {
    var others = ["#photo-dialog", "#manga-dialog", "#auth-dialog", "#profile-dialog", "#person-dialog", "#rhythm-history-dialog", "#gacha-detail-dialog"].some(function (sel) {
      var el = $(sel);
      return el && el.open;
    });
    document.body.classList.toggle("modal-open", on || others);
  }

  /* ---------------------------------------------------------------- state */

  async function afterSignIn() {
    renderAccount();
    closeAuthDialog();
    applyCachedProfile();
    renderAccount();
    var profile = await loadProfile();
    app.profile = profile;
    renderAccount();
    var result = await pullState();
    await loadGuestbook(true);
    await loadChat(true);
    startChatPolling();
    subscribeChat();
    if (result && result.ok) {
      if (result.changed) {
        toast("云端档案已合并：" + (result.shelf || 0) + " 部番剧 · 读到第 " + (result.manga ? result.manga + 1 : "—") + " 页");
      } else {
        toast("已登录：" + nickOf(app.user, app.profile));
      }
    } else if (result && result.error) {
      toast(friendly(result.error), true);
    }
  }

  function afterSignOut() {
    app.profile = null;
    app.bio = "";
    app.avatar = "";
    app.cover = "";
    app.rhythm = [];
    app.pendingAvatar = null;
    app.pendingCover = null;
    renderAccount();
    renderGuestbookState();
    renderGuestbook();
    renderChat();
    toast("已退出，本机数据还在。");
  }

  async function loadProfile() {
    if (!app.sb || !app.user) return null;
    var nickname = "";
    try {
      var res = await app.sb.from(PROFILE_TABLE).select("nickname").eq("user_id", app.user.id).maybeSingle();
      if (!res.error && res.data) nickname = res.data.nickname || "";
    } catch (error) { /* ignore */ }
    var extra = null;
    try {
      var ext = await app.sb.from(BIO_TABLE).select("bio, avatar").eq("user_id", app.user.id).maybeSingle();
      if (!ext.error && ext.data) extra = ext.data;
    } catch (error) { /* 简介表还没建也不阻塞登录 */ }
    if (extra) {
      var decoded = decodeProfileBio(extra.bio);
      app.bio = decoded.bio;
      app.cover = decoded.cover;
      app.rhythm = cleanRhythm(decoded.rhythm || []);
      app.avatar = String(extra.avatar || "");
    }
    if (app.user && (app.bio || app.avatar || app.cover || app.rhythm.length)) {
      app.profiles[app.user.id] = { bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: app.rhythm, nickname: nickname };
    }
    writeProfileCache({ nickname: nickname, bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: app.rhythm });
    return { nickname: nickname };
  }

  async function loadPersonProfile(userId) {
    var client = app.sb || initClient();
    if (!client) return app.profiles[userId] || null;
    var entry = app.profiles[userId] || { bio: "", avatar: "", cover: "", rhythm: [], nickname: "" };
    if (!Array.isArray(entry.rhythm)) entry.rhythm = [];
    try {
      var ext = await client.from(BIO_TABLE).select("bio, avatar").eq("user_id", userId).maybeSingle();
      if (!ext.error && ext.data) {
        var decoded = decodeProfileBio(ext.data.bio);
        entry.bio = decoded.bio;
        entry.cover = decoded.cover;
        entry.rhythm = cleanRhythm(decoded.rhythm || []);
        entry.avatar = String(ext.data.avatar || entry.avatar || "");
      }
      var nickRes = await client.from(PROFILE_TABLE).select("nickname").eq("user_id", userId).maybeSingle();
      if (!nickRes.error && nickRes.data && nickRes.data.nickname) entry.nickname = String(nickRes.data.nickname).slice(0, 24);
      app.profiles[userId] = entry;
      return entry;
    } catch (error) { return entry; }
  }

  async function pullState() {
    if (!app.sb || !app.user) return { ok: false, reason: "anon" };
    app.pulling = true;
    try {
      var res = await app.sb.from(STATE_TABLE).select("bangumi, manga, updated_at").eq("user_id", app.user.id).maybeSingle();
      if (res.error) return { ok: false, error: res.error };
      var cloud = res.data || { bangumi: [], manga: {} };
      var localShelf = readShelf();
      var localProgress = readProgress();
      var mergedShelf = mergeShelf(localShelf, cloud.bangumi);
      var mergedProgress = mergeProgress(localProgress, cloud.manga);
      var changed = mergedShelf.length !== localShelf.length;
      if (!changed) {
        var localIds = localShelf.map(function (item) { return String(item && item.id); }).join("|");
        var mergedIds = mergedShelf.map(function (item) { return String(item && item.id); }).join("|");
        changed = localIds !== mergedIds;
      }
      if (mergedProgress && (!localProgress.index || Number(mergedProgress.at || 0) > Number(localProgress.at || 0))) {
        if (mergedProgress.index !== localProgress.index) changed = true;
      }
      try {
        localStorage.setItem(SHELF_KEY, JSON.stringify(mergedShelf));
        if (mergedProgress) localStorage.setItem(PROGRESS_KEY, JSON.stringify(mergedProgress));
      } catch (error) { /* private mode */ }

      if (window.__QISH_BANGUMI__ && typeof window.__QISH_BANGUMI__.reloadShelf === "function") {
        window.__QISH_BANGUMI__.reloadShelf();
      }
      if (mergedProgress && window.__QISH_MANGA_READER__ && typeof window.__QISH_MANGA_READER__.setResume === "function") {
        window.__QISH_MANGA_READER__.setResume(mergedProgress.index);
      }

      app.lastSyncAt = Date.now();
      renderSyncInfo();
      await pushState(true);
      return {
        ok: true,
        changed: changed,
        shelf: mergedShelf.length,
        manga: mergedProgress ? Number(mergedProgress.index) : 0
      };
    } finally {
      app.pulling = false;
    }
  }

  async function pushState(silent) {
    if (!app.sb || !app.user) return { ok: false, reason: "anon" };
    var payload = {
      user_id: app.user.id,
      bangumi: readShelf(),
      manga: readProgress(),
      updated_at: new Date().toISOString()
    };
    try {
      var res = await app.sb.from(STATE_TABLE).upsert(payload, { onConflict: "user_id" });
      if (res.error) {
        if (!silent) toast(friendly(res.error), true);
        return { ok: false, error: res.error };
      }
      app.lastSyncAt = Date.now();
      renderSyncInfo();
      return { ok: true };
    } catch (error) {
      if (!silent) toast(friendly(error), true);
      return { ok: false, error: error };
    }
  }

  function schedulePush() {
    if (!app.user || app.pulling) return;
    window.clearTimeout(app.pushTimer);
    app.pushTimer = window.setTimeout(function () { pushState(true); }, PUSH_DELAY);
  }

  /* 本机改动（收藏 / 翻页）自动排队上传：只包一层 localStorage，
     不动 app.js 里的业务代码。 */
  try {
    var rawSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      rawSetItem.call(this, key, value);
      if (this === window.localStorage && (key === SHELF_KEY || key === PROGRESS_KEY)) schedulePush();
    };
  } catch (error) { /* ignore */ }

  /* ---------------------------------------------------------------- render */

  function renderAccount() {
    if (!els.trigger) return;
    var logged = !!app.user;
    var name = logged ? nickOf(app.user, app.profile) : "登录";
    if (els.avatar) paintAvatar(els.avatar, logged ? app.avatar : "", logged ? initialOf(name) : "访");
    if (els.name) els.name.textContent = name.length > 8 ? name.slice(0, 8) + "…" : name;
    els.trigger.classList.toggle("is-logged", logged);
    els.trigger.setAttribute("aria-label", logged ? "账号：" + name + "，打开账号菜单" : "登录或注册");
    if (els.menuName) els.menuName.textContent = logged ? name : "本机访客";
    if (els.menuSub) {
      els.menuSub.textContent = logged
        ? (app.user.email || "已登录")
        : "登录后同步番剧和进度";
    }
    if (els.menuLogout) els.menuLogout.hidden = !logged;
    if (els.menuHome) els.menuHome.hidden = !logged;
    if (els.menuProfile) els.menuProfile.textContent = logged ? "我的资料" : "登录 / 注册";
    renderSyncInfo();
    renderProfileDialog();
    renderGuestbookState();
    try { window.dispatchEvent(new CustomEvent("qish:account")); } catch (error) { /* older browsers */ }
  }

  function renderSyncInfo() {
    if (!els.syncShelf) return;
    var shelf = readShelf().length;
    var progress = readProgress();
    if (!app.user) {
      els.syncShelf.textContent = "本机 " + shelf + " 部（未连接）";
      els.syncManga.textContent = progress.index ? "第 " + (progress.index + 1) + " 页（本机）" : "未开始";
      els.syncTime.textContent = "—";
      return;
    }
    els.syncShelf.textContent = "本机 " + shelf + " 部 / 已连接";
    els.syncManga.textContent = progress.index ? "第 " + (progress.index + 1) + " 页" : "未开始";
    els.syncTime.textContent = app.lastSyncAt ? formatTime(new Date(app.lastSyncAt).toISOString()) : "等待同步";
  }

  function renderProfileDialog() {
    if (!els.profileBadge) return;
    var logged = !!app.user;
    var name = logged ? nickOf(app.user, app.profile) : "未登录";
    paintAvatar(els.profileBadge, logged ? (app.pendingAvatar != null ? app.pendingAvatar : app.avatar) : "", initialOf(name));
    if (els.profileName) els.profileName.textContent = name;
    if (els.profileMail) els.profileMail.textContent = logged ? (app.user.email || "已登录") : "本机访客";
    if (els.profileBioView) {
      var bioText = logged ? String(app.bio || "").trim() : "";
      els.profileBioView.textContent = bioText;
      els.profileBioView.hidden = !bioText;
    }
    if (els.profileNickname && document.activeElement !== els.profileNickname) {
      els.profileNickname.value = logged ? nickOf(app.user, app.profile) : "";
    }
    if (els.profileBio && document.activeElement !== els.profileBio) {
      els.profileBio.value = logged ? String(app.bio || "") : "";
    }
    if (els.profileBioCount) els.profileBioCount.textContent = String((els.profileBio ? els.profileBio.value : "").length) + " / " + MAX_BIO;
    if (els.profileSave) els.profileSave.disabled = !logged;
    if (els.profilePush) els.profilePush.disabled = !logged;
    if (els.profilePull) els.profilePull.disabled = !logged;
    renderProfileCoverControls();
  }

  function renderProfileCoverControls() {
    var value = app.pendingCover != null ? app.pendingCover : app.cover;
    paintCover(els.profileCoverPreview, value);
    var shown = coverForDisplay(value);
    $$("[data-cover-preset]", els.profileDialog || document).forEach(function (button) {
      button.setAttribute("aria-pressed", String("preset:" + button.getAttribute("data-cover-preset") === shown));
    });
    if (els.profileCoverUpload) els.profileCoverUpload.disabled = !app.user;
    if (els.profileCoverClear) els.profileCoverClear.disabled = !app.user;
  }

  function renderGuestbookState() {
    var logged = !!app.user;
    if (els.gbState) els.gbState.textContent = logged ? nickOf(app.user, app.profile) : "登录后可留言";
    if (els.gbSubmit) els.gbSubmit.disabled = !logged || app.busy;
    if (els.gbInput) {
      els.gbInput.disabled = !logged;
      els.gbInput.placeholder = "想说什么（500 字内）";
    }
    if (els.gbHint) {
      els.gbHint.textContent = logged
        ? "用「" + nickOf(app.user, app.profile) + "」留言，所有人都能看到。"
        : "登录后才能发。";
    }
  }

  /* ---------------------------------------------------------------- auth ui */

  function openAuthDialog(mode, message) {
    initClient();
    if (!els.authDialog) return;
    setAuthMode(mode || "login");
    setAuthMessage(message || "");
    if (!els.authDialog.open) {
      if (typeof els.authDialog.showModal === "function") els.authDialog.showModal();
      else els.authDialog.setAttribute("open", "");
    }
    lockBody(true);
    window.setTimeout(function () {
      var target = app.authMode === "register" ? els.authNickname : els.authEmail;
      if (target) target.focus({ preventScroll: true });
    }, 60);
  }

  function closeAuthDialog() {
    if (els.authDialog && els.authDialog.open) els.authDialog.close();
    lockBody(false);
  }

  function setAuthMode(mode) {
    app.authMode = mode === "register" ? "register" : "login";
    $$("[data-auth-tab]").forEach(function (tab) {
      var on = tab.getAttribute("data-auth-tab") === app.authMode;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    if (els.authNicknameField) els.authNicknameField.hidden = app.authMode !== "register";
    if (els.authSubmit) {
      var label = els.authSubmit.querySelector("span");
      if (label) label.textContent = app.authMode === "register" ? "注册" : "登录";
    }
    if (els.authPassword) {
      els.authPassword.autocomplete = app.authMode === "register" ? "new-password" : "current-password";
    }
    setAuthMessage("");
  }

  function setAuthMessage(message, tone) {
    if (!els.authMsg) return;
    els.authMsg.textContent = message || "";
    els.authMsg.setAttribute("data-tone", tone || "info");
    els.authMsg.hidden = !message;
  }

  async function submitAuth(event) {
    event.preventDefault();
    if (app.busy) return;
    var client = initClient();
    if (!client) {
      setAuthMessage("登录组件没加载，检查 vendor/supabase.min.js。", "error");
      return;
    }
    var email = String(els.authEmail && els.authEmail.value || "").trim();
    var password = String(els.authPassword && els.authPassword.value || "");
    var nickname = String(els.authNickname && els.authNickname.value || "").trim();
    if (!email || !password) { setAuthMessage("邮箱和密码都要填。", "error"); return; }
    if (password.length < 6) { setAuthMessage("密码至少 6 位。", "error"); return; }
    if (app.authMode === "register" && !nickname) { setAuthMessage("起个昵称吧。", "error"); return; }

    app.busy = true;
    if (els.authSubmit) els.authSubmit.disabled = true;
    var original = els.authSubmit ? els.authSubmit.textContent : "";
    if (els.authSubmit) els.authSubmit.textContent = app.authMode === "register" ? "注册中…" : "登录中…";

    try {
      if (app.authMode === "login") {
        var login = await client.auth.signInWithPassword({ email: email, password: password });
        if (login.error) throw login.error;
        setAuthMessage("登录成功，正在同步…", "ok");
      } else {
        var signup = await client.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { nickname: nickname },
            emailRedirectTo: location.origin + location.pathname
          }
        });
        if (signup.error) throw signup.error;
        if (!signup.data || !signup.data.user) {
          setAuthMessage("验证邮件已发出，去邮箱点链接。", "info");
        } else if (!signup.data.session) {
          setAuthMessage("去邮箱点验证链接，再回来登录。", "info");
        } else {
          app.user = signup.data.user;
          try {
            await client.from(PROFILE_TABLE).upsert({ user_id: signup.data.user.id, nickname: nickname }, { onConflict: "user_id" });
          } catch (error) { /* 昵称存不上不阻塞 */ }
          await afterSignIn();
          setAuthMessage("注册好了。", "ok");
        }
      }
    } catch (error) {
      setAuthMessage(friendly(error), "error");
    } finally {
      app.busy = false;
      if (els.authSubmit) {
        els.authSubmit.disabled = false;
        els.authSubmit.textContent = original || "登录";
        var label = els.authSubmit.querySelector("span");
        if (label) label.textContent = app.authMode === "register" ? "注册" : "登录";
      }
      renderGuestbookState();
    }
  }

  async function signOut() {
    if (!app.sb) return;
    try { await app.sb.auth.signOut({ scope: "local" }); } catch (error) { /* ignore */ }
    app.user = null;
    app.profile = null;
    closeMenu();
    afterSignOut();
  }

  function openProfileDialog() {
    if (!app.user) { openAuthDialog("login", "先登录。"); return; }
    closeMenu();
    if (!els.profileDialog) return;
    renderProfileDialog();
    if (!els.profileDialog.open) {
      if (typeof els.profileDialog.showModal === "function") els.profileDialog.showModal();
      else els.profileDialog.setAttribute("open", "");
    }
    lockBody(true);
    document.dispatchEvent(new CustomEvent("qish:profile-open"));
    window.setTimeout(function () { if (els.profileNickname) els.profileNickname.focus({ preventScroll: true }); }, 60);
  }

  function closeProfileDialog() {
    if (els.profileDialog && els.profileDialog.open) els.profileDialog.close();
    lockBody(false);
  }

  /* v10.4 · personal homepage dialog (cover + avatar + nickname + bio + recent public posts) */
  function recentFootprints(userId) {
    var rows = [];
    (app.chat || []).forEach(function (item) {
      if (item && item.user_id === userId) rows.push({ kind: "聊天", text: String(item.content || ""), at: item.created_at });
    });
    (app.guestbook || []).forEach(function (item) {
      if (item && item.user_id === userId) rows.push({ kind: "留言", text: String(item.content || ""), at: item.created_at });
    });
    rows.sort(function (a, b) { return new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime(); });
    return rows.slice(0, 3);
  }

  function renderPersonPage() {
    if (!els.personDialog) return;
    var name = personState.name || "成员";
    if (els.personName) els.personName.textContent = name;
    if (els.personBio) {
      var bioText = personState.bio || (personState.loading ? "正在打开主页…" : (personState.self ? "还没写简介。" : "没写简介。"));
      els.personBio.textContent = bioText;
    }
    paintAvatar(els.personAvatar, personState.avatar, initialOf(name));
    paintCover(els.personCover, personState.cover);
    if (els.personHomeNote) els.personHomeNote.textContent = personState.self ? "你的主页" : "公开主页";
    if (els.personEdit) els.personEdit.hidden = !personState.self;
    var rows = recentFootprints(personState.userId);
    if (els.personRecent) els.personRecent.hidden = rows.length === 0;
    if (els.personRecentList) {
      els.personRecentList.replaceChildren();
      rows.forEach(function (row) {
        var li = document.createElement("li");
        li.className = "person-foot";
        var kind = document.createElement("span");
        kind.className = "person-foot-kind";
        kind.textContent = row.kind;
        var text = document.createElement("p");
        text.className = "person-foot-text";
        text.textContent = row.text;
        var time = document.createElement("time");
        time.className = "person-foot-time";
        time.textContent = formatTime(row.at);
        li.appendChild(kind); li.appendChild(text); li.appendChild(time);
        els.personRecentList.appendChild(li);
      });
    }

    /* v10.5 · public rhythm-game history (same profile envelope as cover) */
    var rhythmRows = cleanRhythm(personState.rhythm || []);
    if (els.personRhythm) els.personRhythm.hidden = rhythmRows.length === 0;
    if (els.personRhythmList) {
      els.personRhythmList.replaceChildren();
      rhythmRows.forEach(function (entry) {
        var item = document.createElement("article");
        item.className = "person-rhythm-item";
        item.dataset.status = entry.status;
        var top = document.createElement("div");
        top.className = "person-rhythm-top";
        var game = document.createElement("strong");
        game.textContent = entry.game;
        var badge = document.createElement("span");
        badge.className = "person-rhythm-status";
        badge.textContent = RHYTHM_STATUS_LABELS[entry.status] || "正在玩";
        top.appendChild(game); top.appendChild(badge); item.appendChild(top);
        var detail = [];
        if (entry.rank) detail.push("成绩：" + entry.rank);
        if (entry.favorite) detail.push("最爱：" + entry.favorite);
        if (detail.length) {
          var meta = document.createElement("p");
          meta.className = "person-rhythm-meta";
          meta.textContent = detail.join("  ·  ");
          item.appendChild(meta);
        }
        if (entry.note) {
          var note = document.createElement("p");
          note.className = "person-rhythm-note";
          note.textContent = entry.note;
          item.appendChild(note);
        }
        els.personRhythmList.appendChild(item);
      });
    }
  }

  async function openPersonPage(userId, fallbackName) {
    userId = String(userId || "");
    if (!userId) return;
    closeMenu();
    if (document.activeElement && document.activeElement.focus) personState.trigger = document.activeElement;
    var self = !!(app.user && app.user.id === userId);
    var known = self ? { nickname: nickOf(app.user, app.profile), bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: app.rhythm } : (app.profiles[userId] || {});
    personState = {
      userId: userId,
      name: String(known.nickname || fallbackName || "成员").slice(0, 24),
      bio: String(known.bio || ""),
      avatar: String(known.avatar || ""),
      cover: cleanCover(known.cover || ""),
      rhythm: cleanRhythm(known.rhythm || []),
      self: self,
      loading: !self,
      trigger: personState.trigger || null
    };
    if (!els.personDialog) return;
    renderPersonPage();
    if (!els.personDialog.open) {
      if (typeof els.personDialog.showModal === "function") els.personDialog.showModal();
      else els.personDialog.setAttribute("open", "");
    }
    lockBody(true);
    window.setTimeout(function () { if (els.personCloseX) els.personCloseX.focus({ preventScroll: true }); }, 60);
    if (self) { personState.loading = false; return; }
    var entry = await loadPersonProfile(userId);
    if (personState.userId !== userId) return;
    if (entry) {
      personState.name = String(entry.nickname || personState.name || "成员").slice(0, 24);
      personState.bio = String(entry.bio || "");
      personState.avatar = String(entry.avatar || "");
      personState.cover = cleanCover(entry.cover || "");
      personState.rhythm = cleanRhythm(entry.rhythm || []);
    }
    personState.loading = false;
    if (els.personDialog && els.personDialog.open) renderPersonPage();
  }

  function closePersonPage() {
    if (els.personDialog && els.personDialog.open) els.personDialog.close();
    lockBody(false);
  }

  async function saveProfile() {
    if (!app.sb || !app.user) return;
    var nickname = String(els.profileNickname && els.profileNickname.value || "").trim().slice(0, 20);
    var bio = String(els.profileBio && els.profileBio.value || "").trim().slice(0, MAX_BIO);
    if (!nickname) { setProfileMessage("昵称不能为空。", "error"); return; }
    var avatar = app.pendingAvatar != null ? app.pendingAvatar : app.avatar;
    var cover = app.pendingCover != null ? app.pendingCover : app.cover;
    if (els.profileSave) els.profileSave.disabled = true;
    if (els.profileSave) {
      var label = els.profileSave.querySelector("span");
      if (label) label.textContent = "保存中…";
    }
    var problems = [];

    try {
      var nickRes = await app.sb.from(PROFILE_TABLE).upsert({ user_id: app.user.id, nickname: nickname }, { onConflict: "user_id" });
      if (nickRes.error) problems.push("昵称：" + friendly(nickRes.error));
      else app.profile = { nickname: nickname };
    } catch (error) { problems.push("昵称：" + friendly(error)); }

    try {
      var extRes = await app.sb.from(BIO_TABLE).upsert({
        user_id: app.user.id,
        bio: encodeProfileBio(bio, cover, app.rhythm),
        avatar: avatar || null,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });
      if (extRes.error) {
        problems.push("简介 / 头像 / 背景：" + friendly(extRes.error));
      } else {
        app.bio = bio;
        app.avatar = avatar || "";
        app.cover = cleanCover(cover);
        app.pendingAvatar = null;
        app.pendingCover = null;
      }
    } catch (error) { problems.push("简介 / 头像 / 背景：" + friendly(error)); }

    if (app.user) app.profiles[app.user.id] = { bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: app.rhythm, nickname: nickname };
    writeProfileCache({ nickname: nickname, bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: app.rhythm });
    renderAccount();
    renderProfileDialog();
    renderChat();
    renderGuestbook();
    if (els.personDialog && els.personDialog.open && personState.userId === app.user.id) {
      personState.name = nickname; personState.bio = app.bio; personState.avatar = app.avatar; personState.cover = app.cover; personState.rhythm = app.rhythm.slice();
      renderPersonPage();
    }
    if (els.profileSave) {
      els.profileSave.disabled = false;
      var back = els.profileSave.querySelector("span");
      if (back) back.textContent = "保存资料";
    }
    if (problems.length) setProfileMessage(problems.join("；"), "error");
    else setProfileMessage("已保存。", "ok");
  }

  function pickAvatar() {
    if (!els.profileAvatarFile) return;
    els.profileAvatarFile.value = "";
    els.profileAvatarFile.click();
  }

  async function onAvatarPicked() {
    var file = els.profileAvatarFile && els.profileAvatarFile.files && els.profileAvatarFile.files[0];
    if (!file) return;
    setProfileMessage("正在做头像…");
    try {
      var data = await shrinkImage(file);
      app.pendingAvatar = data;
      renderProfileDialog();
      setProfileMessage("头像好了，记得保存。", "ok");
    } catch (error) {
      setProfileMessage(error && error.message ? error.message : "处理不了，换一张。", "error");
    }
  }

  function chooseCoverPreset(name) {
    if (!app.user) return;
    if (COVER_PRESETS.indexOf(name) < 0) return;
    app.pendingCover = "preset:" + name;
    renderProfileDialog();
    setProfileMessage("已选「" + ({ ink: "墨纹", paper: "白纸", grid: "网格", dusk: "暮色" }[name] || name) + "」，记得保存。", "ok");
  }

  function pickCover() {
    if (!els.profileCoverFile) return;
    els.profileCoverFile.value = "";
    els.profileCoverFile.click();
  }

  async function onCoverPicked() {
    var file = els.profileCoverFile && els.profileCoverFile.files && els.profileCoverFile.files[0];
    if (!file) return;
    setProfileMessage("正在裁背景…");
    try {
      var data = await shrinkCover(file);
      app.pendingCover = data;
      renderProfileDialog();
      setProfileMessage("背景好了，记得保存。", "ok");
    } catch (error) {
      setProfileMessage(error && error.message ? error.message : "处理不了，换一张。", "error");
    }
  }

  function clearCover() {
    if (!app.user) return;
    app.pendingCover = "";
    renderProfileDialog();
    setProfileMessage("恢复默认，记得保存。", "ok");
  }

  /* v10.5 · public rhythm history is stored in the same qish_profile.bio
     envelope as the bio + cover, so no extra table / SQL is required. */
  async function saveRhythm(entries) {
    if (!app.sb || !app.user) return { ok: false, reason: "anon" };
    var clean = cleanRhythm(entries);
    try {
      var res = await app.sb.from(BIO_TABLE).upsert({
        user_id: app.user.id,
        bio: encodeProfileBio(app.bio, app.cover, clean),
        avatar: app.avatar || null,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });
      if (res.error) return { ok: false, error: friendly(res.error) };
      app.rhythm = clean;
      var nickname = nickOf(app.user, app.profile);
      app.profiles[app.user.id] = { bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: clean, nickname: nickname };
      writeProfileCache({ nickname: nickname, bio: app.bio, avatar: app.avatar, cover: app.cover, rhythm: clean });
      renderAccount();
      renderChat();
      renderGuestbook();
      if (els.personDialog && els.personDialog.open && personState.userId === app.user.id) {
        personState.rhythm = clean.slice();
        renderPersonPage();
      }
      return { ok: true, count: clean.length };
    } catch (error) {
      return { ok: false, error: friendly(error) };
    }
  }

  function setProfileMessage(message, tone) {
    if (!els.profileMsg) return;
    els.profileMsg.textContent = message || "";
    els.profileMsg.setAttribute("data-tone", tone || "info");
    els.profileMsg.hidden = !message;
  }

  /* ---------------------------------------------------------------- menu */

  function toggleMenu(force) {
    if (!els.menu) return;
    var next = typeof force === "boolean" ? force : els.menu.hidden;
    els.menu.hidden = !next;
    if (els.trigger) els.trigger.setAttribute("aria-expanded", String(next));
  }

  function closeMenu() { toggleMenu(false); }

  /* ---------------------------------------------------------------- chat */

  function formatClock(iso) {
    var date = iso ? new Date(iso) : null;
    if (!date || isNaN(date.getTime())) return "";
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    var now = new Date();
    var sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
    var hhmm = pad(date.getHours()) + ":" + pad(date.getMinutes());
    return sameDay ? hhmm : pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " + hhmm;
  }

  /* 会话里的时间分隔条：今天只写时间，其它日子带日期 */
  function formatChatStamp(iso) {
    var date = iso ? new Date(iso) : null;
    if (!date || isNaN(date.getTime())) return "";
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    var now = new Date();
    var hhmm = pad(date.getHours()) + ":" + pad(date.getMinutes());
    var sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
    if (sameDay) return "今天 " + hhmm;
    var sameYear = date.getFullYear() === now.getFullYear();
    return (sameYear ? "" : date.getFullYear() + "-") + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " + hhmm;
  }

  function buildChatStamp(iso) {
    var li = document.createElement("li");
    li.className = "chat-time";
    var chip = document.createElement("span");
    chip.textContent = formatChatStamp(iso);
    li.appendChild(chip);
    return li;
  }

  function maxChatId() {
    return (app.chat || []).reduce(function (max, item) { return Math.max(max, Number(item.id) || 0); }, 0);
  }

  function renderChatState() {
    var logged = !!app.user;
    var name = logged ? nickOf(app.user, app.profile) : "";
    if (els.chatStateNode) els.chatStateNode.textContent = logged ? name : "登录后可聊";
    if (els.chatSend) els.chatSend.disabled = !logged || app.busy;
    if (els.chatDockSend) els.chatDockSend.disabled = !logged || app.busy;
    [els.chatInput, els.chatDockInput].forEach(function (input) {
      if (!input) return;
      input.disabled = !logged;
      input.placeholder = "说点什么…";
    });
    [els.chatForm, els.chatDockForm].forEach(function (form) {
      if (!form) return;
      form.classList.toggle("is-locked", !logged);
      form.dataset.locked = logged ? "" : "1";
    });
    if (els.chatHint) {
      els.chatHint.textContent = logged
        ? "用「" + name + "」发言，Enter 发送。"
        : "登录后才能说话。";
    }
    if (els.chatPanelNote) {
      els.chatPanelNote.textContent = logged
        ? "用「" + name + "」· 记录公开"
        : "登录后才能说话（右上角登录）。";
    }
    if (els.chatBadge) {
      var unread = Number(app.chatUnread) || 0;
      els.chatBadge.hidden = unread <= 0 || app.dockOpen;
      els.chatBadge.textContent = unread > 9 ? "9+" : String(unread);
    }
    if (els.chatBubble) {
      els.chatBubble.classList.toggle("has-unread", (Number(app.chatUnread) || 0) > 0 && !app.dockOpen);
    }
  }

  /* ---------------- v13 · 楼层回复 + 表情 ---------------- */
  var CHAT_EMOJI = ["😂", "😭", "😡", "👍", "✨", "🎉", "🎮", "🎧", "🎵", "🐱", "🐶", "🌙", "⭐", "💤", "🔥", "🍜", "🌸", "💢", "🙏", "👀", "❤️", "🫡", "😳", "🤔"];

  function replyChips() {
    return [
      { box: els.chatReply, text: els.chatReplyText },
      { box: els.chatDockReply, text: els.chatDockReplyText }
    ];
  }

  function paintReply() {
    var reply = app.chatReply;
    replyChips().forEach(function (chip) {
      if (!chip.box) return;
      chip.box.hidden = !reply;
      if (!reply || !chip.text) return;
      chip.text.textContent =
        "@" + String(reply.nick || "某人") + "：" + String(reply.text || "").slice(0, 40);
    });
  }

  function setReply(item) {
    app.chatReply = {
      id: item.id,
      nick: String(item.nickname || "某人").slice(0, 20),
      text: String(item.content || "").slice(0, 80)
    };
    paintReply();
    var target = app.dockOpen ? els.chatDockInput : els.chatInput;
    if (target) target.focus({ preventScroll: true });
  }

  function clearReply() {
    app.chatReply = null;
    paintReply();
  }

  function insertEmoji(char) {
    var input = app.dockOpen ? (els.chatDockInput || els.chatInput) : (els.chatInput || els.chatDockInput);
    if (!input) return;
    var start = input.selectionStart == null ? input.value.length : input.selectionStart;
    var end = input.selectionEnd == null ? input.value.length : input.selectionEnd;
    var value = input.value;
    if (value.length + char.length > MAX_CHAT_CONTENT) return;
    input.value = value.slice(0, start) + char + value.slice(end);
    input.selectionStart = input.selectionEnd = start + char.length;
    input.focus({ preventScroll: true });
    updateChatCounter();
  }

  function initEmoji() {
    if (!els.chatEmoji || els.chatEmoji.childElementCount) return;
    CHAT_EMOJI.forEach(function (char) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-emoji-cell";
      btn.textContent = char;
      btn.setAttribute("aria-label", "插入 " + char);
      btn.addEventListener("click", function () { insertEmoji(char); });
      els.chatEmoji.appendChild(btn);
    });
  }

  function toggleEmoji(force) {
    if (!els.chatEmoji) return;
    initEmoji();
    var next = typeof force === "boolean" ? force : els.chatEmoji.hidden;
    els.chatEmoji.hidden = !next;
    if (els.chatEmojiToggle) els.chatEmojiToggle.setAttribute("aria-expanded", String(next));
  }

  function buildChatItem(item) {
    var li = document.createElement("li");
    var own = !!(app.user && item.user_id === app.user.id);
    li.className = "chat-item" + (own ? " is-own" : "");
    li.setAttribute("data-chat-id", String(item.id));
    var avatarUrl = avatarOf(item.user_id);
    var name = String(item.nickname || "无名氏").slice(0, 24);

    var avatar;
    if (item.user_id) {
      avatar = document.createElement("button");
      avatar.type = "button";
      avatar.className = "chat-avatar chat-avatar-btn";
      avatar.setAttribute("data-profile-user", String(item.user_id));
      avatar.setAttribute("data-profile-name", name);
      avatar.setAttribute("aria-label", "查看 " + name + " 的个人主页");
      avatar.title = "查看 " + name + " 的个人主页";
    } else {
      avatar = document.createElement("span");
      avatar.className = "chat-avatar";
      avatar.setAttribute("aria-hidden", "true");
    }
    paintAvatar(avatar, avatarUrl, initialOf(name));

    var body = document.createElement("div");
    body.className = "chat-body";

    /* 别人的消息留一行昵称（QQ 群聊的样子），自己的那行只放「撤回」；时间统一交给上面的分隔条 */
    var meta = document.createElement("div");
    meta.className = "chat-meta";
    if (own) {
      var del = document.createElement("button");
      del.className = "chat-del";
      del.type = "button";
      del.textContent = "撤回";
      del.setAttribute("aria-label", "撤回这条消息");
      del.title = formatClock(item.created_at);
      del.addEventListener("click", function () { deleteChat(item.id); });
      meta.appendChild(del);
    } else {
      var who = document.createElement("strong");
      who.textContent = name;
      var profile = item.user_id && app.profiles[item.user_id];
      var clock = formatClock(item.created_at);
      who.title = profile && profile.bio ? profile.bio : clock;
      meta.appendChild(who);
    }
    var replyBtn = document.createElement("button");
    replyBtn.className = "chat-reply-btn";
    replyBtn.type = "button";
    replyBtn.textContent = "回复";
    replyBtn.setAttribute("aria-label", "回复这条消息");
    replyBtn.addEventListener("click", function () { setReply(item); });
    meta.appendChild(replyBtn);
    body.appendChild(meta);

    /* v13 引用：对方撤回也留得住，因为发的时候已经把原话抄了一份 */
    if (item.reply_text || item.reply_nick) {
      var quote = document.createElement("p");
      quote.className = "chat-quote";
      var qNick = document.createElement("span");
      qNick.className = "chat-quote-nick";
      qNick.textContent = "@" + String(item.reply_nick || "某人").slice(0, 20);
      quote.appendChild(qNick);
      quote.appendChild(document.createTextNode("："));
      var qText = document.createElement("span");
      qText.className = "chat-quote-text";
      qText.textContent = String(item.reply_text || "").slice(0, 80);
      quote.appendChild(qText);
      body.appendChild(quote);
    }

    var text = document.createElement("p");
    text.className = "chat-text";
    text.textContent = String(item.content || "");
    text.title = formatClock(item.created_at);

    body.appendChild(text);
    li.appendChild(avatar);
    li.appendChild(body);
    return li;
  }

  function renderChat() {
    var list = app.chat || [];
    if (els.chatCount) els.chatCount.textContent = list.length < 10 ? "0" + list.length : String(list.length);
    var showEmpty = list.length === 0 && app.chatState !== "loading" && app.chatState !== "idle";
    [els.chatEmpty, els.chatDockEmpty].forEach(function (node) {
      if (!node) return;
      if (app.chatState === "error") node.textContent = app.chatError || "云端没连上，刷新试试。";
      else if (app.user) node.textContent = "还没有人说话，你可以先打个招呼。";
      else node.textContent = "还没人说话，登录来聊。";
      node.hidden = !showEmpty;
    });

    [els.chatList, els.chatDockList].forEach(function (container) {
      if (!container) return;
      var nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 72;
      container.replaceChildren();
      var lastAt = 0;
      list.forEach(function (item) {
        var at = item.created_at ? new Date(item.created_at).getTime() : 0;
        /* 隔了 5 分钟以上就插一条时间分隔，跟 QQ 的会话一样 */
        if (at && (!lastAt || at - lastAt > 5 * 60 * 1000)) container.appendChild(buildChatStamp(item.created_at));
        if (at) lastAt = at;
        container.appendChild(buildChatItem(item));
      });
      if (nearBottom || list.length <= 1) container.scrollTop = container.scrollHeight;
    });

    var latest = maxChatId();
    if (app.dockOpen || !app.chatSeenId) app.chatSeenId = latest;
    app.chatUnread = list.filter(function (item) { return (Number(item.id) || 0) > app.chatSeenId; }).length;
    renderChatState();
  }

  async function loadChat(force) {
    var client = initClient();
    if (!client) { renderChatState(); return; }
    if (app.chatState === "loading") return;
    app.chatState = "loading";
    renderChat();
    try {
      /* v13：先探一次 reply_* 列在不在，不在就按普通消息跑，绝不因为没跑 SQL 就白屏 */
      if (app.chatReplyOK === null) {
        var probe = await client.from(CHAT_TABLE).select("reply_nick").limit(1);
        app.chatReplyOK = !probe.error;
      }
      var fields = "id, user_id, nickname, content, created_at" + (app.chatReplyOK ? ", reply_nick, reply_text" : "");
      var res = await client.from(CHAT_TABLE).select(fields)
        .order("created_at", { ascending: false }).limit(MAX_CHAT);
      if (res.error) throw res.error;
      app.chat = (res.data || []).slice().reverse();
      app.chatState = "ready";
      app.chatError = "";
      var ids = app.chat.map(function (item) { return item.user_id; }).filter(Boolean);
      await loadProfiles(ids);
      renderChat();
      renderChatState();
      startChatPolling();
      subscribeChat();
    } catch (error) {
      app.chatState = "error";
      app.chatError = friendly(error);
      renderChat();
      renderChatState();
    }
  }

  async function sendChat(raw, fromDock) {
    var input = fromDock ? els.chatDockInput : els.chatInput;
    var hint = fromDock ? els.chatPanelNote : els.chatHint;
    var button = fromDock ? els.chatDockSend : els.chatSend;
    if (app.busy) return;
    if (!app.user) { openAuthDialog("login", "先登录，再聊天。"); return; }
    var content = String(raw != null ? raw : (input && input.value) || "").trim();
    if (!content) { if (hint) hint.textContent = "写点什么再发。"; return; }
    if (content.length > MAX_CHAT_CONTENT) { if (hint) hint.textContent = "太长了，" + MAX_CHAT_CONTENT + " 字以内。"; return; }

    app.busy = true;
    if (button) button.disabled = true;
    try {
      var payload = {
        user_id: app.user.id,
        nickname: nickOf(app.user, app.profile).slice(0, 24),
        content: content
      };
      var withReply = !!(app.chatReply && app.chatReplyOK !== false);
      if (withReply) {
        payload.reply_to = app.chatReply.id;
        payload.reply_nick = app.chatReply.nick;
        payload.reply_text = app.chatReply.text;
      }
      var res = await app.sb.from(CHAT_TABLE).insert(payload);
      if (res.error && withReply) {
        /* 没跑 v13 的 SQL：去掉引用再发一次，然后记住这台浏览器别再加引用列 */
        app.chatReplyOK = false;
        delete payload.reply_to;
        delete payload.reply_nick;
        delete payload.reply_text;
        res = await app.sb.from(CHAT_TABLE).insert(payload);
        if (!res.error && hint) hint.textContent = "回复列还没建，已按普通消息发出。";
      }
      if (res.error) { if (hint) hint.textContent = friendly(res.error); return; }
      if (input) input.value = "";
      if (hint && hint.textContent !== "回复列还没建，已按普通消息发出。") hint.textContent = "发出去了。";
      clearReply();
      toggleEmoji(false);
      updateChatCounter();
      await loadChat(true);
      markChatSeen();
      renderChat();
    } catch (error) {
      if (hint) hint.textContent = friendly(error);
    } finally {
      app.busy = false;
      if (button) button.disabled = !app.user;
      renderChatState();
    }
  }

  async function deleteChat(id) {
    if (!app.sb || !app.user) return;
    try {
      var res = await app.sb.from(CHAT_TABLE).delete().eq("id", id);
      if (res.error) { toast(friendly(res.error), true); return; }
      app.chat = (app.chat || []).filter(function (item) { return String(item.id) !== String(id); });
      renderChat();
      renderChatState();
    } catch (error) { toast(friendly(error), true); }
  }

  function updateChatCounter() {
    var length = String(els.chatInput && els.chatInput.value || "").length;
    if (els.chatRemain) els.chatRemain.textContent = String(Math.max(0, MAX_CHAT_CONTENT - length));
    [els.chatInput, els.chatDockInput].forEach(function (input) {
      if (!input) return;
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 120) + "px";
    });
  }

  function setChatLive(label) {
    if (!els.chatLive) return;
    els.chatLive.textContent = label;
    els.chatLive.setAttribute("data-live", label === "直接推送" ? "on" : "off");
  }

  function startChatPolling() {
    if (app.chatPoll || !app.sb) return;
    app.chatPoll = window.setInterval(function () {
      if (document.hidden || !app.sb) return;
      if (app.chatState === "loading") return;
      loadChat(false);
    }, CHAT_POLL);
  }

  function subscribeChat() {
    if (!app.sb || app.chatChannel || typeof app.sb.channel !== "function") return;
    try {
      app.chatChannel = app.sb.channel("qish-chat")
        .on("postgres_changes", { event: "*", schema: "public", table: CHAT_TABLE }, function () {
          if (app.chatState !== "loading") loadChat(false);
        })
        .subscribe(function (status) {
          setChatLive(status === "SUBSCRIBED" ? "直接推送" : "轮询中");
        });
    } catch (error) {
      app.chatChannel = null;
      setChatLive("轮询中");
    }
  }

  function markChatSeen() {
    app.chatSeenId = maxChatId();
    app.chatUnread = 0;
    renderChatState();
  }

  function openDock() {
    if (!els.dock || !els.dockPanel) return;
    app.dockOpen = true;
    els.dockPanel.hidden = false;
    els.dock.setAttribute("data-open", "true");
    if (els.bubble) els.bubble.setAttribute("aria-expanded", "true");
    document.body.classList.add("chat-dock-open");
    initClient();
    markChatSeen();
    renderChatState();
    loadChat(true);
    window.setTimeout(function () {
      if (els.chatDockInput && app.user) els.chatDockInput.focus({ preventScroll: true });
    }, 140);
  }

  function closeDock() {
    if (!els.dock || !els.dockPanel) return;
    app.dockOpen = false;
    els.dockPanel.hidden = true;
    els.dock.setAttribute("data-open", "false");
    if (els.bubble) els.bubble.setAttribute("aria-expanded", "false");
    document.body.classList.remove("chat-dock-open");
    markChatSeen();
    renderChatState();
  }

  function toggleDock() {
    if (app.dockOpen) closeDock();
    else openDock();
  }

  /* ---------------------------------------------------------------- guestbook */

  async function loadGuestbook(force) {
    var client = initClient();
    if (!client) { renderGuestbookState(); return; }
    if (app.guestState === "loading") return;
    app.guestState = "loading";
    if (els.gbHint && !app.user) els.gbHint.textContent = "正在加载留言…";
    try {
      var res = await client.from(GUEST_TABLE).select("id, user_id, nickname, content, created_at")
        .order("created_at", { ascending: false }).limit(MAX_MESSAGES);
      if (res.error) {
        app.guestState = "error";
        app.guestbook = [];
        app.guestError = friendly(res.error);
        renderGuestbook();
        renderGuestbookState();
        return;
      }
      app.guestState = "ready";
      app.guestbook = res.data || [];
      await loadProfiles(app.guestbook.map(function (item) { return item.user_id; }).filter(Boolean));
      renderGuestbook();
      renderGuestbookState();
    } catch (error) {
      app.guestState = "error";
      app.guestbook = [];
      app.guestError = friendly(error);
      renderGuestbook();
      renderGuestbookState();
    }
  }

  function renderGuestbook() {
    if (!els.gbList) return;
    var list = app.guestbook || [];
    if (els.gbCount) els.gbCount.textContent = list.length < 10 ? "0" + list.length : String(list.length);
    if (els.gbEmpty) {
      if (app.guestState === "error") {
        els.gbEmpty.textContent = app.guestError || "云端没连上，刷新试试。";
      } else if (app.user) {
        els.gbEmpty.textContent = "还没有人留言，你可以当第一个。";
      } else {
        els.gbEmpty.textContent = "还没留言，登录来一句。";
      }
      els.gbEmpty.hidden = list.length > 0 || app.guestState === "loading" || app.guestState === "idle";
    }
    els.gbList.replaceChildren();
    list.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "gb-item";
      li.setAttribute("data-gb-id", String(item.id));

      var head = document.createElement("div");
      head.className = "gb-item-head";

      var badge;
      if (item.user_id) {
        badge = document.createElement("button");
        badge.type = "button";
        badge.className = "gb-item-badge gb-item-badge-btn";
        badge.setAttribute("data-profile-user", String(item.user_id));
        badge.setAttribute("data-profile-name", String(item.nickname || "无名氏").slice(0, 24));
        badge.setAttribute("aria-label", "查看 " + String(item.nickname || "无名氏").slice(0, 24) + " 的个人主页");
        badge.title = "查看个人主页";
      } else {
        badge = document.createElement("span");
        badge.className = "gb-item-badge";
        badge.setAttribute("aria-hidden", "true");
      }
      paintAvatar(badge, avatarOf(item.user_id), initialOf(item.nickname));

      var who = document.createElement("div");
      who.className = "gb-item-who";
      var name = document.createElement("strong");
      name.textContent = String(item.nickname || "无名氏").slice(0, 24);
      var time = document.createElement("span");
      time.textContent = formatTime(item.created_at);
      who.appendChild(name);
      who.appendChild(time);

      head.appendChild(badge);
      head.appendChild(who);

      if (app.user && item.user_id === app.user.id) {
        var del = document.createElement("button");
        del.className = "gb-item-delete";
        del.type = "button";
        del.textContent = "删";
        del.setAttribute("aria-label", "删除这条留言");
        del.addEventListener("click", function () { deleteMessage(item.id); });
        head.appendChild(del);
      }

      var body = document.createElement("p");
      body.className = "gb-item-text";
      body.textContent = String(item.content || "");

      li.appendChild(head);
      li.appendChild(body);
      els.gbList.appendChild(li);
    });
  }

  async function postMessage(event) {
    event.preventDefault();
    if (app.busy) return;
    if (!app.sb || !app.user) {
      openAuthDialog("login", "先登录，再留言。");
      return;
    }
    var content = String(els.gbInput && els.gbInput.value || "").trim();
    if (content.length < 1) { if (els.gbHint) els.gbHint.textContent = "写点什么再发。"; return; }
    if (content.length > 500) { if (els.gbHint) els.gbHint.textContent = "太长了，500 字以内。"; return; }

    app.busy = true;
    if (els.gbSubmit) { els.gbSubmit.disabled = true; els.gbSubmit.textContent = "发送中…"; }
    try {
      var nickname = nickOf(app.user, app.profile);
      var res = await app.sb.from(GUEST_TABLE).insert({
        user_id: app.user.id,
        nickname: nickname.slice(0, 24),
        content: content
      });
      if (res.error) {
        if (els.gbHint) els.gbHint.textContent = friendly(res.error);
        return;
      }
      if (els.gbInput) els.gbInput.value = "";
      if (els.gbHint) els.gbHint.textContent = "发出去了。";
      await loadGuestbook(true);
    } catch (error) {
      if (els.gbHint) els.gbHint.textContent = friendly(error);
    } finally {
      app.busy = false;
      if (els.gbSubmit) els.gbSubmit.textContent = "发出去";
      renderGuestbookState();
    }
  }

  async function deleteMessage(id) {
    if (!app.sb || !app.user) return;
    try {
      var res = await app.sb.from(GUEST_TABLE).delete().eq("id", id);
      if (res.error) { toast(friendly(res.error), true); return; }
      app.guestbook = (app.guestbook || []).filter(function (item) { return String(item.id) !== String(id); });
      renderGuestbook();
    } catch (error) { toast(friendly(error), true); }
  }

  /* ---------------------------------------------------------------- wiring */

  function cacheElements() {
    els.trigger = $("#account-trigger");
    els.avatar = $("#account-avatar");
    els.name = $("#account-name");
    els.menu = $("#account-menu");
    els.menuName = $("#account-menu-name");
    els.menuSub = $("#account-menu-sub");
    els.menuProfile = $("#account-menu-profile");
    els.menuHome = $("#account-menu-home");
    els.menuLogout = $("#account-menu-logout");

    els.authDialog = $("#auth-dialog");
    els.authForm = $("#auth-form");
    els.authEmail = $("#auth-email");
    els.authPassword = $("#auth-password");
    els.authNickname = $("#auth-nickname");
    els.authNicknameField = $("#auth-nickname-field");
    els.authSubmit = $("#auth-submit");
    els.authMsg = $("#auth-msg");
    els.authClose = $("#auth-close");

    els.profileDialog = $("#profile-dialog");
    els.profileBadge = $("#profile-badge");
    els.profileName = $("#profile-name");
    els.profileMail = $("#profile-mail");
    els.profileNickname = $("#profile-nickname");
    els.profileSave = $("#profile-save");
    els.profilePush = $("#profile-push");
    els.profilePull = $("#profile-pull");
    els.profileMsg = $("#profile-msg");
    els.profileClose = $("#profile-close");
    els.profileAvatarBtn = $("#profile-avatar-btn");
    els.profileAvatarFile = $("#profile-avatar-file");
    els.profileBio = $("#profile-bio");
    els.profileBioCount = $("#profile-bio-count");
    els.profileBioView = $("#profile-bio-view");
    els.syncShelf = $("#profile-sync-shelf");
    els.syncManga = $("#profile-sync-manga");
    els.syncTime = $("#profile-sync-time");
    els.profileCoverPreview = $("#profile-cover-preview");
    els.profileCoverFile = $("#profile-cover-file");
    els.profileCoverUpload = $("#profile-cover-upload");
    els.profileCoverClear = $("#profile-cover-clear");

    els.personDialog = $("#person-dialog");
    els.personCover = $("#person-cover");
    els.personAvatar = $("#person-avatar");
    els.personName = $("#person-name");
    els.personBio = $("#person-bio");
    els.personHomeNote = $("#person-home-note");
    els.personRecent = $("#person-recent");
    els.personRecentList = $("#person-recent-list");
    els.personRhythm = $("#person-rhythm");
    els.personRhythmList = $("#person-rhythm-list");
    els.personEdit = $("#person-edit");
    els.personClose = $("#person-close");
    els.personCloseX = $("#person-close-x");

    els.chatCount = $("#chat-count");
    els.chatStateNode = $("#chat-state");
    els.chatLive = $("#chat-live");
    els.chatRefresh = $("#chat-refresh");
    els.chatList = $("#chat-list");
    els.chatEmpty = $("#chat-empty");
    els.chatForm = $("#chat-form");
    els.chatInput = $("#chat-input");
    els.chatSend = $("#chat-send");
    els.chatHint = $("#chat-hint");
    els.chatRemain = $("#chat-remain");

    els.dock = $("#chat-dock");
    els.dockPanel = $("#chat-panel");
    els.bubble = $("#chat-bubble");
    els.chatBadge = $("#chat-bubble-badge");
    els.chatPanelClose = $("#chat-panel-close");
    els.chatDockList = $("#chat-dock-list");
    els.chatDockEmpty = $("#chat-dock-empty");
    els.chatDockForm = $("#chat-dock-form");
    els.chatDockInput = $("#chat-dock-input");
    els.chatDockSend = $("#chat-dock-send");
    els.chatPanelNote = $("#chat-panel-note");

    els.chatReply = $("#chat-reply");
    els.chatReplyText = $("#chat-reply-text");
    els.chatReplyCancel = $("#chat-reply-cancel");
    els.chatDockReply = $("#chat-dock-reply");
    els.chatDockReplyText = $("#chat-dock-reply-text");
    els.chatDockReplyCancel = $("#chat-dock-reply-cancel");
    els.chatEmoji = $("#chat-emoji");
    els.chatEmojiToggle = $("#chat-emoji-toggle");

    els.gbForm = $("#gb-form");
    els.gbInput = $("#gb-input");
    els.gbSubmit = $("#gb-submit");
    els.gbHint = $("#gb-hint");
    els.gbList = $("#gb-list");
    els.gbEmpty = $("#gb-empty");
    els.gbCount = $("#gb-count");
    els.gbState = $("#gb-state");
    els.gbRefresh = $("#gb-refresh");
  }

  function wire() {
    if (els.trigger) {
      els.trigger.addEventListener("click", function (event) {
        event.stopPropagation();
        if (app.user) toggleMenu();
        else openAuthDialog("login");
      });
    }
    document.addEventListener("click", function (event) {
      if (!els.menu || els.menu.hidden) return;
      if (els.menu.contains(event.target) || (els.trigger && els.trigger.contains(event.target))) return;
      closeMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && els.menu && !els.menu.hidden) closeMenu();
    });

    if (els.menuProfile) {
      els.menuProfile.addEventListener("click", function () {
        if (app.user) openProfileDialog();
        else openAuthDialog("login");
      });
    }
    if (els.menuHome) {
      els.menuHome.addEventListener("click", function () {
        if (app.user) openPersonPage(app.user.id);
        else openAuthDialog("login");
      });
    }
    if (els.menuLogout) els.menuLogout.addEventListener("click", signOut);

    $$("[data-auth-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () { setAuthMode(tab.getAttribute("data-auth-tab")); });
    });
    if (els.authForm) els.authForm.addEventListener("submit", submitAuth);
    if (els.authClose) els.authClose.addEventListener("click", closeAuthDialog);
    if (els.authDialog) {
      els.authDialog.addEventListener("close", function () { lockBody(false); });
      els.authDialog.addEventListener("cancel", function () { lockBody(false); });
    }

    if (els.profileClose) els.profileClose.addEventListener("click", closeProfileDialog);
    if (els.profileDialog) {
      els.profileDialog.addEventListener("close", function () { lockBody(false); });
      els.profileDialog.addEventListener("cancel", function () { lockBody(false); });
    }
    if (els.profileSave) els.profileSave.addEventListener("click", saveProfile);
    if (els.profileAvatarBtn) els.profileAvatarBtn.addEventListener("click", pickAvatar);
    if (els.profileAvatarFile) els.profileAvatarFile.addEventListener("change", onAvatarPicked);
    $$("[data-cover-preset]").forEach(function (button) {
      button.addEventListener("click", function () { chooseCoverPreset(button.getAttribute("data-cover-preset")); });
    });
    if (els.profileCoverUpload) els.profileCoverUpload.addEventListener("click", pickCover);
    if (els.profileCoverFile) els.profileCoverFile.addEventListener("change", onCoverPicked);
    if (els.profileCoverClear) els.profileCoverClear.addEventListener("click", clearCover);
    if (els.profileBio) {
      els.profileBio.addEventListener("input", function () {
        if (els.profileBioCount) els.profileBioCount.textContent = String(els.profileBio.value.length) + " / " + MAX_BIO;
      });
    }
    if (els.profilePush) {
      els.profilePush.addEventListener("click", async function () {
        setProfileMessage("正在上传…");
        var res = await pushState(false);
        setProfileMessage(res.ok ? "已上传。" : "上传失败。", res.ok ? "ok" : "error");
      });
    }
    if (els.profilePull) {
      els.profilePull.addEventListener("click", async function () {
        setProfileMessage("正在拉回…");
        var res = await pullState();
        if (res.ok) setProfileMessage("从云端合并：" + res.shelf + " 部番剧 · 第 " + (res.manga ? res.manga + 1 : "—") + " 页。", "ok");
        else setProfileMessage(friendly(res.error), "error");
      });
    }

    if (els.personClose) els.personClose.addEventListener("click", closePersonPage);
    if (els.personCloseX) els.personCloseX.addEventListener("click", closePersonPage);
    if (els.personEdit) {
      els.personEdit.addEventListener("click", function () {
        closePersonPage();
        openProfileDialog();
      });
    }
    if (els.personDialog) {
      els.personDialog.addEventListener("click", function (event) { if (event.target === els.personDialog) closePersonPage(); });
      els.personDialog.addEventListener("close", function () {
        lockBody(false);
        var trigger = personState.trigger;
        personState.trigger = null;
        if (trigger && document.contains(trigger) && trigger.offsetParent !== null && typeof trigger.focus === "function") trigger.focus({ preventScroll: true });
      });
      els.personDialog.addEventListener("cancel", function () { lockBody(false); });
    }
    /* v10.4 · click a chat / guestbook avatar to open that sender's homepage */
    document.addEventListener("click", function (event) {
      var trigger = event.target && event.target.closest && event.target.closest("[data-profile-user]");
      if (!trigger) return;
      event.preventDefault();
      event.stopPropagation();
      openPersonPage(trigger.getAttribute("data-profile-user"), trigger.getAttribute("data-profile-name") || "");
    });

    if (els.gbForm) els.gbForm.addEventListener("submit", postMessage);
    if (els.gbRefresh) {
      els.gbRefresh.addEventListener("click", function () {
        app.guestState = "idle";
        loadGuestbook(true);
      });
    }

    function wireChatForm(form, input, fromDock) {
      if (form) {
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          sendChat(null, fromDock);
        });
      }
      if (form) {
        /* 没登录时整块输入区都是“去登录”的入口（表情条、回复取消这些按钮不算） */
        form.addEventListener("click", function (event) {
          if (event.target.closest(".chat-emoji-btn, .chat-emoji, .chat-reply-x, .chat-reply")) return;
          if (!app.user) openAuthDialog("login");
        });
      }
      if (input) {
        input.addEventListener("input", updateChatCounter);
        input.addEventListener("keydown", function (event) {
          if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            sendChat(null, fromDock);
          }
        });
      }
    }
    wireChatForm(els.chatForm, els.chatInput, false);
    wireChatForm(els.chatDockForm, els.chatDockInput, true);
    [els.chatReplyCancel, els.chatDockReplyCancel].forEach(function (btn) {
      if (btn) btn.addEventListener("click", clearReply);
    });
    if (els.chatEmojiToggle) {
      els.chatEmojiToggle.addEventListener("click", function () { toggleEmoji(); });
    }
    initEmoji();
    if (els.chatRefresh) {
      els.chatRefresh.addEventListener("click", function () { loadChat(true); });
    }
    if (els.bubble) els.bubble.addEventListener("click", toggleDock);
    if (els.chatPanelClose) els.chatPanelClose.addEventListener("click", closeDock);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && app.dockOpen) closeDock();
    });
  }

  /* ======================================================================
     聊天气泡 + 头像框（只改自己的那条，别人保持默认）
     ====================================================================== */
  var CHAT_STYLE_KEY = "qish-chat-style-v1";
  var CHAT_BUBBLES = [
    { id: "ink", name: "墨块" },
    { id: "paper", name: "白纸" },
    { id: "tape", name: "胶带" },
    { id: "burst", name: "爆炸" }
  ];
  var CHAT_FRAMES = [
    { id: "none", name: "无框" },
    { id: "bold", name: "粗框" },
    { id: "dots", name: "网点" },
    { id: "twin", name: "双线" }
  ];
  var chatStyle = { bubble: "ink", frame: "bold" };

  function readChatStyle() {
    var raw = null;
    try { raw = localStorage.getItem(CHAT_STYLE_KEY); } catch (error) { raw = null; }
    if (!raw) return;
    var saved = null;
    try { saved = JSON.parse(raw); } catch (error) { saved = null; }
    if (!saved) return;
    if (CHAT_BUBBLES.some(function (item) { return item.id === saved.bubble; })) chatStyle.bubble = saved.bubble;
    if (CHAT_FRAMES.some(function (item) { return item.id === saved.frame; })) chatStyle.frame = saved.frame;
  }

  function paintChatStyle() {
    document.documentElement.dataset.chatBubble = chatStyle.bubble;
    document.documentElement.dataset.chatFrame = chatStyle.frame;
  }

  function saveChatStyle() {
    try { localStorage.setItem(CHAT_STYLE_KEY, JSON.stringify(chatStyle)); } catch (error) { /* 隐私模式 */ }
    paintChatStyle();
    $$(".chat-style-chip").forEach(function (chip) {
      var on = chip.dataset.bubble ? chip.dataset.bubble === chatStyle.bubble : chip.dataset.frame === chatStyle.frame;
      chip.classList.toggle("is-on", on);
      chip.setAttribute("aria-pressed", String(on));
    });
  }

  function buildChatStyleChip(option, kind) {
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chat-style-chip chat-style-chip-" + kind;
    chip.dataset[kind] = option.id;
    chip.setAttribute("aria-label", option.name);
    chip.innerHTML = '<span class="chat-style-preview" aria-hidden="true"><i></i></span><span class="chat-style-name"></span>';
    chip.querySelector(".chat-style-name").textContent = option.name;
    chip.addEventListener("click", function () {
      if (kind === "bubble") chatStyle.bubble = option.id;
      else chatStyle.frame = option.id;
      saveChatStyle();
    });
    return chip;
  }

  function initChatStyle() {
    readChatStyle();
    paintChatStyle();
    var toggle = $("#chat-style-toggle");
    var panel = $("#chat-style-panel");
    var bubbleRow = $("#chat-bubble-options");
    var frameRow = $("#chat-frame-options");
    if (bubbleRow && !bubbleRow.childElementCount) {
      CHAT_BUBBLES.forEach(function (option) { bubbleRow.appendChild(buildChatStyleChip(option, "bubble")); });
    }
    if (frameRow && !frameRow.childElementCount) {
      CHAT_FRAMES.forEach(function (option) { frameRow.appendChild(buildChatStyleChip(option, "frame")); });
    }
    saveChatStyle();
    if (!toggle || !panel) return;
    toggle.addEventListener("click", function () {
      var next = panel.hidden;
      panel.hidden = !next;
      toggle.setAttribute("aria-expanded", String(next));
    });
    document.addEventListener("click", function (event) {
      if (panel.hidden) return;
      var target = event.target;
      if (target.closest && (target.closest("#chat-style-panel") || target.closest("#chat-style-toggle"))) return;
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) {
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  async function boot() {
    cacheElements();
    wire();
    initChatStyle();
    renderAccount();
    renderGuestbookState();
    renderChatState();

    if (hasStoredSession()) {
      var client = initClient();
      if (client) {
        applyCachedProfile();
        renderAccount();
        try {
          var session = await client.auth.getSession();
          if (session && session.data && session.data.session && session.data.session.user) {
            app.user = session.data.session.user;
            app.profile = await loadProfile();
            renderAccount();
            pullState();
            loadGuestbook();
            loadChat();
          } else {
            loadGuestbook();
            loadChat();
          }
        } catch (error) {
          loadGuestbook();
          loadChat();
        }
      }
    } else {
      /* 没有登录态就先不联网：滚到留言板 / 聊天室，或点开右下角聊天气泡再初始化 */
      if ("IntersectionObserver" in window) {
        var pending = { guestbook: true, chat: true };
        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var id = entry.target.id;
            if (id === "guestbook" && pending.guestbook) {
              pending.guestbook = false;
              renderGuestbookState();
              loadGuestbook();
            }
            if (id === "chat" && pending.chat) {
              pending.chat = false;
              loadChat();
            }
          });
          if (!pending.guestbook && !pending.chat) observer.disconnect();
        }, { rootMargin: "240px 0px" });
        ["#guestbook", "#chat"].forEach(function (selector) {
          var node = $(selector);
          if (node) observer.observe(node);
        });
      }
    }
    app.booted = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* 给自动化留的只读接口 */
  window.__QISH_ACCOUNT__ = {
    get client() { return initClient(); },
    get user() { return app.user ? { id: app.user.id, email: app.user.email } : null; },
    get chatStyle() { return { bubble: chatStyle.bubble, frame: chatStyle.frame }; },
    setChatStyle: function (next) {
      if (next && CHAT_BUBBLES.some(function (item) { return item.id === next.bubble; })) chatStyle.bubble = next.bubble;
      if (next && CHAT_FRAMES.some(function (item) { return item.id === next.frame; })) chatStyle.frame = next.frame;
      saveChatStyle();
      return { bubble: chatStyle.bubble, frame: chatStyle.frame };
    },
    get nickname() { return app.user ? nickOf(app.user, app.profile) : null; },
    get bio() { return app.bio || ""; },
    get avatar() { return app.avatar || ""; },
    get cover() { return app.cover || ""; },
    get rhythm() { return cleanRhythm(app.rhythm); },
    get pendingAvatar() { return app.pendingAvatar; },
    get pendingCover() { return app.pendingCover; },
    get person() { return { userId: personState.userId, name: personState.name, bio: personState.bio, avatar: personState.avatar, cover: personState.cover, rhythm: cleanRhythm(personState.rhythm || []), self: personState.self, loading: personState.loading }; },
    get guestbook() { return app.guestbook.slice(); },
    get guestState() { return app.guestState; },
    get chat() { return app.chat.slice(); },
    get chatState() { return app.chatState; },
    get chatUnread() { return app.chatUnread; },
    get dockOpen() { return app.dockOpen; },
    get lastSyncAt() { return app.lastSyncAt; },
    openAuth: openAuthDialog,
    openProfile: openProfileDialog,
    openPerson: openPersonPage,
    profileCodec: { encode: encodeProfileBio, decode: decodeProfileBio, cleanCover: cleanCover, coverForDisplay: coverForDisplay, shrinkCover: shrinkCover, previewCover: function (cover) { app.pendingCover = cleanCover(cover); renderProfileDialog(); } },
    openChat: openDock,
    closeChat: closeDock,
    reloadGuestbook: function () { app.guestState = "idle"; return loadGuestbook(true); },
    reloadChat: function () { return loadChat(true); },
    sendChat: function (text) { return sendChat(text, false); },
    saveProfile: saveProfile,
    saveRhythm: saveRhythm,
    push: function () { return pushState(false); },
    pull: function () { return pullState(); }
  };
})();
