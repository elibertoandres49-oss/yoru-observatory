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
  var sectionElements = ["home", "about", "bangumi", "gallery"].map(function (id) {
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
    var openDialog = $("#photo-dialog");
    document.body.classList.toggle("modal-open", !!(openDialog && openDialog.open));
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
  var toastEl = $("#toast");

  var GALLERY_DB_NAME = "qish-after-school-gallery";
  var GALLERY_STORE = "photos";
  var MAX_PHOTOS = 60;
  var MAX_FILE_SIZE = 20 * 1024 * 1024;
  var PRIVACY_DEFAULT = "你的照片只保存在当前浏览器的本地存储中，不会上传到服务器，也不会被其他人看到。清除浏览器数据后将不再保留。";
  var PRIVACY_SESSION_ONLY = "当前浏览器无法使用本地存储：照片只在本次打开期间保留，刷新后会消失。";
  var ALLOWED_MIME = { "image/jpeg": true, "image/jpg": true, "image/png": true, "image/webp": true, "image/gif": true, "image/avif": true, "image/bmp": true };
  var ALLOWED_EXT = { jpg: true, jpeg: true, png: true, webp: true, gif: true, avif: true, bmp: true };

  var gallery = {
    ready: false,
    persistent: true,
    db: null,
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
  function updatePrivacyNote() {
    if (!galleryPrivacyText) return;
    galleryPrivacyText.textContent = gallery.persistent ? PRIVACY_DEFAULT : PRIVACY_SESSION_ONLY;
  }
  function openGalleryDb() {
    return new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) { reject(new Error("IndexedDB unavailable")); return; }
      var request;
      try { request = window.indexedDB.open(GALLERY_DB_NAME, 1); }
      catch (error) { reject(error); return; }
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(GALLERY_STORE)) db.createObjectStore(GALLERY_STORE, { keyPath: "id" });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("IndexedDB open failed")); };
      request.onblocked = function () { reject(new Error("IndexedDB blocked")); };
    });
  }
  function idbRequest(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("IndexedDB request failed")); };
    });
  }
  function loadGalleryRecords() {
    return idbRequest(gallery.db.transaction(GALLERY_STORE, "readonly").objectStore(GALLERY_STORE).getAll());
  }
  function saveGalleryRecords(photos) {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      var store = tx.objectStore(GALLERY_STORE);
      photos.forEach(function (photo) {
        store.put({ id: photo.id, name: photo.name, type: photo.type, blob: photo.blob, addedAt: photo.addedAt, width: photo.width, height: photo.height });
      });
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB save failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB save aborted")); };
    });
  }
  function deleteGalleryRecord(id) {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      tx.objectStore(GALLERY_STORE).delete(id);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB delete failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB delete aborted")); };
    });
  }
  function clearGalleryRecords() {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      tx.objectStore(GALLERY_STORE).clear();
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB clear failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB clear aborted")); };
    });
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
    openButton.title = "点击放大查看";

    var image = document.createElement("img");
    image.src = photo.url;
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    image.loading = "lazy";
    image.addEventListener("error", function () { image.alt = "这张照片无法在浏览器中显示"; });

    var zoom = document.createElement("span");
    zoom.className = "photo-zoom";
    zoom.setAttribute("aria-hidden", "true");
    zoom.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.2" stroke="currentColor" stroke-width="1.9"/><path d="m15.4 15.4 4.3 4.3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
    openButton.appendChild(image);
    openButton.appendChild(zoom);

    var caption = document.createElement("figcaption");
    caption.className = "photo-caption";
    var frameIndex = document.createElement("span");
    frameIndex.className = "photo-index";
    frameIndex.textContent = "NO." + pad2(index + 1);
    var name = document.createElement("span");
    name.className = "photo-name";
    name.textContent = photo.name;
    name.title = photo.name;
    var removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "photo-remove";
    removeButton.setAttribute("data-remove-photo", photo.id);
    removeButton.setAttribute("aria-label", "删除照片 " + (index + 1) + "：" + photo.name);
    removeButton.title = "删除这张照片";
    removeButton.textContent = "×";
    caption.appendChild(frameIndex);
    caption.appendChild(name);
    caption.appendChild(removeButton);
    card.appendChild(openButton);
    card.appendChild(caption);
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
    if (label) label.textContent = busy ? "正在导入…" : "添加照片";
  }
  function findPhotoIndex(id) {
    for (var i = 0; i < gallery.photos.length; i += 1) {
      if (gallery.photos[i].id === id) return i;
    }
    return -1;
  }
  async function addPhotoFiles(fileList) {
    if (galleryReadyPromise) await galleryReadyPromise;
    if (gallery.importing) return;
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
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
          id: makePhotoId(),
          name: file.name || "未命名照片",
          type: mimeForFile(file),
          blob: file,
          addedAt: Date.now() + accepted.length,
          width: dimensions.width,
          height: dimensions.height,
          url: URL.createObjectURL(file)
        });
      }
      if (accepted.length) {
        var saved = false;
        if (gallery.persistent && gallery.db) {
          try { await saveGalleryRecords(accepted); saved = true; }
          catch (error) { saved = false; }
        }
        if (!saved) gallery.persistent = false;
        gallery.photos = accepted.slice().reverse().concat(gallery.photos);
        renderGallery();
        var parts = ["已添加 " + accepted.length + " 张照片" + (saved ? "" : "。浏览器未能持久保存，仅本次打开可见")];
        if (rejected.limit) parts.push("已达到 " + MAX_PHOTOS + " 张上限，另有 " + rejected.limit + " 张未导入");
        if (rejected.types) parts.push(rejected.types + " 个文件不是支持的图片格式");
        if (rejected.sizes) parts.push(rejected.sizes + " 张超过 20 MB");
        if (rejected.decode) parts.push(rejected.decode + " 个文件无法解码");
        showToast(parts.join("；"), false);
      } else {
        var reasons = [];
        if (rejected.limit) reasons.push("相册已达到 " + MAX_PHOTOS + " 张上限，请先删除一些照片");
        if (rejected.types) reasons.push(rejected.types + " 个文件不是支持的图片格式");
        if (rejected.sizes) reasons.push(rejected.sizes + " 张超过 20 MB");
        if (rejected.decode) reasons.push(rejected.decode + " 个文件无法解码");
        showToast(reasons.length ? reasons.join("；") : "没有可导入的照片", true);
      }
    } finally {
      setGalleryBusy(false);
    }
  }
  async function deletePhoto(id) {
    var index = findPhotoIndex(id);
    if (index < 0) return false;
    var removed = gallery.photos[index];
    if (gallery.persistent && gallery.db) {
      try { await deleteGalleryRecord(id); }
      catch (error) { gallery.persistent = false; }
    }
    index = findPhotoIndex(id);
    if (index >= 0) {
      gallery.photos.splice(index, 1);
      try { URL.revokeObjectURL(removed.url); } catch (error) { /* ignore */ }
    }
    renderGallery();
    showToast("已移除「" + shortName(removed.name) + "」", false);
    return true;
  }
  async function clearAllPhotos() {
    if (gallery.importing || !gallery.photos.length) return;
    if (!window.confirm("确定清空相册里的 " + gallery.photos.length + " 张照片吗？此操作无法撤销。")) return;
    if (gallery.persistent && gallery.db) {
      try { await clearGalleryRecords(); }
      catch (error) { showToast("清空失败：浏览器本地存储暂时不可用，请稍后重试。", true); return; }
    }
    var removed = gallery.photos.slice();
    gallery.photos = [];
    removed.forEach(function (photo) { try { URL.revokeObjectURL(photo.url); } catch (error) { /* ignore */ } });
    if (photoDialog.open) photoDialog.close();
    renderGallery();
    showToast("相册已清空", false);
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
    photoDialogSub.textContent = (photo.width && photo.height ? photo.width + " × " + photo.height + " px · " : "") + "仅保存在此浏览器";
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
    try { gallery.db = await openGalleryDb(); }
    catch (error) { gallery.persistent = false; gallery.db = null; }
    if (gallery.db) {
      try {
        var stored = await loadGalleryRecords();
        stored.sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
        gallery.photos = stored.filter(function (record) { return record && record.blob && record.id; }).map(function (record) {
          return {
            id: record.id,
            name: record.name || "未命名照片",
            type: record.type || record.blob.type || "image/*",
            blob: record.blob,
            addedAt: record.addedAt || 0,
            width: record.width || 0,
            height: record.height || 0,
            url: URL.createObjectURL(record.blob)
          };
        });
      } catch (error) {
        gallery.persistent = false;
        gallery.db = null;
      }
    }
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

    var symbols = [
      `<symbol id="wall-art-eye" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <path d="M16 50 86 30M12 86l72-20M15 129l74-28M304 40l-72 25M306 86l-78 13M302 139l-76-16"/>
          <path d="M32 24v150M288 24v150" stroke-dasharray="2 9"/>
        </g>
        <path d="M50 104C98 45 222 40 276 100 222 149 105 159 50 104Z" fill="var(--t-bg)" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>
        <circle cx="166" cy="99" r="42" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="5"/>
        <circle cx="166" cy="99" r="18" fill="currentColor"/>
        <path d="M143 66c10-8 23-11 35-10" fill="none" stroke="var(--t-bg)" stroke-width="6" stroke-linecap="round"/>
        <path d="M55 92 42 77M276 92l14-17M86 57l-9-15M237 54l10-16" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <path d="M224 129c26-3 47 1 63 12-25 1-47-2-67-8 9-2 1-4 4-4Z" fill="currentColor" fill-opacity=".24"/>
      </symbol>`,
      `<symbol id="wall-art-rooftop" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <circle cx="252" cy="55" r="33" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="3"/>
        <path d="M14 154 58 131l32 10 42-56 42 37 38-17 41 31 30-14 25 24v38H14Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
        <path d="M40 170v-29M57 170v-22M268 170v-35M284 170v-25" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M84 66c7-8 12-8 19 0-7-8-12-8-19 0Zm28-11c7-8 12-8 19 0-7-8-12-8-19 0Zm-77 34c7-8 12-8 19 0-7-8-12-8-19 0Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="22" y="26" width="148" height="46" rx="15" fill="var(--t-bg)" stroke="currentColor" stroke-width="3"/>
        <text x="96" y="57" text-anchor="middle" font-family="'Noto Sans JP','Noto Sans SC',sans-serif" font-size="23" font-weight="900" fill="currentColor">放課後!</text>
        <path d="M83 73v11M106 73l-2 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <g fill="currentColor"><circle cx="291" cy="119" r="3"/><circle cx="28" cy="119" r="2.5"/><circle cx="178" cy="33" r="2.4"/></g>
      </symbol>`,
      `<symbol id="wall-art-impact" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
          <path d="M20 24 92 66M14 96h76M24 170l69-37M297 23l-69 43M305 94h-78M299 172l-73-40M158 14v40M77 20l24 37M244 20l-24 38M28 118l43 7M292 118l-48 8"/>
        </g>
        <path d="M160 34 181 80 230 65 203 106 246 138 193 137 183 183 152 142 110 176 121 127 76 119 119 95 103 51 141 77Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
        <text x="158" y="128" text-anchor="middle" font-family="'Noto Sans JP','Yu Gothic',sans-serif" font-size="43" font-weight="900" fill="var(--t-bg)" stroke="currentColor" stroke-width="2" paint-order="stroke" letter-spacing="-2">ドン!!</text>
        <g fill="currentColor"><circle cx="40" cy="148" r="4"/><circle cx="282" cy="48" r="4"/><circle cx="271" cy="161" r="3"/></g>
      </symbol>`,
      `<symbol id="wall-art-voices" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g fill="none" stroke="currentColor" stroke-width="2.4"><path d="M18 50h284M18 152h284" stroke-dasharray="3 8"/></g>
        <g stroke="currentColor" stroke-width="3" fill="var(--t-bg)" stroke-linejoin="round">
          <rect x="22" y="22" width="132" height="54" rx="20"/><path d="M44 74v18l22-18"/>
          <rect x="164" y="38" width="134" height="52" rx="19"/><path d="M257 88v16l-19-16"/>
          <rect x="51" y="112" width="162" height="58" rx="21"/><path d="M84 168v18l24-18"/>
        </g>
        <g font-family="'Noto Sans JP','Noto Sans SC',sans-serif" font-weight="900" fill="currentColor">
          <text x="88" y="59" text-anchor="middle" font-size="25">おかえり!</text>
          <text x="231" y="73" text-anchor="middle" font-size="25">ただいま</text>
          <text x="132" y="149" text-anchor="middle" font-size="28">QISHの窝?</text>
        </g>
        <path d="M264 118c1.8 12 7 18 19 21-12 3-17.2 9-19 21-1.8-12-7-18-19-21 12-3 17.2-9 19-21Z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="2.5"/>
        <g fill="currentColor"><circle cx="37" cy="111" r="4"/><circle cx="285" cy="180" r="4"/></g>
      </symbol>`,
      `<symbol id="wall-art-cat" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M64 78 58 22l51 35c19-7 39-7 58 0l49-35-5 56c20 18 31 41 31 66 0 38-52 52-105 52-62 0-108-19-108-55 0-24 13-46 35-63Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
        <path d="M86 150c17 10 43 15 72 15s58-6 77-16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="5 8"/>
        <g fill="var(--t-bg)" stroke="currentColor" stroke-width="4"><ellipse cx="117" cy="110" rx="21" ry="25"/><ellipse cx="201" cy="110" rx="21" ry="25"/></g>
        <g fill="currentColor"><ellipse cx="121" cy="112" rx="7" ry="16"/><ellipse cx="197" cy="112" rx="7" ry="16"/></g>
        <path d="m154 133 6-5 6 5-6 7Z" fill="currentColor"/>
        <path d="M160 140c-1 8-9 12-18 8M160 140c1 8 9 12 18 8M119 145l-38-7M117 154l-38 7M198 145l37-8M200 154l36 8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
        <rect x="21" y="24" width="83" height="31" rx="12" fill="var(--t-bg)" stroke="currentColor" stroke-width="2.5"/>
        <text x="63" y="46" text-anchor="middle" font-family="'Noto Sans JP','Noto Sans SC',sans-serif" font-size="17" font-weight="900" fill="currentColor">にゃー</text>
        <path d="M270 31c1.6 11 6 16 17 19-11 2.6-15.4 7.6-17 19-1.6-11.4-6-16.4-17-19 11-3 15.4-8 17-19Z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="2.5"/>
      </symbol>`,
      `<symbol id="wall-art-snack" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g stroke="currentColor" stroke-width="4" fill="var(--t-bg)" stroke-linejoin="round">
          <path d="M63 65h55l9 93c1 9-4 15-14 15H70c-10 0-15-6-14-15l7-93Z"/>
          <path d="M63 65c7-20 48-20 55 0" fill="none"/>
          <rect x="65" y="96" width="53" height="42" rx="4" fill="currentColor" fill-opacity=".16"/>
        </g>
        <text x="91" y="126" text-anchor="middle" font-family="'Noto Sans SC','Microsoft YaHei',sans-serif" font-size="20" font-weight="900" fill="currentColor">牛奶</text>
        <path d="M68 83h48M69 158h50" fill="none" stroke="currentColor" stroke-width="2"/>
        <g stroke="currentColor" stroke-width="4" stroke-linejoin="round">
          <path d="M154 153 215 61l59 92c6 10-1 19-13 19h-93c-12 0-19-9-14-19Z" fill="currentColor" fill-opacity=".16"/>
          <path d="M190 178v-24h49c0 14-4 23-15 24h-34Z" fill="currentColor" fill-opacity=".28"/>
        </g>
        <rect x="199" y="144" width="32" height="15" rx="3" fill="var(--t-bg)" stroke="currentColor" stroke-width="2"/>
        <g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M148 82c7-9 13-9 20 0-7-9-13-9-20 0Zm123-18c7-9 13-9 20 0-7-9-13-9-20 0ZM279 94v18M270 103h18"/></g>
        <g fill="currentColor"><circle cx="149" cy="51" r="4"/><circle cx="268" cy="147" r="4"/><circle cx="130" cy="116" r="3"/></g>
        <rect x="245" y="26" width="53" height="27" rx="9" fill="var(--t-bg)" stroke="currentColor" stroke-width="2.5"/>
        <text x="271" y="45" text-anchor="middle" font-family="monospace" font-size="9" font-weight="700" fill="currentColor" letter-spacing="1">SNACK!</text>
      </symbol>`,
      `<symbol id="wall-art-ribbon" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 31h280M20 170h280" stroke-dasharray="3 8"/></g>
        <path d="M160 98C127 51 53 31 40 80c-12 43 48 69 109 37-15 33-27 44-41 57 37-6 52-24 58-47 12 28 35 41 62 46-11-17-22-37-27-58 39 20 75 16 82-24 4-34-49-38-123 7Z" fill="currentColor" fill-opacity=".17" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
        <path d="M46 65c12-10 32 3 49 19M261 64c-16 20-45 30-73 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="160" cy="110" r="18" fill="var(--t-bg)" stroke="currentColor" stroke-width="4"/>
        <g fill="currentColor"><path d="M160 24c1.6 10 6.4 15 17 18-11 2.6-15.4 8-17 18-1.6-10.5-6-15.4-17-18 11-2.6 15.4-7.4 17-18Z"/><path d="M281 96c1.4 8 5 12 14 15-9 2-12.6 6-14 15-1.4-9-5-13-14-15 9-2.6 12.6-6.4 14-15Z"/><path d="M27 119c1.4 8 5 12 14 15-9 2-12.6 6-14 15-1.4-9-5-13-14-15 9-2.6 12.6-6.4 14-15Z"/><circle cx="222" cy="24" r="3"/><circle cx="65" cy="158" r="3"/></g>
        <text x="295" y="160" text-anchor="end" font-family="'Noto Sans JP',sans-serif" font-size="13" font-weight="900" fill="currentColor">キラキラ</text>
      </symbol>`,
      `<symbol id="wall-art-masthead" viewBox="0 0 320 200">
        <rect x="8" y="10" width="304" height="180" rx="3" fill="none" stroke="currentColor" stroke-width="3"/>
        <g fill="none" stroke="currentColor" stroke-width="2.6"><path d="M24 26h272M24 174h272"/></g>
        <text x="160" y="99" text-anchor="middle" font-family="'Noto Sans SC','Noto Sans JP',sans-serif" font-size="48" font-weight="900" fill="currentColor" letter-spacing="-1">QISHの窝</text>
        <text x="160" y="130" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="currentColor" letter-spacing="3">STAY COZY · VOL.02</text>
        <path d="M37 151c1.4 8 5 12 14 15-9 2-12.6 6-14 15-1.4-9-5-13-14-15 9-2.6 12.6-6.4 14-15Z" fill="currentColor" fill-opacity=".3"/>
        <path d="M274 32 278 42l11 1-8.4 7.2 2.3 10.8-9.9-5.8-9.9 5.8 2.3-10.8L257 43l11-1 6-10Z" fill="currentColor" fill-opacity=".3"/>
        <g fill="currentColor"><circle cx="37" cy="41" r="3"/><circle cx="281" cy="151" r="3"/></g>
      </symbol>`
    ];

    var artIds = ["eye", "rooftop", "impact", "voices", "cat", "snack", "ribbon", "masthead"];
    var rowDefs = [
      { arts: [0, 1, 2, 4, 6, 3, 5, 7], widths: [1.65, 1.28, 1.5, 1.32, 1.48, 1.68, 1.3, 1.82], dur: "106s", dir: "normal", offset: -40 },
      { arts: [3, 7, 0, 5, 1, 6, 2, 4], widths: [1.42, 1.72, 1.3, 1.56, 1.65, 1.38, 1.52, 1.3], dur: "84s", dir: "reverse", offset: -180 },
      { arts: [5, 2, 4, 1, 7, 0, 6, 3], widths: [1.56, 1.32, 1.7, 1.42, 1.38, 1.58, 1.3, 1.68], dur: "120s", dir: "normal", offset: -100 },
      { arts: [1, 6, 3, 0, 5, 2, 7, 4], widths: [1.38, 1.58, 1.32, 1.68, 1.36, 1.56, 1.68, 1.3], dur: "92s", dir: "reverse", offset: -240 },
      { arts: [6, 0, 5, 7, 2, 4, 3, 1], widths: [1.6, 1.42, 1.34, 1.66, 1.48, 1.56, 1.32, 1.74], dur: "126s", dir: "normal", offset: -60 },
      { arts: [4, 3, 7, 2, 6, 1, 0, 5], widths: [1.36, 1.55, 1.68, 1.38, 1.42, 1.6, 1.7, 1.32], dur: "98s", dir: "reverse", offset: -200 }
    ];

    var markup = '<svg class="wall-symbols" xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false">' + symbols.join("") + "</svg>";
    rowDefs.forEach(function (row, rowIndex) {
      markup += '<div class="wall-row"><div class="wall-track" style="--wall-dur:' + row.dur + ';--wall-direction:' + row.dir + ';--wall-offset:' + row.offset + 'px">';
      for (var repeat = 0; repeat < 2; repeat += 1) {
        markup += '<div class="wall-group">';
        row.arts.forEach(function (artIndex, column) {
          markup += '<div class="wall-panel" style="--wall-w:' + row.widths[column] + '"><svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" focusable="false"><use href="#wall-art-' + artIds[artIndex] + '"></use></svg></div>';
        });
        markup += "</div>";
      }
      markup += "</div></div>";
    });
    rowsRoot.innerHTML = markup;
    wall.dataset.wallReady = "true";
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
  var BGM_TYPE_LABELS = { 0: "窝内收藏", 1: "想看", 2: "看过", 3: "在看", 4: "搁置", 5: "抛弃" };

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
  var bgmMoreRow = $("#bgm-more-row");
  var bgmMore = $("#bgm-more");

  var bgmState = {
    shelf: [],
    shelfVisible: 15,
    searchResults: [],
    searchQuery: "",
    searchOffset: 0,
    searchTotal: 0,
    searchSeq: 0,
    searching: false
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
  function bgmRenderResults() {
    bgmResults.replaceChildren();
    bgmState.searchResults.forEach(function (item) {
      bgmResults.appendChild(bgmBuildCard(item, "result"));
    });
    bgmRefreshAddButtons();
    var end = bgmState.searchOffset + bgmState.searchResults.length;
    bgmMoreRow.hidden = !(bgmState.searchResults.length > 0 && end < bgmState.searchTotal && end < 60);
  }
  function bgmErrorText(error) {
    if (error && Number(error.status) === 404) return "没有找到这个 Bangumi 用户名";
    if (error && Number(error.status) === 429) return "请求有点快，请稍等一下再试";
    if (error && (error.name === "AbortError" || /abort|timeout/i.test(String(error.message || "")))) return "Bangumi 回应得有点慢，请稍后再试";
    if (error && error.name === "TypeError") return "网络好像没有连上 Bangumi";
    return "Bangumi 暂时没有回应，请稍后再试";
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
    if (label) label.textContent = busy ? "翻目录中…" : "搜索 Bangumi";
  }
  async function bgmRunSearch(keyword, offset) {
    var query = bgmText(keyword, 80);
    if (!query) {
      bgmSearchNote.textContent = "先输入一部番的名字，再搜索。";
      bgmSearchInput.focus();
      return;
    }
    bgmState.searchSeq += 1;
    var seq = bgmState.searchSeq;
    bgmSearchBusy(true);
    bgmMoreRow.hidden = true;
    bgmSearchNote.textContent = "正在翻 Bangumi 的番剧目录…";
    try {
      var data = await bgmFetch(BGM_API + "/v0/search/subjects?limit=" + BGM_SEARCH_LIMIT + "&offset=" + offset, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: query, sort: "match", filter: { type: [2], nsfw: false } })
      });
      if (seq !== bgmState.searchSeq) return;
      var rows = Array.isArray(data && data.data) ? data.data : [];
      var items = [];
      rows.forEach(function (subject) {
        if (!subject || Number(subject.type) !== 2) return;
        var item = bgmFromSubject(subject, { status: 0, rate: 0, from: "local" });
        if (item) items.push(item);
      });
      bgmState.searchResults = items;
      bgmState.searchQuery = query;
      bgmState.searchOffset = offset;
      bgmState.searchTotal = Number(data && data.total) || items.length;
      if (!items.length) {
        bgmResults.replaceChildren();
        bgmMoreRow.hidden = true;
        bgmSearchNote.textContent = "没有找到匹配的动画，换个名字试试？";
      } else {
        bgmSearchNote.textContent = "找到 " + bgmState.searchTotal + " 部动画 · 正在看第 " + (offset + 1) + "–" + (offset + items.length) + " 部";
        bgmRenderResults();
      }
    } catch (error) {
      if (seq !== bgmState.searchSeq) return;
      bgmState.searchResults = [];
      bgmResults.replaceChildren();
      bgmMoreRow.hidden = true;
      bgmSearchNote.textContent = bgmErrorText(error) + "。";
      showToast("Bangumi 搜索没有成功：" + bgmErrorText(error), true);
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
  bgmSearchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    bgmRunSearch(bgmSearchInput.value, 0);
  });
  bgmMore.addEventListener("click", function () {
    if (bgmState.searching) return;
    bgmRunSearch(bgmState.searchQuery, bgmState.searchOffset + BGM_SEARCH_LIMIT);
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
    if (!window.confirm("确定清空本机番剧架里的 " + bgmState.shelf.length + " 部番剧收藏吗？此操作不会影响你的 Bangumi 账号。")) return;
    bgmState.shelf = [];
    bgmState.shelfVisible = 15;
    try { localStorage.removeItem(BGM_SHELF_KEY); } catch (error) { /* ignore */ }
    bgmRenderShelf();
    bgmRefreshAddButtons();
    showToast("本机番剧架已清空", false);
  });
  document.addEventListener("click", function (event) {
    var quick = event.target.closest ? event.target.closest("[data-bgm-query]") : null;
    if (!quick) return;
    var query = quick.getAttribute("data-bgm-query");
    bgmSearchInput.value = query;
    bgmRunSearch(query, 0);
    if (bgmSearchForm.scrollIntoView) bgmSearchForm.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  });

  bgmState.shelf = bgmLoadShelf();
  bgmRenderShelf();

  window.__QISH_BANGUMI__ = {
    get shelf() { return bgmState.shelf.map(function (item) { return { id: item.id, title: item.title, status: item.status, from: item.from }; }); },
    get searchResults() { return bgmState.searchResults.map(function (item) { return { id: item.id, title: item.title }; }); },
    get searchQuery() { return bgmState.searchQuery; },
    get searchTotal() { return bgmState.searchTotal; },
    get searching() { return bgmState.searching; }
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
    current: { gx: 0, gy: 0, hx: 0, hy: 0, hz: 0 },
    pointer: { x: 0, y: 0, active: false },
    blinkAt: -1,
    nextBlink: performance.now() + 2600,
    elapsed: 0,
    lastTime: performance.now(),
    applied: { eye: 1, gx: 0, gy: 0, hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0, breath: 0.46 }
  };
  var BLINK_DURATION = 360;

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
    var tracking = state.pointer.active && !reduceMotion;
    var px = tracking ? state.pointer.x : 0;
    var py = tracking ? state.pointer.y : 0;

    if (state.blinkAt < 0 && now >= state.nextBlink) {
      state.blinkAt = now;
      state.nextBlink = now + 2800 + Math.random() * 2800;
    }
    var pulse = state.blinkAt >= 0 ? blinkPulse(now) : 1;
    var appliedEye = pulse >= 0.5 ? 1 : 0;

    var follow = lerpFactor(dt, 11);
    var cur = state.current;
    cur.gx += (px * 0.19 - cur.gx) * follow;
    cur.gy += (py * 0.15 - cur.gy) * follow;
    cur.hx += (px * 3.8 - cur.hx) * follow;
    cur.hy += (py * 2.2 - cur.hy) * follow;
    cur.hz += (-px * py * 0.7 - cur.hz) * follow;

    var idle = reduceMotion ? 0 : 1;
    var sway = Math.sin(t * 0.67) * idle;
    var soft = Math.sin(t * 1.08 + 0.8) * idle;
    var rawBody = Math.sin(t * 0.92) * 0.82 + Math.sin(t * 1.84 + 0.7) * 0.18;
    var bodyWave = idle ? clamp((rawBody + 0.095) / 0.869, -1, 1) : 0;

    var core = state.model.internalModel.coreModel;
    var set = function (id, value) { core.setParameterValueById(id, value); };
    set("ParamEyeROpen", appliedEye);

    var appliedGx = clamp(cur.gx + Math.sin(t * 0.47) * 0.018 * idle, -0.40, 0.40);
    var appliedGy = clamp(cur.gy + Math.cos(t * 0.39 + 0.4) * 0.014 * idle, -0.38, 0.38);
    set("ParamEyeBallX", appliedGx);
    set("ParamEyeBallY", appliedGy);
    set("ParamEyeBallRX", appliedGx);
    set("ParamEyeBallRY", appliedGy);
    set("ParamEyeRForm", 0);
    set("ParamEyeRSmile", 0);

    var appliedHx = clamp(cur.hx + sway * 0.22, -5.2, 5.2);
    var appliedHy = clamp(cur.hy + soft * 0.16, -4, 4);
    var appliedHz = clamp(cur.hz + sway * 0.38, -5.2, 5.2);
    set("ParamAngleX", appliedHx);
    set("ParamAngleY", appliedHy);
    set("ParamAngleZ", appliedHz);

    var appliedBx = px * 0.9 + bodyWave * 0.72;
    var appliedBy = soft * 0.26;
    var appliedBz = bodyWave * 1.55;
    var appliedBreath = idle ? 0.46 + 0.29 * (0.5 + 0.5 * Math.sin(t * 1.42)) : 0.46;
    set("ParamBodyAngleX", appliedBx);
    set("ParamBodyAngleY", appliedBy);
    set("ParamBodyAngleZ", appliedBz);
    set("ParamBreath", appliedBreath);

    state.applied = { eye: appliedEye, gx: appliedGx, gy: appliedGy, hx: appliedHx, hy: appliedHy, hz: appliedHz, bx: appliedBx, by: appliedBy, bz: appliedBz, breath: appliedBreath };
  }

  function fitModel() {
    if (!state.ready) return;
    var w = Math.max(1, heroStage.clientWidth);
    var h = Math.max(1, heroStage.clientHeight);
    state.app.renderer.resize(w, h);
    var topPad = 8;
    var bottomPad = 8;
    var sidePad = 10;
    var s = Math.min((h - topPad - bottomPad) / state.baseH, (w - sidePad * 2) / state.baseW);
    s = Math.max(s, 0.01);
    state.fitScale = s;
    state.model.scale.set(s);
    state.model.x = (w - state.baseW * s) / 2;
    state.model.y = h - state.baseH * s - bottomPad;
  }

  var pendingPointer = null;
  var pointerRaf = 0;
  function applyPendingPointer() {
    pointerRaf = 0;
    if (!pendingPointer) return;
    var target = pendingPointer;
    pendingPointer = null;
    var rect = heroStage.getBoundingClientRect();
    if (rect.bottom < window.innerHeight * 0.1 || rect.top > window.innerHeight * 0.9) {
      state.pointer.active = false;
      return;
    }
    var cx = rect.left + rect.width * 0.5;
    var cy = rect.top + rect.height * 0.5;
    var halfW = Math.max(window.innerWidth * 0.5, rect.width * 0.5, 240);
    var halfH = Math.max(window.innerHeight * 0.5, rect.height * 0.5, 300);
    state.pointer.x = clamp((target.x - cx) / halfW, -1, 1);
    state.pointer.y = -clamp((target.y - cy) / halfH, -1, 1);
    state.pointer.active = true;
  }
  window.addEventListener("pointermove", function (event) {
    if (!state.ready) return;
    if (event.pointerType === "touch" && !(event.target.closest && event.target.closest("#model-stage"))) return;
    pendingPointer = { x: event.clientX, y: event.clientY };
    if (!pointerRaf) pointerRaf = window.requestAnimationFrame(applyPendingPointer);
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { state.pointer.active = false; });
  window.addEventListener("blur", function () { state.pointer.active = false; });

  mascotBlinkButton.addEventListener("click", function () { triggerBlink(mascotBlinkButton); });
  heroStage.addEventListener("click", function (event) {
    if (event.target && event.target.closest && event.target.closest("button, a")) return;
    triggerBlink(null);
  });

  function showError(error) {
    var message = String(error && error.message || error || "未知错误");
    console.error("QISH mascot Live2D:", error);
    $("#model-loader").style.display = "none";
    errorBox.hidden = false;
    errorText.textContent = "模型未能载入：" + message + "。请刷新页面重试，或通过本地 start_site.bat 打开。";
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
    if (internal.motionManager) internal.motionManager.stopAllMotions();
    internal.on("beforeModelUpdate", applyParametersToCoreModel);

    state.ready = true;
    state.lastTime = performance.now();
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

  /* ---------- expose small read-only QA / embedding hooks ---------- */
  window.__QISH_BLOG__ = {
    state: state,
    triggerBlink: triggerBlink,
    fitModel: fitModel,
    setTheme: applyTheme
  };

  buildMangaWall();
  galleryReadyPromise = initGallery();
  window.__QISH_GALLERY__ = {
    get ready() { return gallery.ready; },
    get persistent() { return gallery.persistent; },
    get photos() {
      return gallery.photos.map(function (photo) {
        return { id: photo.id, name: photo.name, type: photo.type, size: photo.blob.size, width: photo.width, height: photo.height };
      });
    },
    get dialogIndex() { return gallery.dialogIndex; },
    addFiles: addPhotoFiles
  };

  boot().catch(showError);
})();
