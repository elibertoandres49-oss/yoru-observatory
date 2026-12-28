/* ============================================================================
   QISHの窝 · v13 全站搜索
   - Ctrl/⌘ + K，或点顶部放大镜
   - 索引：页面 / 日志 / 漫画页 / 音游卡 / 卡包 / 成就
   - 跳转：换页后把第一个命中的元素卷进视野并闪一下
   ========================================================================== */
(function () {
  "use strict";

  var dialog = document.getElementById("search-dialog");
  var input = document.getElementById("search-input");
  var resultsEl = document.getElementById("search-results");
  var emptyEl = document.getElementById("search-empty");
  var closeBtn = document.getElementById("search-close");
  var openBtn = document.getElementById("search-open");
  if (!dialog || !input || !resultsEl) return;

  var index = [];
  var rows = [];
  var active = 0;

  var PAGE_LABELS = {
    home: "封面",
    about: "关于",
    bangumi: "番剧",
    gallery: "图片",
    manga: "漫画",
    posts: "日志",
    rhythm: "音游",
    gacha: "抽卡",
    guestbook: "留言",
    visits: "足迹",
    chat: "聊天"
  };

  /* 页面级关键词：搜「音游」「相册」这种词时，先把整页列出来 */
  var PAGE_KEYWORDS = {
    home: "封面 首页 主页 开始",
    about: "关于 简介 介绍",
    bangumi: "番剧 新番 时间表 追番 播出",
    gallery: "图片 照片 相册 图集",
    manga: "漫画 分镜 阅读 画册",
    posts: "日志 文章 笔记 写的",
    rhythm: "音游 节奏 音乐游戏 电台 书单",
    gacha: "抽卡 卡包 概率 开包 成就",
    guestbook: "留言 留言板 留言簿",
    visits: "足迹 访问 统计 来过 天数",
    chat: "聊天 聊天室 说话 对话"
  };

  function norm(text) {
    return String(text == null ? "" : text).toLowerCase().replace(/\s+/g, " ");
  }

  function push(item) {
    item.hay = norm([item.title, item.sub, item.extra].join(" "));
    index.push(item);
  }

  function buildIndex() {
    index = [];

    var pager = window.__QISH_PAGER__;
    var slides = (pager && pager.slides) || [];
    slides.forEach(function (slide) {
      var id = slide && slide.id;
      if (!id || !PAGE_LABELS[id]) return;
      push({
        type: "页面",
        page: id,
        title: PAGE_LABELS[id],
        sub: "",
        extra: (PAGE_KEYWORDS[id] || "") + " " + id
      });
    });

    if (window.QISH_POSTS && window.QISH_POSTS.length) {
      window.QISH_POSTS.forEach(function (post) {
        push({
          type: "日志",
          page: "posts",
          title: post.title,
          sub: post.date + (post.tag ? " · " + post.tag : ""),
          extra: post.summary,
          run: function () { if (window.QISH_POST_VIEW) window.QISH_POST_VIEW.openById(post.id); }
        });
      });
    }

    var manga = window.QISH_MANGA;
    if (manga && manga.pages) {
      manga.pages.forEach(function (page, i) {
        var printed = norm(page.printed || "");
        push({
          type: "漫画",
          page: "manga",
          title: (manga.title || "漫画") + " · 第 " + (i + 1) + " 页",
          sub: printed.slice(0, 24),
          extra: printed,
          run: function () {
            if (window.__QISH_MANGA_READER__) window.__QISH_MANGA_READER__.open(i);
          }
        });
      });
    }

    var rhythm = window.__QISH_RHYTHM__;
    if (rhythm && rhythm.games) {
      rhythm.games.forEach(function (game) {
        var devices = (game.devices || []).join(" / ");
        push({
          type: "音游",
          page: "rhythm",
          title: game.name,
          sub: [game.by, devices].filter(Boolean).join(" · "),
          extra: "音游 节奏 " + (game.moods || []).join(" ") + " " + devices,
          term: game.name
        });
      });
    }

    var gacha = window.__QISH_GACHA__;
    if (gacha && gacha.kinds) {
      gacha.kinds.forEach(function (kind) {
        var tiers = "";
        try {
          tiers = typeof kind.tiers === "string" ? kind.tiers : Object.keys(kind.tiers || {}).join(" ");
        } catch (error) { tiers = ""; }
        push({
          type: "卡包",
          page: "gacha",
          title: kind.name,
          sub: kind.note || "",
          extra: tiers,
          term: kind.name
        });
      });
    }
    if (gacha && gacha.trophies) {
      gacha.trophies.forEach(function (trophy) {
        push({
          type: "成就",
          page: "gacha",
          title: "成就 · " + trophy.name,
          sub: trophy.reached ? "已解锁" : "没解锁",
          extra: "",
          term: trophy.name
        });
      });
    }
  }

  function go(pageId) {
    var pager = window.__QISH_PAGER__;
    if (!pager) return;
    var at = -1;
    for (var i = 0; i < pager.slides.length; i += 1) {
      if (pager.slides[i] && pager.slides[i].id === pageId) { at = i; break; }
    }
    if (at >= 0) pager.go(at);
  }

  function flash(term) {
    if (!term) return;
    var needle = norm(term);
    var scope = document.getElementById("main-content");
    if (!scope || !needle) return;
    var nodes = scope.querySelectorAll("strong, h3, h4, .rhythm-name, .gacha-pack-name, .post-card-title, .visit-card dt");
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (norm(node.textContent).indexOf(needle) >= 0) {
        node.classList.remove("is-found");
        // 强制回流，让动画能重放
        void node.offsetWidth;
        node.classList.add("is-found");
        node.scrollIntoView({ block: "center", behavior: "smooth" });
        window.setTimeout(function () { node.classList.remove("is-found"); }, 1800);
        return;
      }
    }
  }

  function pick(item) {
    if (!item) return;
    close();
    if (typeof item.run === "function") {
      go(item.page);
      window.setTimeout(item.run, 380);
      return;
    }
    go(item.page);
    if (item.term) window.setTimeout(function () { flash(item.term); }, 420);
  }

  function render(query) {
    var q = norm(query).trim();
    rows = [];
    resultsEl.innerHTML = "";

    if (!q) {
      if (emptyEl) emptyEl.hidden = true;
      return;
    }

    var terms = q.split(" ").filter(Boolean);
    var hits = index.filter(function (item) {
      return terms.every(function (t) { return item.hay.indexOf(t) >= 0; });
    });

    hits.sort(function (a, b) {
      var aStart = norm(a.title).indexOf(terms[0]) === 0 ? 0 : 1;
      var bStart = norm(b.title).indexOf(terms[0]) === 0 ? 0 : 1;
      return aStart - bStart;
    });

    hits = hits.slice(0, 18);
    rows = hits;

    if (!hits.length) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;

    active = 0;
    hits.forEach(function (item, i) {
      var li = document.createElement("li");
      li.className = "search-row" + (i === 0 ? " is-active" : "");
      li.innerHTML =
        '<button type="button" class="search-row-hit" data-i="' + i + '">' +
        '<span class="search-row-type">' + item.type + "</span>" +
        "<span class=\"search-row-main\"><strong>" + esc(item.title) + "</strong>" +
        (item.sub ? '<span class="search-row-sub">' + esc(item.sub) + "</span>" : "") +
        "</span>" +
        '<span class="search-row-go" aria-hidden="true">↵</span>' +
        "</button>";
      resultsEl.appendChild(li);
    });
  }

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function moveActive(delta) {
    if (!rows.length) return;
    var li = resultsEl.querySelectorAll(".search-row");
    if (li[active]) li[active].classList.remove("is-active");
    active = (active + delta + li.length) % li.length;
    if (li[active]) {
      li[active].classList.add("is-active");
      li[active].scrollIntoView({ block: "nearest" });
    }
  }

  function open() {
    buildIndex();
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    input.value = "";
    render("");
    window.setTimeout(function () { input.focus(); }, 30);
  }

  function close() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("modal-open");
  }

  input.addEventListener("input", function () { render(input.value); });
  input.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown") { event.preventDefault(); moveActive(1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); moveActive(-1); }
    else if (event.key === "Enter") { event.preventDefault(); pick(rows[active]); }
  });

  resultsEl.addEventListener("click", function (event) {
    var hit = event.target.closest("[data-i]");
    if (!hit) return;
    pick(rows[Number(hit.getAttribute("data-i"))]);
  });

  if (closeBtn) closeBtn.addEventListener("click", close);
  if (openBtn) openBtn.addEventListener("click", open);
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) close();
  });
  dialog.addEventListener("close", function () {
    document.body.classList.remove("modal-open");
  });

  document.addEventListener("keydown", function (event) {
    var key = String(event.key || "").toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === "k") {
      event.preventDefault();
      if (dialog.open) close();
      else open();
    }
  });

  window.QISH_SEARCH = {
    open: open,
    close: close,
    query: function (text) {
      if (!dialog.open) open();
      input.value = text;
      render(text);
    },
    get count() { return index.length; },
    get results() { return rows.length; }
  };
})();
