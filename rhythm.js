/* ============================================================================
   QISHの窝 · v10.6 音游窝
   - 音游安利所：四问推荐器（设备 / 心情 / 经验 / 玩法）+ 50 款全部安利卡
     + 设备 & 玩法类型双筛选；没有随机入口，推荐结果只由选择的标签决定
   - 我的音游履历：公开在个人主页，登录后保存在 qish_profile.bio 的 v2 envelope
   - 音游电台：只播放 assets/music 里的三首窝内原创示例器乐，复用 NEST RADIO
   ========================================================================== */
(function () {
  "use strict";

  var data = window.QISH_RHYTHM_DATA || { games: [], radio: [] };
  var games = Array.isArray(data.games) ? data.games.filter(function (game) {
    return game && game.name && game.id && Array.isArray(game.devices);
  }) : [];
  var radioMeta = Array.isArray(data.radio) ? data.radio : [];
  var DEVICE_LABELS = { phone: "手机", pc: "PC", arcade: "街机" };
  var DEVICE_SHORT = { phone: "手机", pc: "PC", arcade: "街机" };
  var KIND_LABELS = { falling: "下落式", touch: "触屏点击", circular: "圆形旋转", keys: "多键街机", percussion: "太鼓打击", onekey: "单键节奏", story: "剧情偶像", community: "社区谱面", experiment: "创意混合" };
  var STATUS_LABELS = { playing: "正在玩", want: "想玩", retired: "已退坑" };
  var MAX_ENTRIES = 12;
  var els = {};
  var activeFilter = "all";
  var activeKind = "any";
  var lastResultIds = [];
  var draft = [];
  var editingIndex = -1;
  var dialogTrigger = null;

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function deviceText(game) {
    return game.devices.map(function (d) { return DEVICE_SHORT[d] || d; }).join(" / ");
  }
  function levelText(level) {
    return level === 1 ? "入门友好" : (level === 3 ? "硬核向" : "有点挑战");
  }
  function kindLabel(kind) {
    return kind === "any" ? "不限玩法" : (KIND_LABELS[kind] || kind);
  }
  function kindText(game) {
    return (game.kinds || []).map(function (kind) { return KIND_LABELS[kind] || kind; }).join(" / ");
  }
  function pluralDevices(value) {
    return value === "any" ? "任何设备" : (DEVICE_LABELS[value] || value);
  }
  function acct() { return window.__QISH_ACCOUNT__ || null; }
  function safeEntries() {
    var a = acct();
    return a && typeof a.rhythm !== "undefined" && Array.isArray(a.rhythm) ? a.rhythm : [];
  }

  /* ---------------------------------------------------------------- finder logic */

  function scoreGame(game, device, mood, level, kind) {
    var score = 0;
    if (device !== "any" && game.devices.indexOf(device) < 0) return -1;
    if (kind && kind !== "any" && (!Array.isArray(game.kinds) || game.kinds.indexOf(kind) < 0)) return -1;
    if (device !== "any") score += 4;
    if (kind && kind !== "any") score += 3;
    if (game.moods && game.moods.indexOf(mood) >= 0) score += 3;
    if (level === "newbie") score += game.level === 1 ? 4 : (game.level === 2 ? 1 : 0);
    else if (level === "some") score += game.level === 2 ? 3 : (game.level === 1 ? 2 : 1);
    else score += game.level === 3 ? 4 : (game.level === 2 ? 2 : 1);
    return score;
  }

  function recommend(device, mood, level, kind) {
    var scored = games.map(function (game, index) {
      return { game: game, index: index, score: scoreGame(game, device, mood, level, kind) };
    }).filter(function (item) { return item.score >= 0; });
    scored.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    return scored.slice(0, 3).map(function (item) { return item.game; });
  }

  function byDevice(device) {
    if (device === "any") return games.slice();
    return games.filter(function (game) { return game.devices.indexOf(device) >= 0; });
  }

  /* ---------------------------------------------------------------- card DOM */

  function createCard(game, index, variant, reason) {
    var card = node("article", "rhythm-card" + (variant === "result" ? " is-result" : ""));
    card.setAttribute("role", "listitem");
    card.dataset.game = game.id;
    card.dataset.devices = game.devices.join(" ");
    card.dataset.kinds = (game.kinds || []).join(" ");

    var top = node("div", "rhythm-card-top");
    top.appendChild(node("span", "rhythm-card-no", pad(index + 1)));
    var level = node("span", "rhythm-card-level", levelText(game.level));
    level.dataset.level = String(game.level);
    top.appendChild(level);
    card.appendChild(top);

    card.appendChild(node("h4", "rhythm-card-name", game.name));
    card.appendChild(node("p", "rhythm-card-by", (game.by || "未知作者") + " · " + deviceText(game)));
    card.appendChild(node("p", "rhythm-kind-line", "玩法 · " + (kindText(game) || "综合")));
    card.appendChild(node("p", "rhythm-card-desc", game.desc || ""));

    var tags = node("div", "rhythm-tags");
    (game.tags || []).forEach(function (tag) { tags.appendChild(node("span", "", tag)); });
    tags.appendChild(node("span", "rhythm-tag-price", game.price || "以官方为准"));
    card.appendChild(tags);

    if (reason) card.appendChild(node("p", "rhythm-reason", reason));

    var foot = node("div", "rhythm-card-foot");
    foot.appendChild(node("span", "rhythm-card-index", "RHYTHM / " + pad(games.indexOf(game) + 1)));
    var link = node("a", "rhythm-card-link", (game.linkLabel || "官方入口") + " ↗");
    link.href = game.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", game.name + " 的" + (game.linkLabel || "官方入口") + "（新窗口打开）");
    foot.appendChild(link);
    card.appendChild(foot);
    return card;
  }

  function renderRecommendation(list, status) {
    if (!els.results) return;
    els.results.replaceChildren();
    lastResultIds = list.map(function (game) { return game.id; });
    list.forEach(function (game, index) {
      var reason = index === 0 ? "最合拍：从 " + games.length + " 款里按标签优先挑给你" : "备选安利：换换口味也不错";
      els.results.appendChild(createCard(game, index, "result", reason));
    });
    if (els.status) els.status.textContent = status || "";
  }

  function selected(name) {
    var input = document.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : "";
  }

  function runRecommend() {
    var device = selected("rhythm-device") || "any";
    var mood = selected("rhythm-mood") || "relax";
    var level = selected("rhythm-level") || "newbie";
    var kind = selected("rhythm-kind") || "any";
    var picks = recommend(device, mood, level, kind);
    var summary = "按「" + pluralDevices(device) + " · " + moodLabel(mood) + " · " + levelLabel(level) + " · " + kindLabel(kind) + "」挑了 " + picks.length + " 款";
    if (!picks.length) summary += "——这一组标签暂时没有完全匹配的游戏，换一下设备或玩法再试。";
    else summary += "。";
    renderRecommendation(picks, summary);
  }

  function moodLabel(mood) {
    return { relax: "放松一下", push: "认真推分", story: "看剧情听歌", social: "找人一起玩" }[mood] || mood;
  }
  function levelLabel(level) {
    return { newbie: "刚入坑", some: "会一点", veteran: "老玩家" }[level] || level;
  }

  /* ---------------------------------------------------------------- library */

  function renderLibrary() {
    if (!els.grid) return;
    var list = games.filter(function (game) {
      var deviceOk = activeFilter === "all" || game.devices.indexOf(activeFilter) >= 0;
      var kindOk = activeKind === "any" || (Array.isArray(game.kinds) && game.kinds.indexOf(activeKind) >= 0);
      return deviceOk && kindOk;
    });
    els.grid.replaceChildren();
    list.forEach(function (game) {
      els.grid.appendChild(createCard(game, games.indexOf(game), "library"));
    });
    $$(".rhythm-filter-btn", els.filter).forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.rhythmFilter === activeFilter));
    });
    $$(".rhythm-filter-btn", els.kindFilter).forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.rhythmKindFilter === activeKind));
    });
    if (els.libraryTitle) els.libraryTitle.textContent = games.length + " 款音游，慢慢挑。";
    if (els.libraryCount) els.libraryCount.textContent = "当前显示 " + list.length + " / " + games.length + " 款";
  }

  /* ---------------------------------------------------------------- rhythm radio */

  function renderRadio() {
    if (!els.radioList) return;
    var tracks = window.QISH_MUSIC && Array.isArray(window.QISH_MUSIC.tracks) ? window.QISH_MUSIC.tracks : [];
    els.radioList.replaceChildren();
    var shown = 0;
    radioMeta.forEach(function (meta, metaIndex) {
      var index = Number(meta.track);
      var track = tracks[index];
      if (!track) return;
      shown += 1;
      var li = node("li", "rhythm-radio-item");
      li.dataset.track = String(index);
      li.appendChild(node("span", "rhythm-radio-no", pad(shown)));
      var main = node("div", "rhythm-radio-main");
      main.appendChild(node("span", "rhythm-radio-role", meta.role || "试听"));
      main.appendChild(node("strong", "rhythm-radio-title", String(track.title || "未命名练习曲").trim()));
      main.appendChild(node("span", "rhythm-radio-artist", String(track.artist || "NEST RADIO").trim()));
      main.appendChild(node("p", "rhythm-radio-blurb", meta.blurb || ""));
      li.appendChild(main);
      var button = node("button", "rhythm-radio-play", "在收音机里播放");
      button.type = "button";
      button.dataset.rhythmTrack = String(index);
      button.dataset.rhythmMeta = String(metaIndex);
      button.setAttribute("aria-label", "在窝内收音机播放 " + track.title);
      li.appendChild(button);
      els.radioList.appendChild(li);
    });
    if (!shown) els.radioList.appendChild(node("p", "rhythm-radio-empty", "电台曲目暂时没接上，稍后再来看看。"));
    if (els.radioPlayall) els.radioPlayall.disabled = !shown;
  }

  function radioTitle(index) {
    var tracks = window.QISH_MUSIC && Array.isArray(window.QISH_MUSIC.tracks) ? window.QISH_MUSIC.tracks : [];
    return tracks[index] ? String(tracks[index].title || "").trim() : "";
  }

  function playRhythmTrack(index) {
    var music = window.__QISH_MUSIC__;
    if (!music || typeof music.selectAndOpen !== "function") {
      if (els.radioStatus) els.radioStatus.textContent = "收音机还在载入，稍等一秒再点一次。";
      return;
    }
    music.selectAndOpen(index);
    if (els.radioStatus) els.radioStatus.textContent = "正在把《" + radioTitle(index) + "》放进窝内收音机……";
    window.setTimeout(function () {
      if (!els.radioStatus) return;
      var playing = window.__QISH_MUSIC__ && window.__QISH_MUSIC__.playing;
      els.radioStatus.textContent = playing
        ? "正在播放《" + radioTitle(index) + "》· 右下角收音机已展开。"
        : "《" + radioTitle(index) + "》已经放好；若没声音，点一下右下角收音机的播放键。";
    }, 420);
  }

  /* ---------------------------------------------------------------- rhythm history */

  function renderHistory() {
    var account = acct();
    var logged = !!(account && account.user);
    var entries = logged ? safeEntries() : [];
    if (els.historySummary) {
      els.historySummary.replaceChildren();
      if (!logged) {
        els.historySummary.appendChild(node("p", "rhythm-history-empty", "登录后，你的音游履历会公开挂在个人主页上，访客点头像就能看到。"));
      } else if (!entries.length) {
        els.historySummary.appendChild(node("p", "rhythm-history-empty", "还没有填写。记下你正在玩的游戏、成绩和最爱的曲子吧。"));
      } else {
        var counts = { playing: 0, want: 0, retired: 0 };
        entries.forEach(function (entry) { counts[entry.status] = (counts[entry.status] || 0) + 1; });
        var chips = node("div", "rhythm-history-counts");
        ["playing", "want", "retired"].forEach(function (status) {
          var chip = node("span", "rhythm-history-count", STATUS_LABELS[status] + " " + counts[status]);
          chip.dataset.status = status;
          chips.appendChild(chip);
        });
        els.historySummary.appendChild(chips);
        els.historySummary.appendChild(node("p", "rhythm-history-headline", entries[0].game + (entries.length > 1 ? " 等 " + entries.length + " 款" : "")));
      }
    }
    if (els.historyList) {
      els.historyList.replaceChildren();
      entries.forEach(function (entry, index) {
        var item = node("article", "rhythm-history-item");
        item.dataset.status = entry.status;
        item.dataset.historyIndex = String(index);
        var top = node("div", "rhythm-history-top");
        top.appendChild(node("strong", "", entry.game));
        top.appendChild(node("span", "rhythm-history-status", STATUS_LABELS[entry.status] || "正在玩"));
        item.appendChild(top);
        var details = [];
        if (entry.rank) details.push("成绩：" + entry.rank);
        if (entry.favorite) details.push("最爱：" + entry.favorite);
        if (details.length) item.appendChild(node("p", "rhythm-history-meta", details.join("  ·  ")));
        if (entry.note) item.appendChild(node("p", "rhythm-history-memo", entry.note));
        els.historyList.appendChild(item);
      });
    }
    if (els.historyEdit) {
      var label = els.historyEdit.querySelector("span");
      if (label) label.textContent = !logged ? "登录后填写我的履历" : (entries.length ? "编辑我的音游履历" : "填写我的音游履历");
    }
  }

  function setDraftMessage(text, tone) {
    if (!els.historyMsg) return;
    els.historyMsg.textContent = text || "";
    els.historyMsg.dataset.tone = tone || "info";
    els.historyMsg.hidden = !text;
  }

  function renderDraft() {
    if (!els.draft) return;
    els.draft.replaceChildren();
    if (!draft.length) {
      els.draft.appendChild(node("p", "rhythm-draft-empty", "还没有条目。在下面填第一条吧。"));
      return;
    }
    var ol = node("ol", "rhythm-draft-list");
    draft.forEach(function (entry, index) {
      var li = node("li", "rhythm-draft-item");
      li.dataset.status = entry.status;
      var top = node("div", "rhythm-draft-top");
      top.appendChild(node("strong", "", entry.game));
      top.appendChild(node("span", "rhythm-draft-status", STATUS_LABELS[entry.status] || "正在玩"));
      li.appendChild(top);
      var detail = [];
      if (entry.rank) detail.push("成绩：" + entry.rank);
      if (entry.favorite) detail.push("最爱：" + entry.favorite);
      if (detail.length) li.appendChild(node("p", "rhythm-draft-meta", detail.join("  ·  ")));
      if (entry.note) li.appendChild(node("p", "rhythm-draft-note", entry.note));
      var actions = node("div", "rhythm-draft-actions");
      var edit = node("button", "rhythm-draft-btn", "编辑");
      edit.type = "button"; edit.dataset.draftEdit = String(index);
      edit.setAttribute("aria-label", "编辑 " + entry.game);
      var del = node("button", "rhythm-draft-btn", "删除");
      del.type = "button"; del.dataset.draftDelete = String(index);
      del.setAttribute("aria-label", "删除 " + entry.game);
      actions.appendChild(edit); actions.appendChild(del);
      li.appendChild(actions);
      ol.appendChild(li);
    });
    els.draft.appendChild(ol);
  }

  function resetEntryForm() {
    editingIndex = -1;
    if (els.entryGame) els.entryGame.value = "";
    if (els.entryStatus) els.entryStatus.value = "playing";
    if (els.entryRank) els.entryRank.value = "";
    if (els.entryFavorite) els.entryFavorite.value = "";
    if (els.entryNote) els.entryNote.value = "";
    if (els.entryGameCount) els.entryGameCount.textContent = "0 / 28";
    if (els.entrySubmit) els.entrySubmit.querySelector("span").textContent = "添加到履历";
    if (els.entryCancel) els.entryCancel.hidden = true;
  }

  function fillEntryForm(entry, index) {
    editingIndex = index;
    if (els.entryGame) els.entryGame.value = entry.game;
    if (els.entryStatus) els.entryStatus.value = entry.status;
    if (els.entryRank) els.entryRank.value = entry.rank || "";
    if (els.entryFavorite) els.entryFavorite.value = entry.favorite || "";
    if (els.entryNote) els.entryNote.value = entry.note || "";
    if (els.entryGameCount) els.entryGameCount.textContent = String(entry.game.length) + " / 28";
    if (els.entrySubmit) els.entrySubmit.querySelector("span").textContent = "保存修改";
    if (els.entryCancel) els.entryCancel.hidden = false;
    if (els.entryGame) els.entryGame.focus({ preventScroll: true });
  }

  function readEntryForm() {
    return {
      game: String(els.entryGame ? els.entryGame.value : "").trim().slice(0, 28),
      status: els.entryStatus ? els.entryStatus.value : "playing",
      rank: String(els.entryRank ? els.entryRank.value : "").trim().slice(0, 28),
      favorite: String(els.entryFavorite ? els.entryFavorite.value : "").trim().slice(0, 28),
      note: String(els.entryNote ? els.entryNote.value : "").trim().slice(0, 44)
    };
  }

  function openHistoryDialog() {
    var account = acct();
    if (!account || !account.user) {
      if (account && typeof account.openAuth === "function") account.openAuth("login", "登录后才能保存音游履历。");
      return;
    }
    if (!els.dialog) return;
    draft = safeEntries().map(function (entry) { return Object.assign({}, entry); });
    editingIndex = -1;
    dialogTrigger = document.activeElement;
    resetEntryForm();
    renderDraft();
    setDraftMessage("");
    if (!els.dialog.open) {
      if (typeof els.dialog.showModal === "function") els.dialog.showModal();
      else els.dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    window.setTimeout(function () { if (els.entryGame) els.entryGame.focus({ preventScroll: true }); }, 60);
  }

  function syncModal() {
    document.body.classList.toggle("modal-open", !!document.querySelector("dialog[open]"));
  }

  function closeHistoryDialog() {
    if (els.dialog && els.dialog.open) els.dialog.close();
    else syncModal();
  }

  function onDialogClosed() {
    syncModal();
    editingIndex = -1;
    if (dialogTrigger && document.contains(dialogTrigger) && dialogTrigger.offsetParent !== null && typeof dialogTrigger.focus === "function") {
      dialogTrigger.focus({ preventScroll: true });
    }
    dialogTrigger = null;
  }

  function addOrUpdateEntry(event) {
    event.preventDefault();
    var entry = readEntryForm();
    if (!entry.game) {
      setDraftMessage("先填一个游戏名。可以写「Phigros」，也可以写自己的本命音游。", "error");
      if (els.entryGame) els.entryGame.focus({ preventScroll: true });
      return;
    }
    if (editingIndex >= 0) {
      draft[editingIndex] = entry;
      setDraftMessage("已修改「" + entry.game + "」，点「保存履历」后才会公开。", "ok");
    } else {
      if (draft.length >= MAX_ENTRIES) {
        setDraftMessage("最多 12 条。先删掉一条，或者把同款游戏的成绩合并写在一条里。", "error");
        return;
      }
      draft.push(entry);
      setDraftMessage("已加入「" + entry.game + "」，点「保存履历」后才会公开。", "ok");
    }
    resetEntryForm();
    renderDraft();
  }

  function onDraftClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var edit = target.closest("[data-draft-edit]");
    if (edit) {
      var index = Number(edit.dataset.draftEdit);
      if (draft[index]) {
        fillEntryForm(draft[index], index);
        setDraftMessage("正在编辑「" + draft[index].game + "」。", "info");
      }
      return;
    }
    var del = target.closest("[data-draft-delete]");
    if (del) {
      var removeIndex = Number(del.dataset.draftDelete);
      if (draft[removeIndex]) {
        var name = draft[removeIndex].game;
        draft.splice(removeIndex, 1);
        if (editingIndex === removeIndex) resetEntryForm();
        else if (editingIndex > removeIndex) editingIndex -= 1;
        renderDraft();
        setDraftMessage("已从草稿里删掉「" + name + "」，点「保存履历」才会生效。", "info");
      }
    }
  }

  async function saveHistoryDialog() {
    var account = acct();
    if (!account || !account.user) { setDraftMessage("登录状态失效了，请重新登录再保存。", "error"); return; }
    if (typeof account.saveRhythm !== "function") { setDraftMessage("云端资料还在载入，稍后再试一次。", "error"); return; }
    if (els.historySave) { els.historySave.disabled = true; var label = els.historySave.querySelector("span"); if (label) label.textContent = "保存中…"; }
    setDraftMessage("正在保存到云端…", "info");
    var result = await account.saveRhythm(draft);
    if (els.historySave) { els.historySave.disabled = false; var back = els.historySave.querySelector("span"); if (back) back.textContent = "保存履历"; }
    if (!result || !result.ok) {
      setDraftMessage("保存失败：" + (result && result.error ? result.error : "云端暂时没有回应") + "（履历没有丢，可以稍后再试。）", "error");
      return;
    }
    setDraftMessage("已保存 " + result.count + " 条。访客点开你的头像就能看到这份履历了。", "ok");
    draft = [];
    editingIndex = -1;
    closeHistoryDialog();
    renderHistory();
  }

  /* ---------------------------------------------------------------- init / events */

  function cacheElements() {
    els.root = $("#rhythm");
    els.results = $("#rhythm-results");
    els.status = $("#rhythm-finder-status");
    els.form = $("#rhythm-finder-form");
    els.grid = $("#rhythm-grid");
    els.filter = $("#rhythm-library-filter");
    els.kindFilter = $("#rhythm-kind-filter");
    els.libraryTitle = $("#rhythm-library-title");
    els.libraryCount = $("#rhythm-library-count");
    els.radioList = $("#rhythm-radio-list");
    els.radioStatus = $("#rhythm-radio-status");
    els.radioPlayall = $("#rhythm-radio-playall");
    els.historySummary = $("#rhythm-history-summary");
    els.historyList = $("#rhythm-history-list");
    els.historyEdit = $("#rhythm-history-edit");
    els.dialog = $("#rhythm-history-dialog");
    els.draft = $("#rhythm-history-draft");
    els.historyForm = $("#rhythm-history-form");
    els.entryGame = $("#rhythm-entry-game");
    els.entryGameCount = $("#rhythm-entry-game-count");
    els.entryStatus = $("#rhythm-entry-status");
    els.entryRank = $("#rhythm-entry-rank");
    els.entryFavorite = $("#rhythm-entry-favorite");
    els.entryNote = $("#rhythm-entry-note");
    els.entrySubmit = $("#rhythm-entry-submit");
    els.entryCancel = $("#rhythm-entry-cancel");
    els.historySave = $("#rhythm-history-save");
    els.historyCancel = $("#rhythm-history-cancel");
    els.historyClose = $("#rhythm-history-close");
    els.historyMsg = $("#rhythm-history-msg");
    els.gameOptions = $("#rhythm-game-options");
  }

  function populateGameOptions() {
    if (!els.gameOptions) return;
    els.gameOptions.replaceChildren();
    games.forEach(function (game) {
      var option = document.createElement("option");
      option.value = game.name;
      els.gameOptions.appendChild(option);
    });
  }

  function wire() {
    if (!els.root) return;
    if (els.form) els.form.addEventListener("submit", function (event) { event.preventDefault(); runRecommend(); });
    if (els.filter) {
      els.filter.addEventListener("click", function (event) {
        var button = event.target.closest("[data-rhythm-filter]");
        if (!button) return;
        activeFilter = button.dataset.rhythmFilter || "all";
        renderLibrary();
      });
    }
    if (els.kindFilter) {
      els.kindFilter.addEventListener("click", function (event) {
        var button = event.target.closest("[data-rhythm-kind-filter]");
        if (!button) return;
        activeKind = button.dataset.rhythmKindFilter || "any";
        renderLibrary();
      });
    }
    if (els.radioList) {
      els.radioList.addEventListener("click", function (event) {
        var button = event.target.closest("[data-rhythm-track]");
        if (!button) return;
        playRhythmTrack(Number(button.dataset.rhythmTrack));
      });
    }
    if (els.radioPlayall) {
      els.radioPlayall.addEventListener("click", function () {
        var shown = radioMeta.filter(function (meta) {
          var tracks = window.QISH_MUSIC && Array.isArray(window.QISH_MUSIC.tracks) ? window.QISH_MUSIC.tracks : [];
          return !!tracks[Number(meta.track)];
        })[0];
        if (shown) playRhythmTrack(Number(shown.track));
      });
    }
    if (els.historyEdit) els.historyEdit.addEventListener("click", openHistoryDialog);
    if (els.draft) els.draft.addEventListener("click", onDraftClick);
    if (els.historyForm) els.historyForm.addEventListener("submit", addOrUpdateEntry);
    if (els.entryCancel) els.entryCancel.addEventListener("click", function () { resetEntryForm(); setDraftMessage("已取消编辑。", "info"); });
    if (els.entryGame) els.entryGame.addEventListener("input", function () {
      if (els.entryGameCount) els.entryGameCount.textContent = String(els.entryGame.value.length) + " / 28";
    });
    if (els.historySave) els.historySave.addEventListener("click", saveHistoryDialog);
    if (els.historyCancel) els.historyCancel.addEventListener("click", closeHistoryDialog);
    if (els.historyClose) els.historyClose.addEventListener("click", closeHistoryDialog);
    if (els.dialog) {
      els.dialog.addEventListener("click", function (event) { if (event.target === els.dialog) closeHistoryDialog(); });
      els.dialog.addEventListener("close", onDialogClosed);
      els.dialog.addEventListener("cancel", function () { window.setTimeout(syncModal, 0); });
    }
    document.addEventListener("qish:account", renderHistory);
  }

  function init() {
    cacheElements();
    if (!els.root) return;
    populateGameOptions();
    wire();
    renderLibrary();
    runRecommend();
    renderRadio();
    renderHistory();
    window.__QISH_RHYTHM__ = {
      get games() { return games.map(function (game) { return Object.assign({}, game); }); },
      get results() { return lastResultIds.slice(); },
      get filter() { return activeFilter; },
      get kindFilter() { return activeKind; },
      get radio() {
        return radioMeta.map(function (meta) { return Object.assign({}, meta); });
      },
      recommend: function (device, mood, level, kind) {
        return recommend(device || "any", mood || "relax", level || "newbie", kind || "any").map(function (game) { return Object.assign({}, game); });
      }
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
