/* ==========================================================================
   QISHの窝 — 2010s manga / anime personal nest
   - Blog UI: navigation, pure black/white theme, flowing monochrome manga wall
   - Bangumi anime shelf: search animation subjects and keep local favorites
   - Local photo gallery (IndexedDB); 梓 as a lightweight Live2D mascot
   - 梓 as a lightweight Live2D mascot: cursor follow, blink, breathing & sway
   - Everything is static; photos and theme choice stay in this browser.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var clamp = function (value, min, max) { return Math.min(max, Math.max(min, value)); };
  var lerpFactor = function (dt, rate) { return 1 - Math.exp(-dt * rate); };
  var smooth = function (x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
  var pad2 = function (value) { return String(value).padStart(2, "0"); };

  /* ---------- shared DOM ---------- */
  var header = $("#site-header");
  var menuButton = $("#menu-toggle");
  var siteNav = $("#site-nav");
  var navLinks = $$(".site-nav a");
  var heroSection = $("#home");
  var heroStage = $("#model-stage");
  var liveCanvas = $("#live-canvas");
  var errorBox = $("#model-error");
  var errorText = $("#model-error-text");
  var mascotBlinkButton = $("#mascot-blink");
  var revealElements = $$("[data-reveal]");
  var sectionElements = ["home", "about", "bangumi", "gallery", "manga", "guestbook", "chat"].map(function (id) {
    return document.getElementById(id);
  });
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = reduceQuery.matches;

  /* ======================================================================
     NAVIGATION, MOBILE MENU, HEADER STATE, SCROLL REVEALS
     ====================================================================== */

  function setMenu(open, moveFocus) {
    var isOpen = document.body.classList.contains("nav-open");
    if (open === isOpen) return;
    document.body.classList.toggle("nav-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    var label = $(".sr-only", menuButton);
    if (label) label.textContent = open ? "关闭导航" : "打开导航";
    if (open && moveFocus !== false && navLinks.length) navLinks[0].focus({ preventScroll: true });
  }

  menuButton.addEventListener("click", function () {
    setMenu(!document.body.classList.contains("nav-open"), true);
  });
  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      if (document.body.classList.contains("nav-open")) setMenu(false, false);
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      setMenu(false, false);
      menuButton.focus();
    }
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 900 && document.body.classList.contains("nav-open")) setMenu(false, false);
  });

  var scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;
    // v10.1: in deck mode every section is a side-by-side slide with offsetTop 0;
    // the legacy window scroll spy would pick "chat" on resize. The pager owns nav state.
    if (document.documentElement.classList.contains("pager-on")) return;
    var y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    header.classList.toggle("is-scrolled", y > 12);
    var marker = y + window.innerHeight * 0.36;
    var activeId = sectionElements[0].id;
    for (var i = 0; i < sectionElements.length; i += 1) {
      if (sectionElements[i] && sectionElements[i].offsetTop <= marker) activeId = sectionElements[i].id;
    }
    navLinks.forEach(function (link) {
      var on = link.getAttribute("data-nav") === activeId;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  }, { passive: true });
  window.addEventListener("resize", updateOnScroll, { passive: true });
  updateOnScroll();

  function showAllReveals() {
    revealElements.forEach(function (el) { el.classList.add("is-visible"); });
  }
  if (reduceMotion || !("IntersectionObserver" in window)) {
    showAllReveals();
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.07, rootMargin: "0px 0px -4% 0px" });
    revealElements.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ======================================================================
     PURE BLACK / PURE WHITE THEME
     ====================================================================== */

  function applyTheme(theme, persist) {
    var next = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    $$("[data-theme-choice]").forEach(function (button) {
      var choice = button.getAttribute("data-theme-choice");
      var active = choice === next;
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("title", active
        ? (next === "light" ? "当前为纯白背景" : "当前为纯黑背景")
        : "切换到" + (choice === "light" ? "纯白背景" : "纯黑背景"));
    });
    var themeMeta = $("#theme-color-meta");
    if (themeMeta) themeMeta.setAttribute("content", next === "light" ? "#ffffff" : "#000000");
    if (persist !== false) {
      try { localStorage.setItem("qish-blog-theme", next); } catch (error) { /* private mode */ }
    }
    return next;
  }

  $$("[data-theme-choice]").forEach(function (button) {
    button.addEventListener("click", function () {
      applyTheme(button.getAttribute("data-theme-choice"), true);
    });
  });
  window.addEventListener("storage", function (event) {
    if (event.key === "qish-blog-theme" && (event.newValue === "light" || event.newValue === "dark")) {
      applyTheme(event.newValue, false);
    }
  });
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark", false);

  function syncModalLock() {
    var photoOpen = !!($("#photo-dialog") && $("#photo-dialog").open);
    var mangaOpen = !!($("#manga-dialog") && $("#manga-dialog").open);
    document.body.classList.toggle("modal-open", photoOpen || mangaOpen);
  }

  /* ======================================================================
     LOCAL PHOTO WALL (Snapshots)
     - File input + drag/drop, validated by decoding.
     - Originals stored as Blobs in IndexedDB; never uploaded.
     - Native <dialog> lightbox with keyboard wrap-around and focus return.
     ====================================================================== */

  var gallerySection = $("#gallery");
  var galleryShell = $("#gallery-shell");
  var galleryEmpty = $("#gallery-empty");
  var galleryDrop = $("#gallery-drop");
  var galleryCount = $("#gallery-count");
  var galleryGridWrap = $("#gallery-grid-wrap");
  var galleryGrid = $("#gallery-grid");
  var galleryAdd = $("#gallery-add");
  var galleryClear = $("#gallery-clear");
  var galleryAddTile = $("#gallery-add-tile");
  var galleryPick = $("#gallery-pick");
  var galleryPrivacyText = $(".gallery-privacy span");
  var photoInput = $("#photo-input");
  var photoDialog = $("#photo-dialog");
  var photoDialogImg = $("#photo-dialog-img");
  var photoDialogCount = $("#photo-dialog-count");
  var photoDialogTitle = $("#photo-dialog-title");
  var photoDialogSub = $("#photo-dialog-sub");
  var photoDialogClose = $("#photo-dialog-close");
  var photoPrev = $("#photo-prev");
  var photoNext = $("#photo-next");
  var photoDialogRemove = $("#photo-dialog-remove");
  var photoDialogOrig = $("#photo-dialog-orig");
  var toastEl = $("#toast");

  var MAX_PHOTOS = 60;
  var MAX_FILE_SIZE = 20 * 1024 * 1024;
  var CLOUD_URL = "https://gmrzngjwwqftkwatrqcd.supabase.co";
  var CLOUD_KEY = "sb_publishable_93641cSzi9EF-iRoYbvGXw_iDqbYQwI";
  var GALLERY_TABLE = "qish_gallery";
  var GALLERY_BUCKET = "qish-gallery";
  var MAX_UPLOAD_SIDE = 1800;
  var UPLOAD_QUALITY = 0.86;
  var ALLOWED_MIME = { "image/jpeg": true, "image/jpg": true, "image/png": true, "image/webp": true, "image/gif": true, "image/avif": true, "image/bmp": true };
  var ALLOWED_EXT = { jpg: true, jpeg: true, png: true, webp: true, gif: true, avif: true, bmp: true };

  var gallery = {
    ready: false,
    sb: null,
    user: null,
    photos: [],
    importing: false,
    dialogIndex: -1,
    dialogTrigger: null,
    toastTimer: 0
  };
  var galleryReadyPromise = null;

  function showToast(message, isError) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(gallery.toastTimer);
    gallery.toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 4200 + Math.min(String(message).length * 32, 1600));
  }

  function makePhotoId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "photo-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function shortName(name) {
    var value = String(name || "照片");
    return value.length > 28 ? value.slice(0, 25) + "…" : value;
  }
  function extensionOf(name) {
    var clean = String(name || "").toLowerCase();
    var dot = clean.lastIndexOf(".");
    return dot >= 0 ? clean.slice(dot + 1) : "";
  }
  function mimeForFile(file) {
    var type = String(file.type || "").toLowerCase();
    if (type && type !== "application/octet-stream") return type;
    var map = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", bmp: "image/bmp" };
    return map[extensionOf(file.name)] || "image/*";
  }
  function isAcceptedImage(file) {
    var type = String(file.type || "").toLowerCase();
    var ext = extensionOf(file.name);
    if (type === "image/svg+xml") return false;
    if (ALLOWED_MIME[type]) return true;
    return !!ALLOWED_EXT[ext] && (!type || type.indexOf("image/") === 0);
  }
  function probeImage(file) {
    return new Promise(function (resolve) {
      var url;
      var image = new Image();
      var done = false;
      function finish(result) {
        if (done) return;
        done = true;
        image.onload = null;
        image.onerror = null;
        if (url) { try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ } }
        resolve(result);
      }
      try { url = URL.createObjectURL(file); } catch (error) { resolve(null); return; }
      image.onload = function () {
        if (image.naturalWidth > 0 && image.naturalHeight > 0) finish({ width: image.naturalWidth, height: image.naturalHeight });
        else finish(null);
      };
      image.onerror = function () { finish(null); };
      image.src = url;
    });
  }
  function updatePrivacyNote() { /* 说明文字已删，这里留空 */ }
  function cloudClient() {
    if (gallery.sb) return gallery.sb;
    /* 账号模块已经建好客户端时直接复用，省得两个实例抢着刷新 token */
    var shared = window.__QISH_ACCOUNT__;
    if (shared && shared.client) {
      gallery.sb = shared.client;
      return gallery.sb;
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") return null;
    try {
      gallery.sb = window.supabase.createClient(CLOUD_URL, CLOUD_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: "sb-gmrzngjwwqftkwatrqcd-auth-token" }
      });
    } catch (error) { gallery.sb = null; }
    return gallery.sb;
  }
  async function currentUser() {
    var sb = cloudClient();
    if (!sb) return null;
    try {
      var res = await sb.auth.getSession();
      var session = res && res.data ? res.data.session : null;
      gallery.user = session && session.user ? session.user : null;
    } catch (error) { gallery.user = null; }
    return gallery.user;
  }
  function profileNick() {
    try {
      var raw = JSON.parse(window.localStorage.getItem("qish-profile-v1") || "null");
      if (raw && typeof raw === "object") return String(raw.nickname || raw.nick || "").slice(0, 24);
    } catch (error) { /* ignore */ }
    return "";
  }
  function publicUrlOf(path) {
    var sb = cloudClient();
    if (!sb || !path) return "";
    try {
      var out = sb.storage.from(GALLERY_BUCKET).getPublicUrl(path);
      return out && out.data ? out.data.publicUrl : "";
    } catch (error) { return ""; }
  }
  function cloudPhoto(row) {
    return {
      id: String(row.id),
      name: row.name || "照片",
      nick: row.nick || "",
      path: row.path || "",
      url: publicUrlOf(row.path),
      width: row.width || 0,
      height: row.height || 0,
      mine: !!(gallery.user && row.user_id && String(row.user_id) === String(gallery.user.id))
    };
  }
  async function loadCloudPhotos() {
    var sb = cloudClient();
    if (!sb) return [];
    var res = await sb
      .from(GALLERY_TABLE)
      .select("id,name,path,nick,width,height,user_id,created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_PHOTOS);
    if (res.error) throw res.error;
    return (res.data || []).map(cloudPhoto);
  }
  async function reloadCloudPhotos() {
    try {
      await currentUser();
      gallery.photos = await loadCloudPhotos();
    } catch (error) {
      gallery.photos = [];
    }
    renderGallery();
    return gallery.photos;
  }
  function shrinkImage(file, maxSide, quality) {
    return new Promise(function (resolve) {
      if (!window.createImageBitmap) { resolve(null); return; }
      window.createImageBitmap(file).then(function (bitmap) {
        var scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
        var width = Math.max(1, Math.round(bitmap.width * scale));
        var height = Math.max(1, Math.round(bitmap.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        var ctx = canvas.getContext("2d");
        if (!ctx) { resolve(null); return; }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0, width, height);
        if (typeof bitmap.close === "function") bitmap.close();
        canvas.toBlob(function (blob) { resolve(blob); }, "image/jpeg", quality);
      }).catch(function () { resolve(null); });
    });
  }
  async function uploadPhoto(photo, user) {
    var sb = cloudClient();
    if (!sb) throw new Error("no client");
    var blob = photo.blob;
    var type = photo.type;
    var ext = extensionOf(photo.name) || "jpg";
    if (type !== "image/gif" && (blob.size > 1.6 * 1024 * 1024 || Math.max(photo.width, photo.height) > MAX_UPLOAD_SIDE)) {
      var small = await shrinkImage(blob, MAX_UPLOAD_SIDE, UPLOAD_QUALITY);
      if (small) { blob = small; type = "image/jpeg"; ext = "jpg"; }
    }
    if (!/^(image\/jpeg|image\/png|image\/webp|image\/gif|image\/avif|image\/bmp)$/.test(type)) { type = "image/jpeg"; ext = "jpg"; }
    var path = String(user.id) + "/" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    var up = await sb.storage.from(GALLERY_BUCKET).upload(path, blob, { contentType: type, upsert: false, cacheControl: "31536000" });
    if (up.error) throw up.error;
    var ins = await sb.from(GALLERY_TABLE).insert({
      user_id: user.id,
      name: shortName(photo.name),
      path: path,
      nick: profileNick(),
      width: photo.width,
      height: photo.height
    }).select("id,name,path,nick,width,height,user_id").single();
    if (ins.error) {
      try { await sb.storage.from(GALLERY_BUCKET).remove([path]); } catch (error) { /* ignore */ }
      throw ins.error;
    }
    return ins.data;
  }
  async function removeCloudPhoto(photo) {
    var sb = cloudClient();
    if (!sb) throw new Error("no client");
    var del = await sb.from(GALLERY_TABLE).delete().eq("id", photo.id);
    if (del.error) throw del.error;
    try { await sb.storage.from(GALLERY_BUCKET).remove([photo.path]); } catch (error) { /* 对象可能已不在 */ }
  }
  function createPhotoCard(photo, index) {
    var card = document.createElement("figure");
    card.className = "photo-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("data-photo-id", photo.id);

    var openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "photo-open";
    openButton.setAttribute("data-photo-open", photo.id);
    openButton.setAttribute("aria-label", "放大查看照片 " + (index + 1) + "：" + photo.name);
    openButton.title = "点开看大图";

    var image = document.createElement("img");
    image.src = photo.url;
    image.alt = photo.name || "照片";
    image.draggable = false;
    image.decoding = "async";
    image.loading = "lazy";
    image.addEventListener("error", function () { image.alt = "这张图显示不了"; });
    openButton.appendChild(image);

    card.appendChild(openButton);
    return card;
  }
  function renderGallery() {
    if (!galleryGrid) return;
    galleryCount.textContent = pad2(gallery.photos.length);
    var hasPhotos = gallery.photos.length > 0;
    galleryEmpty.hidden = hasPhotos;
    galleryGridWrap.hidden = !hasPhotos;
    galleryAdd.hidden = !hasPhotos;
    galleryClear.hidden = !hasPhotos;
    galleryGrid.replaceChildren();
    gallery.photos.forEach(function (photo, index) {
      galleryGrid.appendChild(createPhotoCard(photo, index));
    });
    updatePrivacyNote();
  }
  function setGalleryBusy(busy) {
    gallery.importing = busy;
    galleryShell.classList.toggle("is-importing", busy);
    galleryShell.setAttribute("aria-busy", String(busy));
    [galleryPick, galleryAdd, galleryAddTile].forEach(function (button) {
      if (button) button.disabled = busy;
    });
    var label = galleryAdd ? galleryAdd.querySelector("span") : null;
    if (label) label.textContent = busy ? "导入中…" : "添加照片";
  }
  function findPhotoIndex(id) {
    for (var i = 0; i < gallery.photos.length; i += 1) {
      if (gallery.photos[i].id === id) return i;
    }
    return -1;
  }
  function uploadReason(error) {
    var msg = error && error.message ? String(error.message) : "";
    if (/Invalid API key|invalid jwt|JWT expired|401/i.test(msg)) return "云端钥匙失效了，等站长换新的";
    if (/Bucket not found/i.test(msg)) return "相册仓库还没建好";
    if (/row-level security|permission denied|42501/i.test(msg)) return "相册权限没配好";
    if (/Failed to fetch|NetworkError|network/i.test(msg)) return "网络断了，再试一次";
    if (/exceeded the maximum allowed size/i.test(msg)) return "这张太大，压一下再传";
    return msg ? msg.slice(0, 40) : "没传上去，再试一次";
  }
  async function addPhotoFiles(fileList) {
    if (galleryReadyPromise) await galleryReadyPromise;
    if (gallery.importing) return;
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var user = await currentUser();
    if (!user) {
      var stale = false;
      try { stale = !!window.localStorage.getItem("sb-gmrzngjwwqftkwatrqcd-auth-token"); } catch (error) { stale = false; }
      showToast(stale ? "登录过期了，点一下登录重新进。" : "先登录再传照片。", true);
      var trigger = document.getElementById("account-trigger");
      if (trigger) trigger.click();
      return;
    }
    setGalleryBusy(true);
    try {
      var room = Math.max(0, MAX_PHOTOS - gallery.photos.length);
      var rejected = { types: 0, sizes: 0, decode: 0, limit: 0 };
      var accepted = [];
      for (var i = 0; i < files.length; i += 1) {
        var file = files[i];
        if (accepted.length >= room) { rejected.limit += 1; continue; }
        if (!isAcceptedImage(file)) { rejected.types += 1; continue; }
        if (file.size > MAX_FILE_SIZE) { rejected.sizes += 1; continue; }
        var dimensions = await probeImage(file);
        if (!dimensions) { rejected.decode += 1; continue; }
        accepted.push({
          name: file.name || "照片",
          type: mimeForFile(file),
          blob: file,
          width: dimensions.width,
          height: dimensions.height
        });
      }
      var uploaded = 0;
      var failed = 0;
      var firstError = null;
      for (var j = 0; j < accepted.length; j += 1) {
        try {
          var row = await uploadPhoto(accepted[j], user);
          var fresh = cloudPhoto(row);
          fresh.mine = true;
          gallery.photos.unshift(fresh);
          uploaded += 1;
        } catch (error) {
          failed += 1;
          if (!firstError) firstError = error;
        }
        renderGallery();
      }
      if (uploaded) {
        var parts = ["传好 " + uploaded + " 张"];
        if (failed) parts.push(failed + " 张没传上去");
        if (rejected.limit) parts.push("最多 " + MAX_PHOTOS + " 张");
        if (rejected.types) parts.push(rejected.types + " 个不是图片");
        if (rejected.sizes) parts.push(rejected.sizes + " 张太大");
        if (rejected.decode) parts.push(rejected.decode + " 张读不出来");
        showToast(parts.join("；"), false);
      } else {
        var reasons = [];
        if (failed) reasons.push(uploadReason(firstError) + (failed > 1 ? "（" + failed + " 张都没传上）" : ""));
        if (rejected.limit) reasons.push("相册最多 " + MAX_PHOTOS + " 张，先删几张");
        if (rejected.types) reasons.push(rejected.types + " 个文件不是图片");
        if (rejected.sizes) reasons.push(rejected.sizes + " 张超过 20MB");
        if (rejected.decode) reasons.push(rejected.decode + " 张读不出来");
        showToast(reasons.length ? reasons.join("；") : "没有能传的照片", true);
      }
    } finally {
      setGalleryBusy(false);
    }
  }
  async function deletePhoto(id) {
    var index = findPhotoIndex(id);
    if (index < 0) return false;
    var target = gallery.photos[index];
    if (!target.mine) {
      showToast("这张是别人传的，删不了。", true);
      return false;
    }
    setGalleryBusy(true);
    try { await removeCloudPhoto(target); }
    catch (error) {
      setGalleryBusy(false);
      showToast("没删掉，稍后再试。", true);
      return false;
    }
    setGalleryBusy(false);
    index = findPhotoIndex(id);
    if (index >= 0) gallery.photos.splice(index, 1);
    renderGallery();
    showToast("已删掉一张。", false);
    return true;
  }
  async function clearAllPhotos() {
    if (gallery.importing) return;
    var mine = gallery.photos.filter(function (photo) { return photo.mine; });
    if (!mine.length) {
      showToast("没有你能删的照片。", true);
      return;
    }
    if (!window.confirm("删掉你传的 " + mine.length + " 张照片？删了就没了。")) return;
    setGalleryBusy(true);
    for (var i = 0; i < mine.length; i += 1) {
      try { await removeCloudPhoto(mine[i]); } catch (error) { /* 跳过的稍后再说 */ }
    }
    setGalleryBusy(false);
    gallery.photos = gallery.photos.filter(function (photo) { return !photo.mine; });
    if (photoDialog.open) photoDialog.close();
    renderGallery();
    showToast("清好了。", false);
    window.setTimeout(function () {
      var fallback = gallery.photos.length ? $(".photo-open", galleryGrid) : galleryPick;
      if (fallback) fallback.focus({ preventScroll: true });
    }, 0);
  }
  function updateLightbox() {
    if (gallery.dialogIndex < 0) return;
    if (gallery.dialogIndex >= gallery.photos.length) gallery.dialogIndex = gallery.photos.length - 1;
    if (gallery.dialogIndex < 0) { closeLightbox(); return; }
    var photo = gallery.photos[gallery.dialogIndex];
    photoDialogImg.src = photo.url;
    photoDialogImg.alt = photo.name;
    photoDialogCount.textContent = pad2(gallery.dialogIndex + 1) + " / " + pad2(gallery.photos.length);
    photoDialogTitle.textContent = photo.name;
    photoDialogSub.textContent = (photo.width && photo.height ? photo.width + " × " + photo.height + " px · " : "") + (photo.mine ? "我传的" : (photo.nick || "别人传的"));
    if (photoDialogOrig) {
      if (photo.url) { photoDialogOrig.href = photo.url; photoDialogOrig.hidden = false; }
      else { photoDialogOrig.hidden = true; }
    }
    if (photoDialogRemove) photoDialogRemove.hidden = !photo.mine;
    var single = gallery.photos.length < 2;
    photoDialog.classList.toggle("is-single", single);
    photoPrev.disabled = single;
    photoNext.disabled = single;
  }
  function openLightbox(id, trigger) {
    var index = findPhotoIndex(id);
    if (index < 0) return;
    gallery.dialogIndex = index;
    gallery.dialogTrigger = trigger || document.activeElement;
    updateLightbox();
    if (typeof photoDialog.showModal === "function") {
      if (!photoDialog.open) photoDialog.showModal();
    } else {
      photoDialog.setAttribute("open", "");
    }
    syncModalLock();
    photoDialogClose.focus({ preventScroll: true });
  }
  function closeLightbox() {
    if (photoDialog.open && typeof photoDialog.close === "function") photoDialog.close();
    else finishLightboxClose();
  }
  function finishLightboxClose() {
    syncModalLock();
    try { photoDialogImg.removeAttribute("src"); } catch (error) { /* ignore */ }
    photoDialogImg.alt = "";
    gallery.dialogIndex = -1;
    var trigger = gallery.dialogTrigger;
    gallery.dialogTrigger = null;
    if (trigger && document.contains(trigger) && trigger.offsetParent !== null) {
      trigger.focus({ preventScroll: true });
      return;
    }
    var fallback = $(".photo-open", galleryGrid) || galleryAdd || galleryPick;
    if (fallback && fallback.offsetParent !== null) fallback.focus({ preventScroll: true });
  }
  function stepLightbox(delta) {
    if (gallery.photos.length < 2) return;
    gallery.dialogIndex = (gallery.dialogIndex + delta + gallery.photos.length) % gallery.photos.length;
    updateLightbox();
    if (window.QishSfx && window.QishSfx.paper) window.QishSfx.paper();
  }
  function hasDraggedFiles(dataTransfer) {
    if (!dataTransfer) return false;
    var types = dataTransfer.types;
    if (types) {
      for (var i = 0; i < types.length; i += 1) if (types[i] === "Files") return true;
    }
    return !!(dataTransfer.files && dataTransfer.files.length);
  }
  async function initGallery() {
    renderGallery();
    await reloadCloudPhotos();
    gallery.ready = true;
    renderGallery();
    return gallery;
  }
  galleryDrop.addEventListener("click", function () { if (!gallery.importing) photoInput.click(); });
  [galleryAdd, galleryAddTile].forEach(function (button) {
    if (button) button.addEventListener("click", function () { if (!gallery.importing) photoInput.click(); });
  });
  photoInput.addEventListener("change", function () {
    var files = Array.prototype.slice.call(photoInput.files || []);
    photoInput.value = "";
    if (files.length) addPhotoFiles(files);
  });
  galleryGrid.addEventListener("click", function (event) {
    var openButton = event.target.closest("[data-photo-open]");
    if (openButton) { openLightbox(openButton.getAttribute("data-photo-open"), openButton); return; }
    var removeButton = event.target.closest("[data-remove-photo]");
    if (!removeButton) return;
    var id = removeButton.getAttribute("data-remove-photo");
    var card = removeButton.closest(".photo-card");
    var buttons = $$(".photo-open", galleryGrid);
    var cardIndex = buttons.indexOf($(".photo-open", card));
    deletePhoto(id).then(function () {
      var remaining = $$(".photo-open", galleryGrid);
      var fallback = remaining.length ? remaining[Math.min(cardIndex, remaining.length - 1)] : galleryAdd;
      if (fallback && fallback.offsetParent !== null) fallback.focus({ preventScroll: true });
      else if (galleryPick) galleryPick.focus({ preventScroll: true });
    });
  });
  galleryClear.addEventListener("click", clearAllPhotos);

  /* ---------------- 相册：每行张数，可切 2–5，切换带重排过渡 ---------------- */
  var GAL_COLS_KEY = "qish-gallery-cols-v1";
  var galleryColsBar = $("#gallery-cols");
  var galleryCols = 3;

  function defaultGalleryCols() {
    var w = window.innerWidth;
    if (w < 520) return 2;
    if (w < 900) return 3;
    return 4;
  }

  function paintGalleryCols() {
    if (!galleryColsBar) return;
    $$("[data-gallery-cols]", galleryColsBar).forEach(function (button) {
      var on = Number(button.getAttribute("data-gallery-cols")) === galleryCols;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", String(on));
    });
  }

  function applyGalleryCols(cols, animate) {
    galleryCols = Math.max(2, Math.min(5, Number(cols) || defaultGalleryCols()));
    if (galleryGrid) galleryGrid.style.setProperty("--gal-cols", String(galleryCols));
    if (animate && galleryGrid) {
      galleryGrid.classList.remove("is-reshuffling");
      void galleryGrid.offsetWidth;
      galleryGrid.classList.add("is-reshuffling");
      window.setTimeout(function () { galleryGrid.classList.remove("is-reshuffling"); }, 520);
    }
    paintGalleryCols();
    try { window.localStorage.setItem(GAL_COLS_KEY, String(galleryCols)); } catch (error) { /* 隐私模式 */ }
  }

  function loadGalleryCols() {
    var saved = 0;
    try { saved = Number(window.localStorage.getItem(GAL_COLS_KEY)) || 0; } catch (error) { saved = 0; }
    applyGalleryCols(saved || defaultGalleryCols(), false);
  }

  if (galleryColsBar) {
    galleryColsBar.addEventListener("click", function (event) {
      var button = event.target.closest("[data-gallery-cols]");
      if (!button) return;
      var next = Number(button.getAttribute("data-gallery-cols"));
      if (next === galleryCols) return;
      applyGalleryCols(next, true);
      if (window.QishSfx && window.QishSfx.paper) window.QishSfx.paper();
    });
  }
  loadGalleryCols();
  // 网格里上下滑是看照片，不该被翻页抢走
  if (galleryGrid) galleryGrid.classList.add("no-swipe");

  /* ---------------- 卡面倾斜：鼠标滑过跟着歪 + 一道反光；手机走陀螺仪 ---------------- */
  function initCardTilt() {
    if (!window.matchMedia) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var TILT_X = 12;
    var TILT_Y = 16;
    var selector = ".gacha-card, .gacha-ten-card, .photo-card";
    var active = null;
    var frame = 0;
    var point = null;
    var touching = false;

    function rest(el) {
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
      el.style.setProperty("--mx", "50%");
      el.style.setProperty("--my", "50%");
      el.style.setProperty("--glare", "0");
      el.classList.remove("is-tilting");
    }
    function paint() {
      frame = 0;
      if (!active || !point) return;
      var box = active.getBoundingClientRect();
      if (box.width < 40 || box.height < 40) return;
      var nx = Math.max(-0.5, Math.min(0.5, (point.x - box.left) / box.width - 0.5)) * 2;
      var ny = Math.max(-0.5, Math.min(0.5, (point.y - box.top) / box.height - 0.5)) * 2;
      active.style.setProperty("--tilt-y", (nx * TILT_Y).toFixed(2) + "deg");
      active.style.setProperty("--tilt-x", (-ny * TILT_X).toFixed(2) + "deg");
      active.style.setProperty("--mx", ((nx * 0.5 + 0.5) * 100).toFixed(1) + "%");
      active.style.setProperty("--my", ((ny * 0.5 + 0.5) * 100).toFixed(1) + "%");
      active.style.setProperty("--glare", (0.34 + Math.abs(nx) * 0.26 + Math.abs(ny) * 0.2).toFixed(2));
    }
    function drop() {
      if (active) rest(active);
      active = null;
      point = null;
    }

    document.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse" && !touching) return;
      var hit = event.target && event.target.closest ? event.target.closest(selector) : null;
      if (hit !== active) {
        if (active) rest(active);
        active = hit;
        if (!active) { point = null; return; }
        active.classList.add("is-tilting");
      }
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = window.requestAnimationFrame(paint);
    }, { passive: true });

    // 手机没有陀螺仪（或浏览器不给权限）时的兜底：按住卡片拖动，一样能歪、一样有反光
    document.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse") return;
      var hit = event.target && event.target.closest ? event.target.closest(selector) : null;
      if (!hit) return;
      if (active && active !== hit) rest(active);
      active = hit;
      touching = true;
      active.classList.add("is-tilting");
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = window.requestAnimationFrame(paint);
    }, { passive: true });

    function releaseTouch() {
      if (!touching) return;
      touching = false;
      drop();
    }
    document.addEventListener("pointerup", releaseTouch, { passive: true });
    document.addEventListener("pointercancel", releaseTouch, { passive: true });

    document.addEventListener("pointerleave", drop);
    window.addEventListener("blur", drop);
  }

  initCardTilt();

  /* ---------------- 陀螺仪：手机晃一下，照片和卡跟着倾 ---------------- */
  function initGyro() {
    if (!window.matchMedia) return;
    // 陀螺仪不挑设备：手机、平板、带传感器的笔电都能收到事件；收不到就什么都不发生
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var root = document.documentElement;
    var tx = 0, ty = 0, sx = 0, sy = 0;
    var frame = 0;
    var seen = false;

    function paint() {
      frame = 0;
      sx += (tx - sx) * 0.16;
      sy += (ty - sy) * 0.16;
      root.style.setProperty("--gyro-x", sx.toFixed(2) + "deg");
      root.style.setProperty("--gyro-y", sy.toFixed(2) + "deg");
      // 无单位的版本，给渐变位置这类要算百分比的属性用
      root.style.setProperty("--gyro-xn", sx.toFixed(3));
      root.style.setProperty("--gyro-yn", sy.toFixed(3));
      if (Math.abs(tx - sx) > 0.04 || Math.abs(ty - sy) > 0.04) frame = window.requestAnimationFrame(paint);
    }
    /* 用户怎么拿手机就是零位：前 6 个事件取平均当基准，
       换成横屏时 beta/gamma 会互换，先按屏幕方向换算成「前后仰 / 左右歪」 */
    var cal = { pitch: null, roll: null, n: 0 };
    function screenAngle() {
      var angle = 0;
      if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === "number") {
        angle = window.screen.orientation.angle;
      } else if (typeof window.orientation === "number") {
        angle = window.orientation;
      }
      angle = ((Math.round(angle) % 360) + 360) % 360;
      return angle === 90 || angle === 180 || angle === 270 ? angle : 0;
    }
    function onOrient(event) {
      if (event.beta == null && event.gamma == null) return;
      var beta = Number(event.beta);
      var gamma = Number(event.gamma);
      if (!isFinite(beta) && !isFinite(gamma)) return;
      beta = isFinite(beta) ? beta : 0;
      gamma = isFinite(gamma) ? gamma : 0;
      // 有些机器只会一直报 0/0，当作没有传感器，别加 gyro-live
      if (beta === 0 && gamma === 0) return;
      if (!seen) { seen = true; root.classList.add("gyro-live"); }
      var angle = screenAngle();
      var pitch = beta;
      var roll = gamma;
      if (angle === 90) { pitch = gamma; roll = -beta; }
      else if (angle === 180) { pitch = -beta; roll = -gamma; }
      else if (angle === 270) { pitch = -gamma; roll = beta; }
      if (cal.n < 6 || cal.pitch === null) {
        cal.pitch = cal.pitch === null ? pitch : cal.pitch * 0.7 + pitch * 0.3;
        cal.roll = cal.roll === null ? roll : cal.roll * 0.7 + roll * 0.3;
        cal.n += 1;
      }
      var dp = pitch - (cal.pitch || 0);
      var dr = roll - (cal.roll || 0);
      ty = Math.max(-17, Math.min(17, (dr / 22) * 17));
      tx = Math.max(-13, Math.min(13, (-dp / 20) * 13));
      if (!frame) frame = window.requestAnimationFrame(paint);
    }
    function attach() {
      root.dataset.gyro = "on";
      window.addEventListener("deviceorientation", onOrient, { passive: true });
      window.setTimeout(function () {
        if (!seen) root.classList.remove("gyro-live");
      }, 2600);
    }
    // 先无条件挂上：Android / 平板 / 带传感器的电脑直接就有数据
    attach();
    // iOS 13+ 还要用户点一下才给权限，授权后事件自然接上
    if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === "function") {
      var ask = function () {
        cal.pitch = null;
        cal.roll = null;
        cal.n = 0;
        var result;
        try { result = window.DeviceOrientationEvent.requestPermission(); } catch (error) { return; }
        if (result && typeof result.then === "function") result.catch(function () {});
      };
      document.addEventListener("pointerdown", ask, { capture: true, once: true });
    }
  }
  initGyro();
  photoDialogClose.addEventListener("click", closeLightbox);
  photoPrev.addEventListener("click", function () { stepLightbox(-1); });
  photoNext.addEventListener("click", function () { stepLightbox(1); });
  photoDialog.addEventListener("click", function (event) { if (event.target === photoDialog) closeLightbox(); });
  photoDialog.addEventListener("close", finishLightboxClose);
  photoDialog.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
  });
  photoDialogRemove.addEventListener("click", async function () {
    if (gallery.dialogIndex < 0) return;
    var photo = gallery.photos[gallery.dialogIndex];
    var oldIndex = gallery.dialogIndex;
    await deletePhoto(photo.id);
    if (!gallery.photos.length) closeLightbox();
    else { gallery.dialogIndex = Math.min(oldIndex, gallery.photos.length - 1); updateLightbox(); }
  });

  ["dragenter", "dragover"].forEach(function (type) {
    gallerySection.addEventListener(type, function (event) {
      if (!hasDraggedFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!gallery.importing) galleryShell.classList.add("is-dragging");
    });
  });
  gallerySection.addEventListener("dragleave", function (event) {
    if (!event.relatedTarget || !gallerySection.contains(event.relatedTarget)) galleryShell.classList.remove("is-dragging");
  });
  gallerySection.addEventListener("drop", function (event) {
    if (!hasDraggedFiles(event.dataTransfer)) return;
    event.preventDefault();
    galleryShell.classList.remove("is-dragging");
    if (gallery.importing) return;
    var files = Array.prototype.slice.call(event.dataTransfer.files || []);
    if (files.length) addPhotoFiles(files);
  });
  window.addEventListener("dragover", function (event) {
    if (hasDraggedFiles(event.dataTransfer) && !gallerySection.contains(event.target)) {
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
    }
  });
  window.addEventListener("drop", function (event) {
    if (hasDraggedFiles(event.dataTransfer) && !gallerySection.contains(event.target)) event.preventDefault();
  });

  /* ======================================================================
     BLACK-AND-WHITE MANGA WALL — original decorative panels, flowing rows
     ====================================================================== */

  function buildMangaWall() {
    var wall = $("#manga-wall");
    var rowsRoot = $("#wall-rows");
    if (!wall || !rowsRoot) return;
    var config = window.QISH_MANGA_WALL;
    if (!config || !Array.isArray(config.images) || !Array.isArray(config.rows)) {
      rowsRoot.replaceChildren();
      return;
    }
    var markup = "";
    config.rows.forEach(function (row, rowIndex) {
      if (!row || !Array.isArray(row.images) || !row.images.length) return;
      var duration = Math.max(30, Number(row.dur) || 100);
      var direction = row.direction === "reverse" ? "reverse" : "normal";
      var offset = Number(row.offset) || 0;
      var nudge = Number(row.nudge) || 0;
      markup += '<div class="wall-row" data-wall-row="' + (rowIndex + 1) + '" style="--wall-nudge:' + nudge + 'px"><div class="wall-track" style="--wall-dur:' + duration + 's;--wall-direction:' + direction + ';--wall-offset:' + offset + 'px">';
      for (var repeat = 0; repeat < 2; repeat += 1) {
        markup += '<div class="wall-group">';
        row.images.forEach(function (imageIndex) {
          var src = config.images[imageIndex];
          if (typeof src !== "string" || !/^\.\/assets\/manga-wall\/wall-\d{2}\.webp$/.test(src)) return;
          markup += '<div class="wall-panel" data-wall-index="' + (Number(imageIndex) + 1) + '"><img src="' + src + '" alt="" draggable="false" decoding="async"></div>';
        });
        markup += "</div>";
      }
      markup += "</div></div>";
    });
    rowsRoot.innerHTML = markup;
    wall.dataset.wallReady = "true";
    wall.dataset.wallVersion = config.version || "";
  }

  /* ======================================================================
     BANGUMI SHELF
     - Search animation subjects through the public Bangumi API and keep a
       local shelf in localStorage (no login, no password, no upload).
     - Optionally import the public anime collection of a Bangumi username.
     - All remote text is rendered with textContent; IDs and URLs are checked.
     ====================================================================== */

  var BGM_API = "https://api.bgm.tv";
  var BGM_SHELF_KEY = "qish-bangumi-shelf-v1";
  var BGM_SEARCH_LIMIT = 12;
  var BGM_MAX_SHELF = 300;
  var BGM_TONES = ["sky", "pink", "yellow", "mint", "lav"];
  var BGM_TYPE_LABELS = { 0: "本机收藏", 1: "想看", 2: "看过", 3: "在看", 4: "搁置", 5: "抛弃" };

  var bgmEmpty = $("#bgm-empty");
  var bgmGrid = $("#bgm-grid");
  var bgmGridWrap = $("#bgm-grid-wrap");
  var bgmCount = $("#bgm-count");
  var bgmActions = $("#bgm-actions");
  var bgmClear = $("#bgm-clear");
  var bgmShelfMoreWrap = $("#bgm-shelf-more-wrap");
  var bgmShelfMore = $("#bgm-shelf-more");
  var bgmShelfProgress = $("#bgm-shelf-progress");
  var bgmSearchForm = $("#bgm-search-form");
  var bgmSearchInput = $("#bgm-search-input");
  var bgmSearchButton = $("#bgm-search-btn");
  var bgmSearchNote = $("#bgm-search-note");
  var bgmResults = $("#bgm-results");
  var bgmPagination = $("#bgm-pagination");
  var bgmPageSummary = $("#bgm-page-summary");
  var bgmPageNumbers = $("#bgm-page-numbers");
  var bgmPageJump = $("#bgm-page-jump");
  var bgmPageInput = $("#bgm-page-input");
  var bgmFilterKind = $("#bgm-filter-kind");
  var bgmFilterYear = $("#bgm-filter-year");
  var bgmFilterRating = $("#bgm-filter-rating");
  var bgmFilterSort = $("#bgm-filter-sort");
  var bgmFilterTags = $("#bgm-filter-tags");
  var bgmFilterReset = $("#bgm-filter-reset");

  var bgmState = {
    shelf: [],
    shelfVisible: 15,
    searchResults: [],
    searchQuery: "",
    searchPage: 1,
    searchPageCount: 1,
    searchTotal: 0,
    searchSeq: 0,
    searching: false,
    lastParams: null,
    focusAfterPage: false
  };

  function bgmText(value, max) {
    return String(value == null ? "" : value).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max || 160);
  }
  function bgmTypeLabel(status) {
    return BGM_TYPE_LABELS[Number(status)] || "收藏";
  }
  function bgmTone(id) {
    var text = String(id || "");
    var sum = 0;
    for (var i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
    return BGM_TONES[sum % BGM_TONES.length];
  }
  function bgmPickImage(images) {
    if (!images || typeof images !== "object") return "";
    var order = [images.common, images.medium, images.large, images.small, images.grid];
    for (var i = 0; i < order.length; i += 1) {
      var url = String(order[i] || "");
      if (/^https:\/\/(lain\.bgm\.tv|bgm\.tv|bangumi\.tv)\/[^\s"'<>]+$/i.test(url) && url.length < 500) return url;
    }
    return "";
  }
  function bgmSanitize(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = String(raw.id == null ? "" : raw.id);
    if (!/^\d{1,10}$/.test(id)) return null;
    var original = bgmText(raw.original, 180);
    var title = bgmText(raw.title || raw.name || raw.name_cn || original, 150) || "未命名番剧";
    var image = typeof raw.image === "string" ? raw.image : "";
    if (!/^https:\/\/(lain\.bgm\.tv|bgm\.tv|bangumi\.tv)\/[^\s"'<>]+$/i.test(image) || image.length > 500) image = "";
    return {
      id: id,
      title: title,
      original: original,
      image: image,
      score: clamp(Number(raw.score) || 0, 0, 10),
      rank: Math.max(0, Number(raw.rank) || 0),
      date: bgmText(raw.date, 20),
      eps: Math.max(0, Number(raw.eps) || 0),
      status: clamp(Number(raw.status) || 0, 0, 5),
      rate: clamp(Number(raw.rate) || 0, 0, 10),
      addedAt: Number(raw.addedAt) || 0,
      from: raw.from === "bangumi" ? "bangumi" : "local"
    };
  }
  function bgmFromSubject(subject, extra) {
    if (!subject || typeof subject !== "object") return null;
    var id = String(subject.id == null ? "" : subject.id);
    if (!/^\d{1,10}$/.test(id)) return null;
    return bgmSanitize({
      id: id,
      title: subject.name_cn || subject.name || "未命名番剧",
      original: subject.name || "",
      image: bgmPickImage(subject.images),
      score: Number(subject.score) || 0,
      rank: Number(subject.rank) || 0,
      date: subject.date || "",
      eps: Number(subject.eps) || 0,
      status: extra && extra.status || 0,
      rate: extra && extra.rate || 0,
      addedAt: extra && extra.addedAt || Date.now(),
      from: extra && extra.from || "local"
    });
  }
  function bgmLoadShelf() {
    try {
      var parsed = JSON.parse(localStorage.getItem(BGM_SHELF_KEY) || "[]");
      if (!Array.isArray(parsed)) return [];
      var out = [];
      var seen = {};
      parsed.forEach(function (raw) {
        var item = bgmSanitize(raw);
        if (item && !seen[item.id]) { seen[item.id] = true; out.push(item); }
      });
      return out.slice(0, BGM_MAX_SHELF);
    } catch (error) { return []; }
  }
  function bgmPersist() {
    try {
      localStorage.setItem(BGM_SHELF_KEY, JSON.stringify(bgmState.shelf));
      return true;
    } catch (error) { return false; }
  }
  function bgmInShelf(id) {
    for (var i = 0; i < bgmState.shelf.length; i += 1) {
      if (bgmState.shelf[i].id === id) return true;
    }
    return false;
  }
  function bgmTypeBadge(item, mode) {
    var badge = document.createElement("span");
    badge.className = "anime-tag";
    if (mode === "shelf") {
      badge.textContent = bgmTypeLabel(item.status);
    } else {
      badge.textContent = item.eps > 0 ? item.eps + " 话" : "ANIME";
    }
    return badge;
  }
  function bgmBuildCard(item, mode) {
    var card = document.createElement("article");
    card.className = "anime-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("data-anime-id", item.id);

    var poster = document.createElement("div");
    poster.className = "anime-poster";
    poster.dataset.tone = bgmTone(item.id);
    var fallback = document.createElement("span");
    fallback.className = "anime-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = (item.title || "?").trim().charAt(0) || "?";
    poster.appendChild(fallback);
    if (item.image) {
      var image = document.createElement("img");
      image.src = item.image;
      image.alt = item.title + " 的 Bangumi 封面";
      image.loading = "lazy";
      image.decoding = "async";
      image.setAttribute("referrerpolicy", "no-referrer");
      image.addEventListener("error", function () { poster.classList.add("is-broken"); });
      poster.appendChild(image);
    } else {
      poster.classList.add("is-broken");
    }
    poster.appendChild(bgmTypeBadge(item, mode));
    if (mode === "shelf") {
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "anime-remove";
      remove.setAttribute("data-bgm-remove", item.id);
      remove.setAttribute("aria-label", "从番剧架移除：" + item.title);
      remove.title = "从番剧架移除";
      remove.textContent = "×";
      poster.appendChild(remove);
    }

    var info = document.createElement("div");
    info.className = "anime-info";
    var heading = document.createElement("h3");
    heading.className = "anime-title";
    var link = document.createElement("a");
    link.href = "https://bgm.tv/subject/" + item.id;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = item.title;
    link.title = "在 Bangumi 查看「" + item.title + "」";
    heading.appendChild(link);
    info.appendChild(heading);
    if (item.original && item.original !== item.title) {
      var originalName = document.createElement("p");
      originalName.className = "anime-original";
      originalName.lang = "ja";
      originalName.textContent = item.original;
      info.appendChild(originalName);
    }
    var meta = document.createElement("div");
    meta.className = "anime-meta";
    if (item.score > 0) {
      var score = document.createElement("span");
      score.className = "anime-score";
      score.textContent = "★ " + item.score.toFixed(1);
      meta.appendChild(score);
    }
    var year = "";
    if (item.date) {
      var match = item.date.match(/^(\d{4})/);
      if (match) year = match[1];
    }
    if (year) {
      var yearEl = document.createElement("span");
      yearEl.className = "anime-year";
      yearEl.textContent = year;
      meta.appendChild(yearEl);
    }
    if (item.rate > 0) {
      var mine = document.createElement("span");
      mine.className = "anime-myrate";
      mine.textContent = "我的 " + item.rate;
      meta.appendChild(mine);
    }
    if (!meta.children.length) {
      var idLabel = document.createElement("span");
      idLabel.className = "anime-year";
      idLabel.textContent = "BGM #" + item.id;
      meta.appendChild(idLabel);
    }
    info.appendChild(meta);

    if (mode === "result") {
      var add = document.createElement("button");
      add.type = "button";
      add.className = "anime-add";
      add.setAttribute("data-bgm-add", item.id);
      add.setAttribute("aria-pressed", "false");
      info.appendChild(add);
    }
    card.appendChild(poster);
    card.appendChild(info);
    return card;
  }
  function bgmRefreshAddButtons() {
    $$("[data-bgm-add]", bgmResults).forEach(function (button) {
      var on = bgmInShelf(button.getAttribute("data-bgm-add"));
      button.classList.toggle("is-added", on);
      button.setAttribute("aria-pressed", String(on));
      button.textContent = on ? "★ 已收藏" : "＋ 收藏";
    });
  }
  function bgmRenderShelf() {
    var total = bgmState.shelf.length;
    bgmCount.textContent = pad2(total);
    bgmEmpty.hidden = total > 0;
    bgmGridWrap.hidden = total === 0;
    bgmActions.hidden = total === 0;
    bgmGrid.replaceChildren();
    if (!total) {
      bgmShelfMoreWrap.hidden = true;
      return;
    }
    var limit = Math.min(bgmState.shelfVisible, total);
    for (var i = 0; i < limit; i += 1) bgmGrid.appendChild(bgmBuildCard(bgmState.shelf[i], "shelf"));
    bgmShelfMoreWrap.hidden = total <= limit;
    bgmShelfProgress.textContent = "已摆 " + limit + " / " + total + " 部";
  }
  function bgmPageList(current, totalPages) {
    if (totalPages <= 7) {
      var all = [];
      for (var n = 1; n <= totalPages; n += 1) all.push(n);
      return all;
    }
    var start = Math.max(2, current - 1);
    var end = Math.min(totalPages - 1, current + 1);
    if (current <= 2) end = Math.min(totalPages - 1, 4);
    if (current >= totalPages - 1) start = Math.max(2, totalPages - 3);
    var items = [1];
    if (start > 2) items.push(null);
    for (var page = start; page <= end; page += 1) items.push(page);
    if (end < totalPages - 1) items.push(null);
    items.push(totalPages);
    return items;
  }
  function bgmRenderPagination() {
    var total = bgmState.searchTotal;
    var pages = bgmState.searchPageCount;
    var page = bgmState.searchPage;
    if (!total || !bgmState.searchResults.length) {
      bgmPagination.hidden = true;
      return;
    }
    bgmPagination.hidden = false;
    bgmPageSummary.textContent = "第 " + page + " / 共 " + pages + " 页 · 每页 " + BGM_SEARCH_LIMIT + " 部";
    bgmPageNumbers.replaceChildren();
    bgmPageList(page, pages).forEach(function (number) {
      if (number === null) {
        var gap = document.createElement("span");
        gap.className = "bgm-page-gap";
        gap.setAttribute("aria-hidden", "true");
        gap.textContent = "…";
        bgmPageNumbers.appendChild(gap);
        return;
      }
      var button = document.createElement("button");
      button.type = "button";
      button.className = "bgm-page-number";
      button.setAttribute("data-bgm-page", String(number));
      button.setAttribute("aria-label", "第 " + number + " 页");
      button.textContent = String(number);
      if (number === page) {
        button.classList.add("is-current");
        button.setAttribute("aria-current", "page");
      }
      bgmPageNumbers.appendChild(button);
    });
    $$("[data-bgm-page-nav]", bgmPagination).forEach(function (button) {
      var mode = button.getAttribute("data-bgm-page-nav");
      button.disabled = (mode === "first" || mode === "prev") ? page <= 1 : page >= pages;
    });
    bgmPageJump.hidden = pages <= 1;
    bgmPageInput.max = String(pages);
    bgmPageInput.value = String(page);
  }
  function bgmRenderResults() {
    bgmResults.replaceChildren();
    bgmState.searchResults.forEach(function (item) {
      bgmResults.appendChild(bgmBuildCard(item, "result"));
    });
    bgmRefreshAddButtons();
    bgmRenderPagination();
  }
  function bgmErrorText(error) {
    if (error && Number(error.status) === 404) return "没找到这个用户";
    if (error && Number(error.status) === 429) return "太快了，等一下再试";
    if (error && (error.name === "AbortError" || /abort|timeout/i.test(String(error.message || "")))) return "Bangumi 有点慢，稍后再试";
    if (error && error.name === "TypeError") return "连不上 Bangumi";
    return "Bangumi 没回应，稍后再试";
  }
  async function bgmFetch(url, options, timeoutMs) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () { if (controller) controller.abort(); }, timeoutMs || 26000);
    try {
      var config = Object.assign({}, options || {});
      config.headers = Object.assign({ "Accept": "application/json" }, options && options.headers || {});
      if (controller) config.signal = controller.signal;
      var response = await fetch(url, config);
      if (!response.ok) {
        var httpError = new Error("HTTP " + response.status);
        httpError.status = response.status;
        throw httpError;
      }
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }
  function bgmSearchBusy(busy) {
    bgmState.searching = busy;
    bgmSearchButton.disabled = busy;
    var label = bgmSearchButton.querySelector("span");
    if (label) label.textContent = busy ? "搜索中…" : "搜索 Bangumi";
  }
  function bgmInitFilters() {
    var currentYear = new Date().getFullYear();
    if (currentYear > 2100 || currentYear < 2000) currentYear = 2026;
    for (var year = currentYear; year >= 2010; year -= 1) {
      var option = document.createElement("option");
      option.value = String(year);
      option.textContent = year + " 年";
      bgmFilterYear.appendChild(option);
    }
    var older = document.createElement("option");
    older.value = "older";
    older.textContent = "2009 年及以前";
    bgmFilterYear.appendChild(older);
  }
  function bgmResetFilterControls() {
    bgmFilterKind.value = "";
    bgmFilterYear.value = "";
    bgmFilterRating.value = "";
    bgmFilterSort.value = "match";
    bgmFilterTags.value = "";
  }
  function bgmCollectParams() {
    var keyword = bgmText(bgmSearchInput.value, 80);
    var kind = bgmFilterKind.value;
    var year = bgmFilterYear.value;
    var rating = bgmFilterRating.value;
    var sort = bgmFilterSort.value;
    var rawTags = bgmFilterTags.value.split(/[,，、;；\s]+/).map(function (tag) { return bgmText(tag, 30); }).filter(Boolean);
    var tags = [];
    rawTags.forEach(function (tag) { if (tags.indexOf(tag) < 0 && tags.length < 8) tags.push(tag); });
    var filter = { type: [2], nsfw: false };
    var tagFilter = [];
    if (kind) tagFilter.push(kind);
    tags.forEach(function (tag) { if (tagFilter.indexOf(tag) < 0) tagFilter.push(tag); });
    if (tagFilter.length) filter.tag = tagFilter;
    if (year === "older") filter.air_date = ["<2010-01-01"];
    else if (/^\d{4}$/.test(year)) filter.air_date = [">=" + year + "-01-01", "<" + (Number(year) + 1) + "-01-01"];
    if (rating) filter.rating = [">=" + rating];
    if (["match", "heat", "rank", "score"].indexOf(sort) < 0) sort = "match";
    return {
      keyword: keyword,
      sort: sort,
      filter: filter,
      hasCriteria: !!(keyword || kind || year || rating || tags.length)
    };
  }
  function bgmGoToPage(pageNumber) {
    if (bgmState.searching || !bgmState.lastParams) return;
    var pages = Math.max(1, bgmState.searchPageCount);
    var target = Math.max(1, Math.min(pages, Math.floor(Number(pageNumber) || 1)));
    if (target === bgmState.searchPage) return;
    bgmRunSearch(bgmState.lastParams, target, true);
    window.requestAnimationFrame(function () {
      var scroller = bgmResults.closest("#main-content > *") || document.scrollingElement;
      var top = bgmResults.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - (window.innerWidth <= 900 ? 88 : 100);
      scroller.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
  async function bgmRunSearch(params, pageNumber, focusAfterPage) {
    bgmState.focusAfterPage = !!focusAfterPage;
    if (!params || !params.hasCriteria) {
      bgmSearchNote.textContent = "输入关键词，或选一个筛选条件。";
      bgmSearchInput.focus();
      return;
    }
    var requestedPage = Math.max(1, Math.floor(Number(pageNumber) || 1));
    var offset = (requestedPage - 1) * BGM_SEARCH_LIMIT;
    bgmState.searchSeq += 1;
    var seq = bgmState.searchSeq;
    bgmSearchBusy(true);
    bgmPagination.hidden = true;
    bgmSearchNote.textContent = "正在搜索…";
    try {
      var data = await bgmFetch(BGM_API + "/v0/search/subjects?limit=" + BGM_SEARCH_LIMIT + "&offset=" + offset, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: params.keyword, sort: params.sort, filter: params.filter })
      });
      if (seq !== bgmState.searchSeq) return;
      var rows = Array.isArray(data && data.data) ? data.data : [];
      var items = [];
      rows.forEach(function (subject) {
        if (!subject || Number(subject.type) !== 2) return;
        var item = bgmFromSubject(subject, { status: 0, rate: 0, from: "local" });
        if (item) items.push(item);
      });
      var total = Number(data && data.total) || items.length;
      var pages = Math.max(1, Math.ceil(total / BGM_SEARCH_LIMIT));
      if (total > 0 && requestedPage > pages) {
        bgmRunSearch(params, pages, bgmState.focusAfterPage);
        return;
      }
      bgmState.searchResults = items;
      bgmState.searchQuery = params.keyword;
      bgmState.searchPage = requestedPage;
      bgmState.searchTotal = total;
      bgmState.searchPageCount = pages;
      bgmState.lastParams = params;
      if (!items.length) {
        bgmResults.replaceChildren();
        bgmPagination.hidden = true;
        bgmSearchNote.textContent = total > 0 ? "这页没有番，换一页或改条件。" : "没找到，换个关键词试试。";
      } else {
        bgmSearchNote.textContent = "找到 " + total.toLocaleString("zh-CN") + " 部动画 · 第 " + requestedPage + " / " + pages + " 页 · 共 " + pages + " 页";
        bgmRenderResults();
      }
      if (bgmState.focusAfterPage) {
        bgmState.focusAfterPage = false;
        var focusTarget = items.length ? bgmPageSummary : bgmSearchNote;
        focusTarget.setAttribute("tabindex", "-1");
        focusTarget.focus({ preventScroll: true });
      }
    } catch (error) {
      if (seq !== bgmState.searchSeq) return;
      bgmState.searchResults = [];
      bgmState.searchTotal = 0;
      bgmState.lastParams = null;
      bgmResults.replaceChildren();
      bgmPagination.hidden = true;
      bgmSearchNote.textContent = bgmErrorText(error) + "。";
      showToast("搜索失败：" + bgmErrorText(error), true);
      if (bgmState.focusAfterPage) {
        bgmState.focusAfterPage = false;
        bgmSearchNote.setAttribute("tabindex", "-1");
        bgmSearchNote.focus({ preventScroll: true });
      }
    } finally {
      if (seq === bgmState.searchSeq) bgmSearchBusy(false);
    }
  }
  function bgmShorten(value, max) {
    var text = String(value || "");
    return text.length > max ? text.slice(0, max - 1) + "…" : text;
  }
  function bgmRemoveShelf(id) {
    var index = -1;
    for (var i = 0; i < bgmState.shelf.length; i += 1) {
      if (bgmState.shelf[i].id === id) { index = i; break; }
    }
    if (index < 0) return;
    var item = bgmState.shelf[index];
    bgmState.shelf.splice(index, 1);
    bgmState.shelfVisible = Math.max(15, Math.min(bgmState.shelfVisible, bgmState.shelf.length || 15));
    bgmPersist();
    bgmRenderShelf();
    bgmRefreshAddButtons();
    showToast("已从番剧架移除「" + bgmShorten(item.title, 20) + "」", false);
  }
  function bgmToggleShelf(item) {
    if (!item) return;
    if (bgmInShelf(item.id)) {
      bgmRemoveShelf(item.id);
      return;
    }
    var record = bgmSanitize(Object.assign({}, item, { status: 0, addedAt: Date.now(), from: "local" }));
    if (!record) return;
    bgmState.shelf.unshift(record);
    if (bgmState.shelf.length > BGM_MAX_SHELF) bgmState.shelf = bgmState.shelf.slice(0, BGM_MAX_SHELF);
    bgmPersist();
    bgmRenderShelf();
    bgmRefreshAddButtons();
    showToast("已把「" + bgmShorten(record.title, 20) + "」放进番剧架", false);
  }
  function bgmResultById(id) {
    for (var i = 0; i < bgmState.searchResults.length; i += 1) {
      if (bgmState.searchResults[i].id === id) return bgmState.searchResults[i];
    }
    return null;
  }
  bgmInitFilters();
  bgmSearchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    bgmRunSearch(bgmCollectParams(), 1);
  });
  bgmFilterReset.addEventListener("click", function () {
    bgmResetFilterControls();
    bgmSearchNote.textContent = "筛选已重置。";
  });
  bgmPagination.addEventListener("click", function (event) {
    var numberButton = event.target.closest ? event.target.closest("[data-bgm-page]") : null;
    if (numberButton) {
      bgmGoToPage(parseInt(numberButton.getAttribute("data-bgm-page"), 10));
      return;
    }
    var navButton = event.target.closest ? event.target.closest("[data-bgm-page-nav]") : null;
    if (!navButton || navButton.disabled) return;
    var mode = navButton.getAttribute("data-bgm-page-nav");
    if (mode === "first") bgmGoToPage(1);
    else if (mode === "last") bgmGoToPage(bgmState.searchPageCount);
    else if (mode === "prev") bgmGoToPage(bgmState.searchPage - 1);
    else bgmGoToPage(bgmState.searchPage + 1);
  });
  bgmPageJump.addEventListener("submit", function (event) {
    event.preventDefault();
    if (bgmState.searching || !bgmState.lastParams) return;
    var wanted = parseInt(bgmPageInput.value, 10);
    var pages = Math.max(1, bgmState.searchPageCount);
    if (!Number.isFinite(wanted) || wanted < 1 || wanted > pages) {
      bgmSearchNote.textContent = "请输入 1 到 " + pages + " 之间的页码。";
      bgmPageInput.focus();
      return;
    }
    bgmGoToPage(wanted);
  });
  bgmResults.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-bgm-add]") : null;
    if (!button) return;
    bgmToggleShelf(bgmResultById(button.getAttribute("data-bgm-add")));
  });
  bgmGrid.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-bgm-remove]") : null;
    if (button) bgmRemoveShelf(button.getAttribute("data-bgm-remove"));
  });
  bgmShelfMore.addEventListener("click", function () {
    bgmState.shelfVisible += 15;
    bgmRenderShelf();
  });
  bgmClear.addEventListener("click", function () {
    if (!bgmState.shelf.length) return;
    if (!window.confirm("清空本机 " + bgmState.shelf.length + " 部番剧？不影响 Bangumi 账号。")) return;
    bgmState.shelf = [];
    bgmState.shelfVisible = 15;
    try { localStorage.removeItem(BGM_SHELF_KEY); } catch (error) { /* ignore */ }
    bgmRenderShelf();
    bgmRefreshAddButtons();
    showToast("番剧架空了", false);
  });
  document.addEventListener("click", function (event) {
    var quick = event.target.closest ? event.target.closest("[data-bgm-query]") : null;
    if (!quick) return;
    var query = quick.getAttribute("data-bgm-query");
    bgmResetFilterControls();
    bgmSearchInput.value = query;
    bgmRunSearch(bgmCollectParams(), 1);
    if (bgmSearchForm.scrollIntoView) bgmSearchForm.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  });

  bgmState.shelf = bgmLoadShelf();
  bgmRenderShelf();

  window.__QISH_BANGUMI__ = {
    get shelf() { return bgmState.shelf.map(function (item) { return { id: item.id, title: item.title, status: item.status, from: item.from }; }); },
    get searchResults() { return bgmState.searchResults.map(function (item) { return { id: item.id, title: item.title }; }); },
    get searchQuery() { return bgmState.searchQuery; },
    get searchTotal() { return bgmState.searchTotal; },
    get searchPage() { return bgmState.searchPage; },
    get searchPageCount() { return bgmState.searchPageCount; },
    get lastParams() { return bgmState.lastParams ? JSON.parse(JSON.stringify(bgmState.lastParams)) : null; },
    get searching() { return bgmState.searching; },
    reloadShelf: function () {
      bgmState.shelf = bgmLoadShelf();
      bgmRenderShelf();
      bgmRefreshAddButtons();
      return bgmState.shelf.length;
    }
  };

  /* ======================================================================
     LIVE2D MASCOT — 梓
     Only the authored validation range is used: gaze + small head motion,
     idle breathing, body sway, clean two-frame blink. No runtime auto-blink
     or auto-breath. Only the right-eye channels are written.
     ====================================================================== */

  var state = {
    ready: false,
    app: null,
    model: null,
    baseW: 928,
    baseH: 2804,
    fitScale: 1,
    current: { gx: 0, gy: 0, hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0 },
    pointer: { x: 0, y: 0, active: false, last: 0 },
    blinkAt: -1,
    nextBlink: performance.now() + 2600,
    nextWind: 0,
    windUntil: -1,
    windDir: 1,
    nextGesture: 0,
    elapsed: 0,
    lastTime: performance.now(),
    applied: { eye: 1, gx: 0, gy: 0, hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0, breath: 0.46 }
  };
  var BLINK_DURATION = 220;

  /* ---------------- 身体 / 头发 / 胸部的分层物理 ----------------
     模型没有 physics3.json，这些参数原本全是静止的，身体才显得板。
     这里用二阶弹簧手动驱动：重心慢波 → 腰 → 头发（软、滞后）→ 呆毛（硬、弹）。 */
  var phys = {
    bodyX: 0, bodyXv: 0,
    bodyZ: 0, bodyZv: 0,
    lean: 0, leanv: 0,
    hair: 0, hairv: 0,
    ahoge: 0, ahogev: 0,
    bust: 0, bustv: 0,
    front: 0, frontv: 0
  };
  var pmeta = {};
  var nodAt = -1;
  var NOD_DURATION = 560;

  function springStep(cur, vel, target, k, d, dt) {
    var accel = (target - cur) * k - vel * d;
    vel += accel * dt;
    cur += vel * dt;
    return [cur, vel];
  }
  function metaOf(core, id) {
    if (Object.prototype.hasOwnProperty.call(pmeta, id)) return pmeta[id];
    var index = core.getParameterIndex(id);
    if (index < 0) { pmeta[id] = null; return null; }
    pmeta[id] = { index: index, min: core.getParameterMinimumValue(index), max: core.getParameterMaximumValue(index) };
    return pmeta[id];
  }
  function setLimited(core, id, value) {
    var meta = metaOf(core, id);
    if (!meta) return;
    core.setParameterValueByIndex(meta.index, clamp(value, meta.min, meta.max));
  }

  function driveBody(core, t, idle, cur, dt) {
    var step = Math.min(dt, 0.033);
    var nowMs = performance.now();
    var windPhase = state.windUntil > nowMs ? (state.windUntil - nowMs) / 980 : 0;
    var wind = windPhase > 0 ? state.windDir * (0.3 + 0.62 * (1 - windPhase)) : 0;
    var breath = idle ? 0.5 + 0.5 * Math.sin(t * 1.36) : 0.5;
    var weight = idle ? Math.sin(t * 0.72) : 0;
    var weightB = idle ? Math.sin(t * 0.51 + 1.1) : 0;
    var r;

    var tbX = clamp(cur.bx * 0.95 + weightB * 2.2 + wind * 2.2, -9, 9);
    var tbY = clamp(cur.by * 0.72 + (breath - 0.5) * 4.8, -4.2, 4.2);
    var tbZ = clamp(cur.bz * 0.9 + weight * 7.4 + wind * 2.6, -10.5, 10.5);
    var tLean = clamp((breath - 0.5) * 5.4 + weight * 1.1, -4, 4);

    r = springStep(phys.bodyX, phys.bodyXv, tbX, 42, 9, step); phys.bodyX = r[0]; phys.bodyXv = r[1];
    r = springStep(phys.bodyZ, phys.bodyZv, tbZ, 34, 7.6, step); phys.bodyZ = r[0]; phys.bodyZv = r[1];
    r = springStep(phys.lean, phys.leanv, tLean, 28, 7.4, step); phys.lean = r[0]; phys.leanv = r[1];

    var hairT = clamp(-phys.bodyZ * 0.17 - weightB * 0.3 + wind * 0.55, -1.15, 1.15);
    r = springStep(phys.hair, phys.hairv, hairT, 22, 5.6, step); phys.hair = r[0]; phys.hairv = r[1];

    var ahogeT = clamp(-phys.bodyZ * 0.32 + Math.sin(t * 1.9) * 0.26 + wind * 0.7, -1.2, 1.2);
    r = springStep(phys.ahoge, phys.ahogev, ahogeT, 78, 8.2, step); phys.ahoge = r[0]; phys.ahogev = r[1];

    var frontT = clamp(-cur.hx * 0.18 - weight * 0.14 + wind * 0.4, -0.9, 0.9);
    r = springStep(phys.front, phys.frontv, frontT, 22, 5.4, step); phys.front = r[0]; phys.frontv = r[1];

    var bustT = clamp(-phys.bodyZ * 0.12 + (breath - 0.5) * 0.32, -0.8, 0.8);
    r = springStep(phys.bust, phys.bustv, bustT, 22, 7, step); phys.bust = r[0]; phys.bustv = r[1];

    setLimited(core, "ParamBodyAngleX", phys.bodyX);
    setLimited(core, "ParamBodyAngleY", tbY);
    setLimited(core, "ParamBodyAngleZ", phys.bodyZ);
    setLimited(core, "ParamBodyLean", phys.lean);
    setLimited(core, "ParamBreath", idle ? 0.1 + 0.88 * breath : 0.5);
    setLimited(core, "ParamBustX", phys.bust * 0.62);
    setLimited(core, "ParamBustY", phys.bust);

    var side = phys.hair * 0.16;
    setLimited(core, "ParamHairBack1C1", phys.hair * 0.45);
    setLimited(core, "ParamHairBack1C2", phys.hair * 0.8);
    setLimited(core, "ParamHairBack1C3", phys.hair);
    setLimited(core, "ParamHairBack1L1", phys.hair * 0.4 + side);
    setLimited(core, "ParamHairBack1L2", phys.hair * 0.72 + side * 1.3);
    setLimited(core, "ParamHairBack1L3", phys.hair * 0.92 + side * 1.6);
    setLimited(core, "ParamHairBack1R1", phys.hair * 0.4 - side);
    setLimited(core, "ParamHairBack1R2", phys.hair * 0.72 - side * 1.3);
    setLimited(core, "ParamHairBack1R3", phys.hair * 0.92 - side * 1.6);
    setLimited(core, "ParamHairBack1Y", Math.abs(phys.hair) * 0.35);
    setLimited(core, "ParamHairFront3C1", phys.front * 0.6);
    setLimited(core, "ParamHairFront3C2", phys.front);
    setLimited(core, "ParamHairFront3L1", phys.front * 0.5 + side * 0.6);
    setLimited(core, "ParamHairFront3L2", phys.front * 0.85 + side * 0.9);
    setLimited(core, "ParamHairFront3R1", phys.front * 0.5 - side * 0.6);
    setLimited(core, "ParamHairFront3R2", phys.front * 0.85 - side * 0.9);
    setLimited(core, "ParamHairFront3Y", Math.abs(phys.front) * 0.3);
    setLimited(core, "ParamHairAhoge21", phys.ahoge * 0.62);
    setLimited(core, "ParamHairAhoge22", phys.ahoge);
    setLimited(core, "ParamHairAhoge2Y", Math.abs(phys.ahoge) * 0.3);

    setLimited(core, "ParamMouthOpenY", idle ? 0.01 + 0.05 * breath : 0.012);

    return { bodyX: phys.bodyX, bodyY: tbY, bodyZ: phys.bodyZ, lean: phys.lean, hair: phys.hair, ahoge: phys.ahoge };
  }

  function triggerBlink(button) {
    var now = performance.now();
    state.blinkAt = now;
    state.nextBlink = now + 2800 + Math.random() * 2800;
    if (button) {
      button.classList.remove("is-blinking");
      void button.offsetWidth;
      button.classList.add("is-blinking");
      window.setTimeout(function () { button.classList.remove("is-blinking"); }, 400);
    }
  }
  function blinkPulse(now) {
    if (state.blinkAt < 0) return 1;
    var phase = (now - state.blinkAt) / BLINK_DURATION;
    if (phase >= 1) { state.blinkAt = -1; return 1; }
    if (phase < 0.36) return 1 - smooth(phase / 0.36);
    if (phase < 0.54) return 0;
    return smooth((phase - 0.54) / 0.46);
  }

  function applyParametersToCoreModel() {
    if (!state.ready) return;
    var now = performance.now();
    var dt = clamp((now - state.lastTime) / 1000, 0.001, 0.05);
    state.lastTime = now;
    state.elapsed += dt;
    var t = state.elapsed;
    /* v16.3：指针停手超过 4 秒，也交还给“自己看四周” */
    var pointerFresh = state.pointer.last && (now - state.pointer.last) < 4000;
    var tracking = state.pointer.active && pointerFresh && !reduceMotion;
    /* v16.3：没在跟手指/鼠标的时候，眼睛自己慢慢看四周；一有指针就立刻接管 */
    var driftX = reduceMotion ? 0 : Math.sin(t * 0.31) * 0.42 + Math.sin(t * 0.13 + 1.7) * 0.16;
    var driftY = reduceMotion ? 0 : Math.cos(t * 0.23 + 0.5) * 0.3;
    var px = tracking ? state.pointer.x : driftX;
    var py = tracking ? state.pointer.y : driftY;

    /* v17.15：隔一会儿来一阵风，头发、呆毛、衣摆（身体）一起甩一下 */
    if (!reduceMotion) {
      if (!state.nextWind) state.nextWind = now + 3400;
      if (now >= state.nextWind) {
        state.nextWind = now + 6400 + Math.random() * 4200;
        state.windUntil = now + 980;
        state.windDir = Math.random() < 0.5 ? -1 : 1;
        phys.hairv += state.windDir * 2.4;
        phys.ahogev += state.windDir * 3.8;
        phys.frontv += state.windDir * 1.7;
        phys.bodyZv += state.windDir * 0.75;
        phys.bustv += state.windDir * 0.5;
      }
      /* 偶尔自己动一下：点头，或者轻轻晃一下身子 */
      if (!state.nextGesture) state.nextGesture = now + 8200;
      if (now >= state.nextGesture) {
        state.nextGesture = now + 9200 + Math.random() * 6600;
        if (Math.random() < 0.55) {
          nodAt = now;
        } else {
          phys.bodyZv += (Math.random() < 0.5 ? -1 : 1) * 2.7;
          phys.hairv += 0.9;
        }
      }
    }

    if (state.blinkAt < 0 && now >= state.nextBlink) {
      state.blinkAt = now;
      state.nextBlink = now + 2800 + Math.random() * 2800;
    }
    var pulse = state.blinkAt >= 0 ? blinkPulse(now) : 1;
    var appliedEye = 0.28 + 0.72 * pulse;

    /* v10.2: more visible follow, with separate frame-time smoothing for
       eyes, head and body so the motion settles naturally instead of snapping. */
    var followEye = lerpFactor(dt, 18);
    var followHead = lerpFactor(dt, 7);
    var followBody = lerpFactor(dt, 5.4);
    var cur = state.current;
    cur.gx += (clamp(px * 0.92, -0.98, 0.98) - cur.gx) * followEye;
    cur.gy += (clamp(py * 0.68, -0.9, 0.9) - cur.gy) * followEye;
    cur.hx += (px * 10.6 - cur.hx) * followHead;
    cur.hy += (py * 7.0 - cur.hy) * followHead;
    cur.hz += ((px * 3.4 - px * py * 2.9) - cur.hz) * followHead;
    cur.bx += (px * 7.2 - cur.bx) * followBody;
    cur.by += (py * 2.4 - cur.by) * followBody;
    cur.bz += (-px * 3.1 - cur.bz) * followBody;

    var idle = reduceMotion ? 0 : 1;
    var sway = Math.sin(t * 0.67) * idle;
    var soft = Math.sin(t * 1.08 + 0.8) * idle;

    var core = state.model.internalModel.coreModel;
    var set = function (id, value) { core.setParameterValueById(id, value); };
    set("ParamEyeROpen", appliedEye);

    var appliedGx = clamp(cur.gx + Math.sin(t * 0.47) * 0.018 * idle, -0.92, 0.92);
    var appliedGy = clamp(cur.gy + Math.cos(t * 0.39 + 0.4) * 0.014 * idle, -0.82, 0.82);
    set("ParamEyeBallX", appliedGx);
    set("ParamEyeBallY", appliedGy);
    
    set("ParamEyeRForm", 0);
    set("ParamEyeRSmile", 0);

    var appliedHx = clamp(cur.hx + sway * 0.62, -13, 13);
    var nod = 0;
    if (nodAt >= 0) {
      var nodPhase = (now - nodAt) / NOD_DURATION;
      if (nodPhase >= 1) { nodAt = -1; }
      else { nod = Math.sin(nodPhase * Math.PI * 2) * (1 - nodPhase) * 5.5; }
    }
    var appliedHy = clamp(cur.hy + soft * 0.26 + nod, -8, 8);
    var appliedHz = clamp(cur.hz + sway * 0.86, -10.5, 10.5);
    set("ParamAngleX", appliedHx);
    set("ParamAngleY", appliedHy);
    set("ParamAngleZ", appliedHz);

    var bodyOut = driveBody(core, t, idle, cur, dt);

    state.applied = {
      eye: appliedEye, gx: appliedGx, gy: appliedGy,
      hx: appliedHx, hy: appliedHy, hz: appliedHz,
      bx: bodyOut.bodyX, by: bodyOut.bodyY, bz: bodyOut.bodyZ,
      lean: bodyOut.lean, hair: bodyOut.hair, ahoge: bodyOut.ahoge,
      breath: idle ? 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.46)) : 0.5
    };
  }

  function fitModel() {
    if (!state.ready) return;
    var w = Math.max(1, heroStage.clientWidth);
    var h = Math.max(1, heroStage.clientHeight);
    state.app.renderer.resize(w, h);
    // 宽幅（16:9 分镜框）：做半身特写，脚出框，人不会缩成一个点
    var wide = w / h >= 1.35;
    var s;
    var y;
    if (wide) {
      s = (h * 1.38) / state.baseH;
      var maxByW = (w - 28) / state.baseW;
      if (s > maxByW) s = maxByW;
      y = 13;
    } else {
      var topPad = w < 460 ? 24 : 12;
      var bottomPad = 8;
      var sidePad = 10;
      s = Math.min((h - topPad - bottomPad) / state.baseH, (w - sidePad * 2) / state.baseW);
      // 角色在框里再放大一点：只放大立绘，舞台尺寸不动
      s *= 1.09;
      // 放大了也别把头顶切掉：高度封顶，脚仍贴着框底
      var capH = (h - 4) / state.baseH;
      if (s > capH) s = capH;
      y = h - state.baseH * s + 4;
    }
    s = Math.max(s, 0.01);
    state.fitScale = s;
    state.model.scale.set(s);
    state.model.x = (w - state.baseW * s) / 2;
    state.model.y = y;
  }

  var pendingPointer = null;
  var pointerRaf = 0;
  function applyPendingPointer() {
    pointerRaf = 0;
    if (!pendingPointer) return;
    var target = pendingPointer;
    pendingPointer = null;
    var rect = heroStage.getBoundingClientRect();
    if (rect.right <= 0 || rect.left >= window.innerWidth || rect.bottom < window.innerHeight * 0.1 || rect.top > window.innerHeight * 0.9) {
      state.pointer.active = false;
      return;
    }
    var cx = rect.left + rect.width * 0.5;
    var cy = rect.top + rect.height * 0.5;
    var halfW = Math.max(window.innerWidth * 0.42, rect.width * 0.5, 240);
    var halfH = Math.max(window.innerHeight * 0.42, rect.height * 0.5, 300);
    state.pointer.x = clamp((target.x - cx) / halfW, -1, 1);
    state.pointer.y = -clamp((target.y - cy) / halfH, -1, 1);
    state.pointer.active = true;
    state.pointer.last = performance.now();
  }
  window.addEventListener("pointermove", function (event) {
    if (!state.ready) return;
    if (event.pointerType === "touch" && event.target.closest && event.target.closest("#music-stage, #chat-panel, .music-dock, input, textarea, button")) return;
    pendingPointer = { x: event.clientX, y: event.clientY };
    if (!pointerRaf) pointerRaf = window.requestAnimationFrame(applyPendingPointer);
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { state.pointer.active = false; });
  window.addEventListener("blur", function () { state.pointer.active = false; });
  document.addEventListener("qish:page", function (event) {
    if (event.detail && event.detail.id !== "home") state.pointer.active = false;
  });

  mascotBlinkButton.addEventListener("click", function () { triggerBlink(mascotBlinkButton); });
  heroStage.addEventListener("click", function (event) {
    if (event.target && event.target.closest && event.target.closest("button, a")) return;
    triggerBlink(null);
    /* v17.13：点一下会轻轻点头，头发与呆毛跟着甩一下 */
    nodAt = performance.now();
    phys.hairv += 26;
    phys.ahogev -= 34;
  });

  function showError(error) {
    var message = String(error && error.message || error || "未知错误");
    console.error("QISH mascot Live2D:", error);
    $("#model-loader").style.display = "none";
    errorBox.hidden = false;
    errorText.textContent = "梓加载失败：" + message + "。刷新页面，或用 start_site.bat。";
    document.documentElement.dataset.modelError = message;
  }

  function onReduceChange(event) {
    reduceMotion = event.matches;
    if (reduceMotion) showAllReveals();
  }
  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", onReduceChange);
  else if (reduceQuery.addListener) reduceQuery.addListener(onReduceChange);

  async function boot() {
    if (!window.PIXI || !PIXI.live2d || !PIXI.live2d.Live2DModel) throw new Error("Pixi Live2D runtime missing");
    if (!window.Live2DCubismCore) throw new Error("Cubism Core missing");

    var app = new PIXI.Application({
      view: liveCanvas,
      width: Math.max(1, heroStage.clientWidth),
      height: Math.max(1, heroStage.clientHeight),
      transparent: true,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      autoStart: false,
      resolution: 2
    });

    await PIXI.live2d.cubism4Ready;
    var model = await PIXI.live2d.Live2DModel.from("./model/SingleEye.model3.json", {
      autoInteract: false,
      autoUpdate: true,
      autoHitTest: false,
      autoFocus: false
    });
    app.stage.addChild(model);

    state.app = app;
    state.model = model;
    state.baseW = model.width;
    state.baseH = model.height;
    var internal = model.internalModel;
    internal.eyeBlink = undefined;
    internal.breath = undefined;
    if (internal.motionManager) {
      internal.motionManager.stopAllMotions();
      if (internal.motionManager.groups) internal.motionManager.groups.idle = undefined;
    }
    internal.on("beforeModelUpdate", applyParametersToCoreModel);

    state.ready = true;
    state.lastTime = performance.now();
    window.__QISH_LIVE2D__ = {
      get ready() { return state.ready; },
      get applied() { return state.applied; },
      param: function (id) {
        var core = state.model.internalModel.coreModel;
        var idx = core.getParameterIndex(id);
        return idx < 0 ? null : core.getParameterValueByIndex(idx);
      },
      range: function (id) {
        var meta = metaOf(state.model.internalModel.coreModel, id);
        return meta ? [meta.min, meta.max] : null;
      }
    };
    state.nextBlink = state.lastTime + 2600;
    fitModel();
    if (window.ResizeObserver) new ResizeObserver(fitModel).observe(heroStage);
    window.addEventListener("resize", fitModel);

    app.start();
    app.render();
    window.requestAnimationFrame(function () {
      heroStage.classList.add("is-ready");
      document.documentElement.dataset.modelReady = "true";
    });
  }

  /* ======================================================================
     05 · MANGA READER
     - Reads window.QISH_MANGA (assets/manga/manga-data.js), renders the page
       shelf and opens a full-screen reader with keyboard, click and swipe.
     - Pages are plain static WebP files shipped with the site; nothing is
       uploaded and nothing is fetched from a third party.
     ====================================================================== */

  var MANGA_SRC_RE = /^\.\/assets\/manga\/page-\d{2}\.webp$/;
  var MANGA_PROGRESS_KEY = "qish-manga-progress-v1";

  function initMangaReader() {
    var grid = $("#manga-grid");
    var dialog = $("#manga-dialog");
    if (!grid || !dialog) return;

    var config = window.QISH_MANGA || {};
    var pages = (Array.isArray(config.pages) ? config.pages : []).filter(function (page) {
      return page && typeof page.src === "string" && MANGA_SRC_RE.test(page.src);
    });
    var startButton = $("#manga-start");
    if (!pages.length) {
      if (startButton) startButton.hidden = true;
      return;
    }

    var countEl = $("#manga-count");
    var chapterEl = $("#manga-chapter");
    var img = $("#manga-page-img");
    var stage = $("#manga-dialog-stage");
    var countLabel = $("#manga-dialog-count");
    var totalLabel = $("#manga-dialog-total");
    var titleEl = $("#manga-dialog-title");
    var progress = $("#manga-progress");
    var progressFill = $("#manga-progress-fill");
    var loading = $("#manga-loading");
    var fitButton = $("#manga-fit");
    var prevButton = $("#manga-prev");
    var nextButton = $("#manga-next");
    var closeButton = $("#manga-dialog-close");

    if (countEl) countEl.textContent = pad2(pages.length);
    if (chapterEl && config.chapter) chapterEl.textContent = config.chapter;
    if (titleEl) titleEl.textContent = [config.title, config.chapter].filter(Boolean).join(" · ") || "漫画册";
    if (totalLabel) totalLabel.textContent = String(pages.length);
    if (progress) progress.setAttribute("aria-valuemax", String(pages.length));

    var shelf = "";
    pages.forEach(function (page, index) {
      shelf += '<div class="manga-cell" role="listitem">' +
        '<button class="manga-card" type="button" data-manga-page="' + index + '" aria-label="打开第 ' + (index + 1) + ' 页">' +
        '<span class="manga-card-frame"><img src="' + page.src + '" alt="" loading="lazy" decoding="async" draggable="false"></span>' +
        '<span class="manga-card-num">' + pad2(index + 1) + '</span>' +
        '</button></div>';
    });
    grid.innerHTML = shelf;

    var reader = { index: 0, trigger: null, loaded: {}, wide: false };
    var savedProgress = 0;
    try {
      var storedProgress = JSON.parse(localStorage.getItem(MANGA_PROGRESS_KEY) || "null");
      if (storedProgress && isFinite(Number(storedProgress.index))) {
        savedProgress = clamp(Math.round(Number(storedProgress.index)), 0, pages.length - 1);
      }
    } catch (error) { savedProgress = 0; }

    function saveProgress(index) {
      savedProgress = index;
      try {
        localStorage.setItem(MANGA_PROGRESS_KEY, JSON.stringify({ index: index, total: pages.length, at: Date.now() }));
      } catch (error) { /* private mode */ }
      if (!startButton) return;
      var label = startButton.querySelector("span");
      if (label && !dialog.open) {
        label.textContent = savedProgress > 0 ? "接着读 · 第 " + (savedProgress + 1) + " 页" : "从第一页开始读";
      }
    }

    if (startButton && savedProgress > 0) {
      var resumeLabel = startButton.querySelector("span");
      if (resumeLabel) resumeLabel.textContent = "接着读 · 第 " + (savedProgress + 1) + " 页";
      var resumeCard = grid.querySelector('[data-manga-page="' + savedProgress + '"]');
      if (resumeCard) resumeCard.classList.add("is-last-read");
    }

    function preload(index) {
      if (index < 0 || index >= pages.length || reader.loaded[index]) return;
      reader.loaded[index] = true;
      var image = new Image();
      image.decoding = "async";
      image.src = pages[index].src;
    }

    function paint(index) {
      var target = clamp(index, 0, pages.length - 1);
      reader.index = target;
      loading.hidden = false;
      img.classList.remove("is-ready");
      img.src = pages[target].src;
      img.alt = "漫画第 " + (target + 1) + " 页";
      countLabel.textContent = pad2(target + 1);
      progress.setAttribute("aria-valuenow", String(target + 1));
      progressFill.style.width = ((target + 1) / pages.length * 100).toFixed(2) + "%";
      prevButton.disabled = target === 0;
      nextButton.disabled = target === pages.length - 1;
      stage.scrollTop = 0;
      saveProgress(target);
      preload(target + 1);
      preload(target - 1);
      preload(target + 2);
    }

    function open(index, trigger) {
      reader.trigger = trigger || null;
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
      document.body.classList.add("modal-open");
      paint(index);
      window.requestAnimationFrame(function () {
        if (closeButton) closeButton.focus({ preventScroll: true });
      });
    }

    function close() {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }

    function step(delta) {
      paint(reader.index + delta);
      if (window.QishSfx && window.QishSfx.paper) window.QishSfx.paper();
    }

    img.addEventListener("load", function () {
      loading.hidden = true;
      img.classList.add("is-ready");
    });
    img.addEventListener("error", function () {
      loading.hidden = true;
      showToast("这页没加载出来，检查 assets/manga/。", true);
    });

    grid.addEventListener("click", function (event) {
      var card = event.target.closest("[data-manga-page]");
      if (!card) return;
      open(Number(card.getAttribute("data-manga-page")), card);
    });
    if (startButton) {
      startButton.addEventListener("click", function () { open(savedProgress, startButton); });
    }

    prevButton.addEventListener("click", function () { step(-1); });
    nextButton.addEventListener("click", function () { step(1); });
    if (closeButton) closeButton.addEventListener("click", close);

    dialog.addEventListener("close", function () {
      syncModalLock();
      var trigger = reader.trigger;
      reader.trigger = null;
      if (trigger && typeof trigger.focus === "function") trigger.focus({ preventScroll: true });
    });
    dialog.addEventListener("cancel", function () { syncModalLock(); });

    dialog.addEventListener("keydown", function (event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      var control = event.target.closest && event.target.closest("button, a, input, textarea, select, [contenteditable], [role='button'], [role='slider']");
      if (control) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        paint(0);
      } else if (event.key === "End") {
        event.preventDefault();
        paint(pages.length - 1);
      }
    });

    stage.addEventListener("click", function (event) {
      if (event.target.closest("button")) return;
      var rect = stage.getBoundingClientRect();
      var x = event.clientX - rect.left;
      if (x < rect.width * 0.32) step(-1);
      else if (x > rect.width * 0.68) step(1);
    });

    var touchStart = null;
    stage.addEventListener("touchstart", function (event) {
      var touch = event.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    stage.addEventListener("touchend", function (event) {
      if (!touchStart) return;
      var touch = event.changedTouches[0];
      var dx = touch.clientX - touchStart.x;
      var dy = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
    }, { passive: true });

    function seek(clientX) {
      var rect = progress.getBoundingClientRect();
      var ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 0.9999);
      paint(Math.floor(ratio * pages.length));
    }
    progress.addEventListener("click", function (event) { seek(event.clientX); });
    progress.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
    });

    if (fitButton) {
      fitButton.addEventListener("click", function () {
        reader.wide = !reader.wide;
        dialog.classList.toggle("is-wide", reader.wide);
        fitButton.setAttribute("aria-pressed", String(reader.wide));
        fitButton.textContent = reader.wide ? "整页显示" : "适应宽度";
        stage.scrollTop = 0;
      });
    }

    window.__QISH_MANGA_READER__ = {
      get count() { return pages.length; },
      get index() { return reader.index; },
      get isOpen() { return !!dialog.open; },
      get resume() { return savedProgress; },
      open: open,
      close: close,
      goTo: paint,
      setResume: function (index) {
        saveProgress(clamp(Math.round(Number(index) || 0), 0, pages.length - 1));
        return savedProgress;
      }
    };
  }

  /* ======================================================================
     04 · NEW AIRING SCHEDULE (Bangumi weekly calendar)
     ====================================================================== */

  var schedList = $("#sched-list");
  var schedTabs = $("#sched-tabs");
  var schedCountEl = $("#sched-count");
  var schedStateEl = $("#sched-state");
  var schedEmptyEl = $("#sched-empty");
  var SCHED_KEY = "qish-calendar-v1";
  var SCHED_TTL = 6 * 60 * 60 * 1000;
  var SCHED_DAYS = [
    { id: 1, cn: "星期一", short: "周一", en: "MON" },
    { id: 2, cn: "星期二", short: "周二", en: "TUE" },
    { id: 3, cn: "星期三", short: "周三", en: "WED" },
    { id: 4, cn: "星期四", short: "周四", en: "THU" },
    { id: 5, cn: "星期五", short: "周五", en: "FRI" },
    { id: 6, cn: "星期六", short: "周六", en: "SAT" },
    { id: 7, cn: "星期日", short: "周日", en: "SUN" }
  ];
  var sched = { days: null, activeDay: 1, loading: false, started: false, cachedAt: 0 };

  function schedToday() {
    var d = new Date().getDay();
    return d === 0 ? 7 : d;
  }

  function schedPad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function schedReadCache() {
    try {
      var raw = localStorage.getItem(SCHED_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.at || !parsed.days || !parsed.days.length) return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function schedWriteCache(days) {
    try {
      localStorage.setItem(SCHED_KEY, JSON.stringify({ at: Date.now(), days: days }));
    } catch (error) {}
  }

  function schedHttps(value) {
    return String(value || "").replace(/^http:\/\//i, "https://");
  }
  function schedNormalize(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    SCHED_DAYS.forEach(function (day) {
      var group = null;
      for (var i = 0; i < raw.length; i += 1) {
        var item = raw[i];
        if (!item || !item.weekday) continue;
        var wid = Number(item.weekday.id);
        if (wid === day.id) {
          group = item;
          break;
        }
      }
      var list = (group && Array.isArray(group.items) ? group.items : []).map(function (bgm) {
        var images = bgm.images || {};
        return {
          id: bgm.id,
          name: bgm.name_cn || bgm.name || "未知番",
          nameJp: bgm.name_cn ? bgm.name || "" : "",
          cover: schedHttps(images.common || images.medium || images.grid || images.small || ""),
          score: bgm.rating && bgm.rating.score ? Number(bgm.rating.score) : 0,
          count: bgm.rating && bgm.rating.total ? Number(bgm.rating.total) : 0,
          date: bgm.air_date || "",
          url: schedHttps(bgm.url) || ("https://bgm.tv/subject/" + bgm.id)
        };
      });
      out.push({ id: day.id, cn: day.cn, short: day.short, en: day.en, items: list });
    });
    return out;
  }

  function schedRenderTabs() {
    if (!schedTabs || !sched.days) return;
    var today = schedToday();
    schedTabs.innerHTML = "";
    sched.days.forEach(function (day) {
      var count = day.items.length;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sched-tab" + (day.id === today ? " is-today" : "");
      button.setAttribute("role", "tab");
      button.setAttribute("data-day", String(day.id));
      button.setAttribute("aria-selected", String(day.id === sched.activeDay));
      button.setAttribute("aria-controls", "sched-list");
      button.setAttribute("aria-label", day.cn + "，共 " + count + " 部");
      if (day.id === today) button.title = "今天就是" + day.cn;

      var label = document.createElement("b");
      label.textContent = day.short;
      var num = document.createElement("i");
      num.textContent = schedPad(count);
      button.appendChild(label);
      button.appendChild(num);
      schedTabs.appendChild(button);
    });
  }

  function schedRenderList() {
    if (!schedList || !sched.days) return;
    var day = null;
    for (var i = 0; i < sched.days.length; i += 1) {
      if (sched.days[i].id === sched.activeDay) {
        day = sched.days[i];
        break;
      }
    }
    if (!day) return;

    schedList.innerHTML = "";
    schedList.classList.remove("sched-skel");

    if (schedCountEl) schedCountEl.textContent = schedPad(day.items.length);
    if (schedEmptyEl) schedEmptyEl.hidden = day.items.length > 0;

    day.items.forEach(function (item, i) {
      var li = document.createElement("li");
      li.className = "sched-item";

      var a = document.createElement("a");
      a.className = "sched-hit";
      a.href = schedHttps(item.url) || ("https://bgm.tv/subject/" + item.id);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.title = item.name + " · 在 Bangumi 看详情";

      var idx = document.createElement("span");
      idx.className = "sched-idx";
      idx.textContent = schedPad(i + 1);

      var cover = document.createElement("img");
      cover.className = "sched-cover";
      cover.loading = "lazy";
      cover.decoding = "async";
      cover.referrerPolicy = "no-referrer";
      cover.draggable = false;
      cover.alt = item.name + " 封面";
      if (item.cover) cover.src = schedHttps(item.cover);
      else cover.style.visibility = "hidden";

      var body = document.createElement("span");
      body.className = "sched-body";
      var name = document.createElement("span");
      name.className = "sched-name";
      name.textContent = item.name;
      body.appendChild(name);

      var sub = document.createElement("span");
      sub.className = "sched-sub";
      if (item.nameJp && item.nameJp !== item.name) {
        var jp = document.createElement("span");
        jp.lang = "ja";
        jp.textContent = item.nameJp;
        sub.appendChild(jp);
      }
      var meta = document.createElement("span");
      var bits = [];
      if (item.date) bits.push("首播 " + item.date);
      meta.textContent = bits.length ? bits.join(" · ") : "待定";
      sub.appendChild(meta);
      body.appendChild(sub);

      a.appendChild(idx);
      a.appendChild(cover);
      a.appendChild(body);

      if (item.score > 0) {
        var score = document.createElement("span");
        score.className = "sched-score";
        score.innerHTML = "";
        score.appendChild(document.createTextNode(item.score.toFixed(1)));
        var em = document.createElement("em");
        em.textContent = "BGM";
        score.appendChild(em);
        a.appendChild(score);
        a.title = item.name + " · Bangumi " + item.score.toFixed(1) + " 分（" + item.count + " 人评）";
      }

      li.appendChild(a);
      schedList.appendChild(li);
    });
  }

  function schedRenderSkeleton() {
    if (!schedList) return;
    schedList.classList.add("sched-skel");
    schedList.innerHTML = "";
    for (var i = 0; i < 6; i += 1) {
      var li = document.createElement("li");
      li.className = "sched-item";
      li.innerHTML =
        '<div class="sched-hit"><span class="sched-idx">' +
        schedPad(i + 1) +
        '</span><span class="sched-cover"></span><span class="sched-body"><span class="sched-name"></span><span class="sched-sub"><span></span></span></span></div>';
      schedList.appendChild(li);
    }
  }

  function schedSetState(text) {
    if (schedStateEl) schedStateEl.textContent = text;
  }

  async function schedLoad(force) {
    if (!schedList || sched.loading) return;
    sched.loading = true;

    sched.activeDay = sched.activeDay || schedToday();
    if (!sched.days) schedRenderSkeleton();
    schedSetState("抓取中");

    var cached = schedReadCache();
    var fresh = cached && Date.now() - cached.at < SCHED_TTL;

    if (cached && !force) {
      sched.days = cached.days;
      sched.cachedAt = cached.at;
      sched.loading = false;
      schedRenderTabs();
      schedRenderList();
      var mins = Math.max(1, Math.round((Date.now() - cached.at) / 60000));
      schedSetState(fresh ? "缓存 " + mins + " 分钟前" : "正在刷新");
      if (fresh) return;
      sched.loading = true;
      if (schedList.classList.contains("sched-skel") === false) {
        // 保留旧内容，静默刷新
      }
    }

    try {
      var response = await fetch("https://api.bgm.tv/calendar", {
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      var raw = await response.json();
      var days = schedNormalize(raw);
      var counts = days.reduce(function (sum, day) {
        return sum + day.items.length;
      }, 0);
      if (!counts) throw new Error("EMPTY");
      sched.days = days;
      schedWriteCache(days);
      schedRenderTabs();
      schedRenderList();
      schedSetState("刚刚更新");
    } catch (error) {
      if (sched.days) {
        schedRenderTabs();
        schedRenderList();
        schedSetState("刷新失败，先看旧数据");
      } else {
        schedList.classList.remove("sched-skel");
        schedList.innerHTML = "";
        if (schedEmptyEl) schedEmptyEl.hidden = true;
        if (schedCountEl) schedCountEl.textContent = "00";
        schedSetState("没拿到数据");
        var li = document.createElement("li");
        li.className = "sched-item";
        var box = document.createElement("div");
        box.className = "sched-hit";
        box.style.gridTemplateColumns = "1fr";
        box.style.justifyItems = "start";
        var tip = document.createElement("span");
        tip.className = "sched-name";
        tip.textContent = "Bangumi 没回应，等会儿再试。";
        var retry = document.createElement("button");
        retry.type = "button";
        retry.className = "btn btn-outline";
        retry.style.marginTop = "10px";
        retry.textContent = "重新抓一次";
        retry.addEventListener("click", function () {
          schedLoad(true);
        });
        box.appendChild(tip);
        box.appendChild(retry);
        li.appendChild(box);
        schedList.appendChild(li);
      }
    } finally {
      sched.loading = false;
    }
  }

  function schedInit() {
    if (sched.started || !schedTabs || !schedList) return;
    sched.started = true;
    sched.activeDay = schedToday();

    schedTabs.addEventListener("click", function (event) {
      var button = event.target.closest && event.target.closest(".sched-tab");
      if (!button) return;
      var day = Number(button.getAttribute("data-day"));
      if (!day || day === sched.activeDay) return;
      sched.activeDay = day;
      var all = schedTabs.querySelectorAll(".sched-tab");
      for (var i = 0; i < all.length; i += 1) {
        all[i].setAttribute("aria-selected", String(Number(all[i].getAttribute("data-day")) === day));
      }
      schedRenderList();
      if (schedList.scrollIntoView && window.innerWidth <= 700) {
        schedList.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
      }
    });

    schedLoad(false);
  }

  /* v10.3: 番剧架 / 新番时间表 are two tabs in the same 03 page.
     Schedule data stays lazy: it only starts loading the first time its tab is shown. */
  var bangumiTabButtons = $$(".bangumi-tab[data-bgm-tab]");
  var bangumiTablist = $(".bangumi-tabs");
  var bangumiPaneShelf = $("#bangumi-pane-shelf");
  var bangumiPaneSchedule = $("#bangumi-pane-schedule");
  var bangumiSlide = $("#bangumi");
  var bangumiActiveTab = "shelf";

  function showBangumiTab(name, focusTab) {
    var next = name === "schedule" ? "schedule" : "shelf";
    bangumiActiveTab = next;
    bangumiTabButtons.forEach(function (button) {
      var on = button.getAttribute("data-bgm-tab") === next;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
      if (on && focusTab) button.focus({ preventScroll: true });
    });
    if (bangumiPaneShelf) bangumiPaneShelf.hidden = next !== "shelf";
    if (bangumiPaneSchedule) bangumiPaneSchedule.hidden = next !== "schedule";
    if (bangumiSlide) bangumiSlide.scrollTop = 0;
    if (next === "schedule") schedInit();
  }
  bangumiTabButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      showBangumiTab(button.getAttribute("data-bgm-tab"));
    });
  });
  if (bangumiTablist) {
    bangumiTablist.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
      var current = bangumiTabButtons.indexOf(document.activeElement);
      if (current < 0 || !bangumiTabButtons.length) return;
      event.preventDefault();
      var next = event.key === "Home" ? 0 : event.key === "End" ? bangumiTabButtons.length - 1
        : (current + (event.key === "ArrowRight" ? 1 : -1) + bangumiTabButtons.length) % bangumiTabButtons.length;
      showBangumiTab(bangumiTabButtons[next].getAttribute("data-bgm-tab"), true);
    });
  }
  showBangumiTab("shelf");
  window.__QISH_BANGUMI_TABS__ = {
    get active() { return bangumiActiveTab; },
    show: function (name) { showBangumiTab(name); }
  };

  /* ---------- expose small read-only QA / embedding hooks ---------- */
  window.__QISH_BLOG__ = {
    state: state,
    triggerBlink: triggerBlink,
    fitModel: fitModel,
    setTheme: applyTheme
  };

  buildMangaWall();
  initMangaReader();
  galleryReadyPromise = initGallery();
  document.addEventListener("qish:page", function (event) {
    var detail = event && event.detail ? event.detail : null;
    if (detail && detail.id === "gallery" && !gallery.importing) reloadCloudPhotos();
  });
  window.__QISH_GALLERY__ = {
    get ready() { return gallery.ready; },
    get cloud() { return !!cloudClient(); },
    get photos() {
      return gallery.photos.map(function (photo) {
        return {
          id: photo.id,
          name: photo.name,
          nick: photo.nick,
          path: photo.path,
          url: photo.url,
          mine: photo.mine,
          width: photo.width,
          height: photo.height
        };
      });
    },
    get dialogIndex() { return gallery.dialogIndex; },
    addFiles: addPhotoFiles,
    reload: reloadCloudPhotos
  };

  boot().catch(showError);
})();
