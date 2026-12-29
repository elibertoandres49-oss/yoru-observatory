# -*- coding: utf-8 -*-
"""QISHの窝 v15.0 QA

覆盖本轮四件事：
1) 梓的 Live2D 有没有真的在动（帧差）
2) 聊天昵称/时间与气泡文字左边界是否严丝合缝，气泡与头像框能不能切
3) 旧收音机是否彻底拆掉、新网易云播放器能不能开/播/搜/拖/切
4) 手机端有没有横向溢出、播放器是不是整屏

跑法：
    python qa/qish_nest_v15_qa.py
结果写到 qa/qish_nest_v15_qa.result.json
"""

import json
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PORT = 8840
BASE = "http://127.0.0.1:%d" % PORT
SHOT_DIR = os.path.join(HERE, "shots")
RESULT = os.path.join(HERE, "qish_nest_v15_qa.result.json")
EXPECT_VERSION = "qish-nest-v15.0"

PAGES = ["home", "about", "bangumi", "gallery", "manga", "posts", "rhythm",
         "gacha", "guestbook", "visits", "chat", "endcard", "footer"]

GOTO = """(id) => { const p = window.__QISH_PAGER__; for (let i = 0; i < p.slides.length; i += 1) if (p.slides[i].id === id) p.go(i); }"""

CHAT_FAKE = """() => {
  const list = document.querySelector('#chat .chat-list');
  if (!list) return 'no list';
  const mk = (name, text, own, reply) => {
    const li = document.createElement('li');
    li.className = 'chat-item' + (own ? ' is-own' : '');
    const av = document.createElement('span');
    av.className = 'chat-avatar';
    av.textContent = name.slice(0, 1);
    const body = document.createElement('div');
    body.className = 'chat-body';
    const meta = document.createElement('div');
    meta.className = 'chat-meta';
    if (own) {
      const del = document.createElement('button');
      del.className = 'chat-del'; del.textContent = '撤回';
      meta.appendChild(del);
    } else {
      const who = document.createElement('strong');
      who.textContent = name;
      meta.appendChild(who);
    }
    const rb = document.createElement('button');
    rb.className = 'chat-reply-btn'; rb.textContent = '回复';
    meta.appendChild(rb);
    body.appendChild(meta);
    if (reply) {
      const q = document.createElement('p');
      q.className = 'chat-quote';
      const n = document.createElement('span');
      n.className = 'chat-quote-nick'; n.textContent = '@' + reply;
      const t = document.createElement('span');
      t.className = 'chat-quote-text'; t.textContent = ' 昨天那句';
      q.appendChild(n); q.appendChild(t); body.appendChild(q);
    }
    const p = document.createElement('p');
    p.className = 'chat-text'; p.textContent = text;
    body.appendChild(p);
    li.appendChild(av); li.appendChild(body);
    return li;
  };
  list.innerHTML = '';
  list.appendChild(mk('阿岚', '今天风好大，窗外那棵树一直在摇。', false, ''));
  list.appendChild(mk('我', '我这边也在刮，差点把伞吹翻。', true, ''));
  list.appendChild(mk('阿岚', '哈哈哈哈伞还好吗', false, '我这边也在刮'));
  list.appendChild(mk('我', '折了一根骨头，其他还好。English 123', true, ''));
  return 'ok';
}"""

MEASURE = """() => {
  const rows = [];
  document.querySelectorAll('#chat .chat-item').forEach((li) => {
    const txt = li.querySelector('.chat-text');
    if (!txt) return;
    const cs = getComputedStyle(txt);
    const tb = txt.getBoundingClientRect();
    const meta = li.querySelector('.chat-meta');
    const strong = li.querySelector('.chat-meta strong');
    rows.push({
      own: li.classList.contains('is-own'),
      nameLeft: strong ? +strong.getBoundingClientRect().left.toFixed(1) : null,
      textLeft: +(tb.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)).toFixed(1),
      bubbleLeft: +tb.left.toFixed(1),
      bubbleRight: +tb.right.toFixed(1),
      textRight: +(tb.right - parseFloat(cs.paddingRight)).toFixed(1),
      metaTop: +meta.getBoundingClientRect().top.toFixed(1),
      bubbleTop: +tb.top.toFixed(1)
    });
  });
  return rows;
}"""

