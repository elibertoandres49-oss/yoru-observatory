/* ============================================================================
   QISHの窝 · v13 日志
   - 列表：#posts 页里的卡片，日期 / 标题 / 标签 / 一句话
   - 阅读：<dialog id="post-dialog">，Markdown 子集自己渲染，不引第三方
   - 页面内返回用 Esc / 关闭按钮 / 点遮罩
   ========================================================================== */
(function () {
  "use strict";

  /* v17：云端日志（window.QISH_CONTENT.posts）排在本地 posts-data.js 前面
     同 id 只留云端那份，置顶的往上顶 */
  function collect() {
    var local = Array.isArray(window.QISH_POSTS) ? window.QISH_POSTS.slice() : [];
    var cloud = window.QISH_CONTENT && Array.isArray(window.QISH_CONTENT.posts)
      ? window.QISH_CONTENT.posts.slice() : [];
    var seen = {};
    var out = [];
    cloud.concat(local).forEach(function (post) {
      if (!post || !post.title) return;
      var key = String(post.id || post.title);
      if (seen[key]) return;
      seen[key] = true;
      out.push(post);
    });
    return out;
  }

  var posts = collect();
  var listEl = document.getElementById("post-list");
  var dialog = document.getElementById("post-dialog");
  if (!listEl || !dialog) return;

  var els = {
    title: document.getElementById("post-dialog-title"),
    meta: document.getElementById("post-dialog-meta"),
    body: document.getElementById("post-dialog-body"),
    close: document.getElementById("post-dialog-close"),
    prev: document.getElementById("post-prev"),
    next: document.getElementById("post-next"),
    count: document.getElementById("post-dialog-count")
  };

  var current = -1;

  posts.sort(function (a, b) {
    return String(b.date).localeCompare(String(a.date));
  });

  /* ---------------- Markdown 子集 ---------------- */
  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function inline(text) {
    return esc(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy">')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function renderMd(source) {
    var lines = String(source || "").replace(/\r\n/g, "\n").split("\n");
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i += 1; continue; }

      // 围栏代码
      if (/^```/.test(line)) {
        var buf = [];
        i += 1;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
        i += 1;
        out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
        continue;
      }

      var h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) {
        var level = Math.min(4, h[1].length + 1); // # → h2
        out.push("<h" + level + ">" + inline(h[2]) + "</h" + level + ">");
        i += 1;
        continue;
      }

      if (/^\s*([-*])\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*([-*])\s+/.test(lines[i])) {
          items.push("<li>" + inline(lines[i].replace(/^\s*([-*])\s+/, "")) + "</li>");
          i += 1;
        }
        out.push("<ul>" + items.join("") + "</ul>");
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        var nums = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          nums.push("<li>" + inline(lines[i].replace(/^\s*\d+\.\s+/, "")) + "</li>");
          i += 1;
        }
        out.push("<ol>" + nums.join("") + "</ol>");
        continue;
      }

      if (/^\s*>\s?/.test(line)) {
        var quotes = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quotes.push(inline(lines[i].replace(/^\s*>\s?/, "")));
          i += 1;
        }
        out.push("<blockquote><p>" + quotes.join("<br>") + "</p></blockquote>");
        continue;
      }

      if (/^\s*(---|___|\*\*\*)\s*$/.test(line)) {
        out.push("<hr>");
        i += 1;
        continue;
      }

      if (/^\s*!\[/.test(line) || /^\s*</.test(line)) {
        out.push(line);
        i += 1;
        continue;
      }

      var para = [];
      while (
        i < lines.length &&
        !/^\s*$/.test(lines[i]) &&
        !/^(#{1,4})\s+/.test(lines[i]) &&
        !/^\s*([-*]|\d+\.)\s+/.test(lines[i]) &&
        !/^\s*>/.test(lines[i]) &&
        !/^```/.test(lines[i])
      ) {
        para.push(inline(lines[i]));
        i += 1;
      }
      out.push("<p>" + para.join("<br>") + "</p>");
    }
    return out.join("\n");
  }

  /* ---------------- 列表 ---------------- */
  function paintList() {
    function card(post, index) {
      var tag = post.tag ? '<span class="post-tag">' + esc(post.tag) + "</span>" : "";
      return (
        '<article class="post-card" data-post-index="' + index + '">' +
        '<button class="post-card-hit" type="button" data-post-open="' + index + '" aria-label="读《' + esc(post.title) + '》">' +
        '<span class="post-card-date">' + esc(post.date) + "</span>" +
        tag +
        '<strong class="post-card-title">' + esc(post.title) + "</strong>" +
        '<span class="post-card-sum">' + esc(post.summary || "") + "</span>" +
        '<span class="post-card-more">读 <i>→</i></span>' +
        "</button></article>"
      );
    }

    /* 没有文章时留一格空位，等填 */
    if (!posts.length) {
      listEl.innerHTML = '<li class="post-row"><span class="post-card is-empty" aria-hidden="true"><i>＋</i></span></li>';
      return;
    }

    /* 每行两张卡（flex:1 1 0 平分，不依赖百分比宽度）；单数时补一张隐身卡占位 */
    var html = "";
    for (var i = 0; i < posts.length; i += 2) {
      html += '<li class="post-row">' + card(posts[i], i) +
        (posts[i + 1] ? card(posts[i + 1], i + 1) : '<span class="post-card is-blank" aria-hidden="true"></span>') +
        "</li>";
    }
    listEl.innerHTML = html;
  }

  /* ---------------- 阅读 ---------------- */
  function paintPost(index) {
    var post = posts[index];
    if (!post) return;
    current = index;
    if (els.title) els.title.textContent = post.title;
    if (els.meta) {
      els.meta.innerHTML =
        '<span>' + esc(post.date) + "</span>" +
        (post.tag ? "<i>·</i><span>" + esc(post.tag) + "</span>" : "") +
        "<i>·</i><span>约 " + String(post.body || "").length + " 字</span>";
    }
    if (els.body) els.body.innerHTML = renderMd(post.body);
    if (els.count) els.count.textContent = pad2(index + 1) + " / " + pad2(posts.length);
    if (els.prev) els.prev.setAttribute("aria-disabled", String(index <= 0));
    if (els.next) els.next.setAttribute("aria-disabled", String(index >= posts.length - 1));
    dialog.scrollTop = 0;
    var shell = dialog.querySelector(".post-dialog-body");
    if (shell) shell.scrollTop = 0;
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function open(index) {
    if (!posts.length) return false;
    var i = Math.max(0, Math.min(posts.length - 1, Number(index) || 0));
    paintPost(i);
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    try {
      window.localStorage.setItem("qish-post-last-v1", posts[i].id);
    } catch (error) {}
  }

  function close() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("modal-open");
  }

  function step(delta) {
    var next = current + delta;
    if (next < 0 || next >= posts.length) return;
    paintPost(next);
  }

  listEl.addEventListener("click", function (event) {
    var hit = event.target.closest("[data-post-open]");
    if (!hit) return;
    open(Number(hit.getAttribute("data-post-open")));
  });

  if (els.close) els.close.addEventListener("click", close);
  if (els.prev) els.prev.addEventListener("click", function () { step(-1); });
  if (els.next) els.next.addEventListener("click", function () { step(1); });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) close();
  });
  dialog.addEventListener("close", function () {
    document.body.classList.remove("modal-open");
  });
  document.addEventListener("keydown", function (event) {
    if (!dialog.open) return;
    if (event.key === "Escape") { event.preventDefault(); close(); }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
  });

  paintList();

  /* 云端日志加载完 / 管理员保存后，从 content.js 调这里重画 */
  function reload() {
    posts = collect();
    posts.sort(function (a, b) {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return String(b.date).localeCompare(String(a.date));
    });
    current = -1;
    if (dialog.open) close();
    paintList();
  }
  window.QISH_POSTS_RELOAD = reload;

  window.QISH_POST_VIEW = {
    get count() { return posts.length; },
    get current() { return current; },
    open: open,
    close: close,
    openById: function (id) {
      for (var i = 0; i < posts.length; i += 1) if (posts[i].id === id) return open(i);
      return false;
    },
    list: function () {
      return posts.map(function (p) {
        return { id: p.id, date: p.date, title: p.title, tag: p.tag, summary: p.summary };
      });
    }
  };
})();