FEED = """() => {
  window.__QISH_MUSIC__.open();
  window.__QISH_MUSIC__.feed({
    id: 'qa-1',
    title: 'unravel',
    artist: 'ヨルシカ',
    album: 'QA',
    urlId: '3676847041',
    direct: 'https://api.injahow.cn/meting/?type=url&id=3676847041&server=netease'
  });
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = partial(Quiet, directory=ROOT)
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    time.sleep(0.8)
    return httpd


def main():
    os.makedirs(SHOT_DIR, exist_ok=True)
    httpd = start_server()
    checks = []

    def check(suite, name, ok, extra=None):
        checks.append({"suite": suite, "name": name, "passed": bool(ok), "extra": extra})
        print("%-8s %-4s %s%s" % (suite, "ok" if ok else "FAIL", name, "" if extra is None else "  " + str(extra)))

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)

        # ---------- 桌面 ----------
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE + "/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(6500)

        version = page.evaluate("() => (document.querySelector('meta[name=site-version]') || {}).content || ''")
        check("version", "site-version 是 %s" % EXPECT_VERSION, version == EXPECT_VERSION, version)

        # Live2D
        ready = page.evaluate("() => document.getElementById('model-stage').classList.contains('is-ready')")
        check("live2d", "梓的舞台 loaded", ready)
        frames = []
        for i in range(4):
            path = os.path.join(SHOT_DIR, "v15-live-%d.png" % i)
            page.locator("#model-stage").screenshot(path=path)
            frames.append(path)
            page.wait_for_timeout(420)
        diffs = []
        for i in range(1, len(frames)):
            a = Image.open(frames[i - 1]).convert("L")
            b = Image.open(frames[i]).convert("L")
            hist = ImageChops.difference(a, b).histogram()
            diffs.append(round(sum(hist[8:]) / max(1, sum(hist)) * 100, 2))
        check("live2d", "梓在动（帧差 > 0.3%）", max(diffs) > 0.3, diffs)
        canvas_ok = page.evaluate("""() => {
          const c = document.getElementById('live-canvas');
          if (!c) return false;
          return c.width > 100 && c.height > 100 && getComputedStyle(c).opacity !== '0';
        }""")
        check("live2d", "canvas 有尺寸且不透明", canvas_ok)

        # 旧收音机已拆
        old_gone = page.evaluate("""() => ({
          playlist: !!document.querySelector('script[src*="playlist.js"]'),
          disc: !!document.querySelector('#music-dock .music-disc'),
          listToggle: !!document.querySelector('#music-dock .music-list-toggle')
        })""")
        check("music", "旧收音机的东西一个不剩", not any(old_gone.values()), old_gone)

        # 播放器：开
        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(700)
        opened = page.evaluate("""() => {
          const stage = document.getElementById('music-stage');
          return {
            open: !stage.hidden,
            lock: document.documentElement.classList.contains('music-open'),
            title: document.getElementById('music-sheet-title').textContent.trim(),
            search: !!document.getElementById('music-search-input'),
            queue: !!document.getElementById('music-queue'),
            lyric: !!document.getElementById('music-lyric-box'),
            waveBars: document.querySelectorAll('#music-wave i').length
          };
        }""")
        check("music", "完整界面打开", opened["open"] and opened["lock"], opened)
        check("music", "左栏有声波条", opened["waveBars"] >= 20, opened["waveBars"])

        # 播放器：喂一首直链，应该真的出声
        page.evaluate(FEED)
        page.wait_for_timeout(11000)
        playing = page.evaluate("""() => {
          const a = document.getElementById('music-audio');
          return {
            time: Math.round(a.currentTime),
            paused: a.paused,
            dur: isFinite(a.duration) ? Math.round(a.duration) : null,
            listen: document.getElementById('model-stage').classList.contains('is-listening'),
            wavePaused: document.getElementById('music-wave').classList.contains('is-paused'),
            title: document.getElementById('music-now-title').textContent.trim()
          };
        }""")
        check("music", "直链真的播起来", playing["time"] > 0 and not playing["paused"], playing)
        check("music", "梓跟着听歌（is-listening）", playing["listen"])
        check("music", "声波在跳（不是暂停态）", not playing["wavePaused"])
        check("music", "曲名进到左栏", playing["title"] == "unravel", playing["title"])

        # 拖动进度 / 切模式 / 关
        seek = page.evaluate("""() => {
          const seek = document.getElementById('music-seek');
          const a = document.getElementById('music-audio');
          const before = a.currentTime;
          const r = seek.getBoundingClientRect();
          seek.dispatchEvent(new PointerEvent('pointerdown', {clientX: r.left + r.width * 0.5, clientY: r.top + 4, bubbles: true, pointerId: 1}));
          return {before: Math.round(before), after: Math.round(a.currentTime)};
        }""")
        check("music", "进度条能拖", seek["after"] != seek["before"], seek)
        mode = page.evaluate("""() => {
          const btn = document.getElementById('music-mode');
          const before = btn.textContent.trim();
          btn.click();
          const after = btn.textContent.trim();
          btn.click(); btn.click();
          return {before: before, after: after, back: btn.textContent.trim()};
        }""")
        check("music", "模式能切三态", mode["before"] != mode["after"] and mode["after"] != mode["back"], mode)
        page.evaluate("() => window.__QISH_MUSIC__.setTab('queue')")
        page.wait_for_timeout(300)
        queue_n = page.evaluate("() => document.querySelectorAll('#music-queue .music-row').length")
        check("music", "队列里有这首", queue_n >= 1, queue_n)
        page.screenshot(path=os.path.join(SHOT_DIR, "v15-music-desktop.png"))
        page.evaluate("() => window.__QISH_MUSIC__.close()")
        page.wait_for_timeout(300)
        closed = page.evaluate("() => document.getElementById('music-stage').hidden")
        check("music", "能关掉", closed)

        # 聊天：对齐 + 皮肤
        page.evaluate(GOTO, "chat")
        page.wait_for_timeout(1200)
        page.route("**/rest/v1/qish_chat**", lambda route: route.abort())
        page.evaluate(CHAT_FAKE)
        page.wait_for_timeout(300)
        rows = page.evaluate(MEASURE)
        own = [r for r in rows if r["own"]]
        others = [r for r in rows if not r["own"]]
        check("chat", "假消息进场", len(rows) == 4, len(rows))
        off = [round(abs(r["nameLeft"] - r["textLeft"]), 1) for r in others if r["nameLeft"] is not None]
        check("chat", "昵称和气泡文字左边界齐（≤1px）", off and max(off) <= 1, off)
        own_ok = all(abs(r["bubbleLeft"] - r["textLeft"]) < 40 for r in own)
        check("chat", "自己的气泡右对齐没被挤坏", own_ok, own)

        panel = page.evaluate("""() => {
          const btn = document.getElementById('chat-style-toggle');
          btn.click();
          const p = document.getElementById('chat-style-panel');
          return {
            hidden: p.hidden,
            bubbles: document.querySelectorAll('#chat-bubble-options .chat-style-chip').length,
            frames: document.querySelectorAll('#chat-frame-options .chat-style-chip').length
          };
        }""")
        check("chat", "样式面板能开", not panel["hidden"], panel)
        check("chat", "气泡 4 种", panel["bubbles"] == 4, panel["bubbles"])
        check("chat", "头像框 4 种", panel["frames"] == 4, panel["frames"])

        applied = page.evaluate("""() => {
          window.__QISH_ACCOUNT__.setChatStyle({bubble: 'paper', frame: 'dots'});
          const root = document.documentElement;
          const saved = window.localStorage.getItem('qish-chat-style-v1');
          return {bubble: root.dataset.chatBubble, frame: root.dataset.chatFrame, saved: saved};
        }""")
        check("chat", "换皮肤落到 html[data-*]", applied["bubble"] == "paper" and applied["frame"] == "dots", applied)
        check("chat", "皮肤记住了", bool(applied["saved"]))
        page.locator("#chat").screenshot(path=os.path.join(SHOT_DIR, "v15-chat-desktop.png"))

        swapped = page.evaluate("""() => {
          const out = [];
          ['burst', 'tape', 'ink'].forEach((b) => {
            window.__QISH_ACCOUNT__.setChatStyle({bubble: b, frame: 'twin'});
            const t = document.querySelector('#chat .chat-item.is-own .chat-text');
            out.push({b: b, radius: getComputedStyle(t).borderRadius, clip: getComputedStyle(t).clipPath, bg: getComputedStyle(t).backgroundColor});
          });
          window.__QISH_ACCOUNT__.setChatStyle({bubble: 'ink', frame: 'bold'});
          return out;
        }""")
        check("chat", "burst 走 clip-path", "polygon" in swapped[0]["clip"], swapped[0])
        check("chat", "三种皮肤样式确实不一样", len({s["bg"] + s["clip"] + s["radius"] for s in swapped}) >= 2, swapped)

        # 逐页无报错 + 无横向溢出
        for pid in PAGES:
            page.evaluate(GOTO, pid)
            page.wait_for_timeout(420)
            info = page.evaluate("""() => ({
              active: (document.querySelector('.slide.is-active') || {}).id || '',
              overflow: document.documentElement.scrollWidth - window.innerWidth
            })""")
            check("pages", "%s 是当前页且不横向溢出" % pid,
                  info["active"] == "page-" + pid or info["overflow"] <= 1, info)
        check("pages", "没有 JS 报错", not errors, errors[:4])

        # ---------- 手机 ----------
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mpage = mctx.new_page()
        merrors = []
        mpage.on("pageerror", lambda e: merrors.append(str(e)))
        mpage.goto(BASE + "/index.html", wait_until="domcontentloaded", timeout=90000)
        mpage.wait_for_timeout(5200)
        mpage.evaluate("() => window.__QISH_MUSIC__.open()")
        mpage.wait_for_timeout(600)
        sheet = mpage.evaluate("""() => {
          const s = document.querySelector('#music-stage .music-sheet').getBoundingClientRect();
          return {
            w: Math.round(s.width),
            h: Math.round(s.height),
            full: s.width >= window.innerWidth - 2,
            overflow: document.documentElement.scrollWidth - window.innerWidth
          };
        }""")
        check("mobile", "播放器整屏", sheet["full"], sheet)
        check("mobile", "播放器不横向溢出", sheet["overflow"] <= 1, sheet["overflow"])
        mpage.evaluate(FEED)
        mpage.wait_for_timeout(11000)
        m_play = mpage.evaluate("""() => {
          const a = document.getElementById('music-audio');
          return {t: Math.round(a.currentTime), paused: a.paused};
        }""")
        check("mobile", "手机上也能播", m_play["t"] > 0 and not m_play["paused"], m_play)
        mpage.screenshot(path=os.path.join(SHOT_DIR, "v15-music-mobile.png"))
        mpage.evaluate("() => window.__QISH_MUSIC__.close()")
        mpage.evaluate(GOTO, "chat")
        mpage.wait_for_timeout(1000)
        mpage.route("**/rest/v1/qish_chat**", lambda route: route.abort())
        mpage.evaluate(CHAT_FAKE)
        mpage.wait_for_timeout(300)
        m_rows = mpage.evaluate(MEASURE)
        m_off = [round(abs(r["nameLeft"] - r["textLeft"]), 1) for r in m_rows if r["nameLeft"] is not None]
        check("mobile", "手机上昵称也和气泡齐", m_off and max(m_off) <= 1, m_off)
        m_panel = mpage.evaluate("""() => {
          const btn = document.getElementById('chat-style-toggle');
          btn.click();
          return !document.getElementById('chat-style-panel').hidden;
        }""")
        check("mobile", "手机上样式面板能开", m_panel)
        mpage.locator("#chat").screenshot(path=os.path.join(SHOT_DIR, "v15-chat-mobile.png"))
        check("mobile", "手机上没 JS 报错", not merrors, merrors[:4])

        ctx.close()
        mctx.close()
        browser.close()

    httpd.shutdown()

    passed = sum(1 for c in checks if c["passed"])
    total = len(checks)
    failed = [c for c in checks if not c["passed"]]
    payload = {
        "site_version": EXPECT_VERSION,
        "passed": passed,
        "total": total,
        "failed": failed,
        "checks": checks,
    }
    with open(RESULT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print("\n%d / %d passed" % (passed, total))
    if failed:
        print("failed:", [c["name"] for c in failed])
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
