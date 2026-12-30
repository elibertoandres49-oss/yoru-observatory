"""v16.3 验收：梓的眼球跟得住鼠标/手指 + 手机播放器一屏放得下、按键好按。

跑法：python qa\\qish_nest_v163_qa.py
产出：同目录 qish_nest_v163_qa.result.json，截图落 qa/shots/
"""

import json
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

EXPECT_VERSION = "qish-nest-v16.3.1"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "qa", "shots")
PORT = 8843
BASE = f"http://127.0.0.1:{PORT}"

checks = []


def ok(group, name, detail=None):
    checks.append({"group": group, "name": name, "ok": True, "detail": detail})


def bad(group, name, detail=None):
    checks.append({"group": group, "name": name, "ok": False, "detail": detail})


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = partial(Quiet, directory=ROOT)
    threading.Thread(target=ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever, daemon=True).start()


GAZE = """() => { const a = window.__QISH_LIVE2D__ && window.__QISH_LIVE2D__.applied;
  return a ? [Math.round(a.gx * 100) / 100, Math.round(a.gy * 100) / 100] : null; }"""

BOX = """(sel) => { const e = document.querySelector(sel); if (!e) return null;
  const b = e.getBoundingClientRect();
  return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; }"""


def main():
    os.makedirs(SHOTS, exist_ok=True)
    serve()
    time.sleep(1)
    results = {"site_version": None, "passed": 0, "total": 0, "failed": [], "checks": []}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)

        # ---------- 桌面：眼球跟随 ----------
        desk = browser.new_context(viewport={"width": 1440, "height": 900})
        page = desk.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(5000)
        results["site_version"] = page.get_attribute("meta[name=site-version]", "content")
        if results["site_version"] == EXPECT_VERSION:
            ok("version", "版本号是 " + EXPECT_VERSION, results["site_version"])
        else:
            bad("version", "版本号是 " + EXPECT_VERSION, results["site_version"])

        page.wait_for_function("() => window.__QISH_LIVE2D__ && window.__QISH_LIVE2D__.ready", timeout=30000)

        # 指针离开窗口后，眼睛自己慢慢看四周
        page.mouse.move(720, 450)
        page.wait_for_timeout(4600)  # 停手 4 秒后眼睛自己看四周
        drift = []
        for _ in range(16):
            drift.append(page.evaluate(GAZE))
            page.wait_for_timeout(220)
        xs = [g[0] for g in drift if g]
        if xs and (max(xs) - min(xs)) > 0.12:
            ok("gaze", "停手 4 秒后眼睛自己看四周", [round(min(xs), 2), round(max(xs), 2)])
        else:
            bad("gaze", "停手 4 秒后眼睛自己看四周", xs)

        corners = [
            ("左下", 20, 860, lambda g: g[0] < -0.55 and g[1] < -0.35),
            ("右下", 1420, 860, lambda g: g[0] > 0.35 and g[1] < -0.35),
            ("右上", 1420, 20, lambda g: g[0] > 0.35 and g[1] > 0.35),
            ("左上", 20, 20, lambda g: g[0] < -0.55 and g[1] > 0.35),
        ]
        for label, x, y, want in corners:
            page.mouse.move(x, y)
            page.wait_for_timeout(1300)
            g = page.evaluate(GAZE)
            shot = os.path.join(SHOTS, f"v163-gaze-{label}.png")
            page.locator("#model-stage").screenshot(path=shot)
            if g and want(g):
                ok("gaze", f"鼠标在{label}，眼珠跟过去", g)
            else:
                bad("gaze", f"鼠标在{label}，眼珠跟过去", g)

        page.mouse.move(720, 430)
        page.wait_for_timeout(900)
        g = page.evaluate(GAZE)
        if g and abs(g[0]) <= 0.92 and abs(g[1]) <= 0.82:
            ok("gaze", "眼珠幅度有上限，不会滑出眼眶", g)
        else:
            bad("gaze", "眼珠幅度有上限，不会滑出眼眶", g)
        if not errs:
            ok("gaze", "桌面上没 JS 报错", [])
        else:
            bad("gaze", "桌面上没 JS 报错", errs[:3])
        desk.close()

        # ---------- 手机：播放器 ----------
        phone = browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            device_scale_factor=2,
        )
        page = phone.new_page()
        perrs = []
        page.on("pageerror", lambda e: perrs.append(str(e)))
        page.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(4000)
        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(SHOTS, "v163-music-idle.png"))

        art = page.evaluate(BOX, "#music-art")
        if art and art[2] <= 112:
            ok("mobile-music", "封面缩到一屏放得下", art)
        else:
            bad("mobile-music", "封面缩到一屏放得下", art)

        play = page.evaluate(BOX, "#music-play2")
        if play and play[2] >= 44 and play[3] >= 44:
            ok("mobile-music", "播放键够大，指头按得准", play)
        else:
            bad("mobile-music", "播放键够大，指头按得准", play)

        ctrl = page.evaluate(BOX, ".music-controls")
        if ctrl and ctrl[3] >= 44 and ctrl[0] >= 0 and ctrl[0] + ctrl[2] <= 390:
            ok("mobile-music", "控制条一行放得下，没有挤出去", ctrl)
        else:
            bad("mobile-music", "控制条一行放得下，没有挤出去", ctrl)

        wave = page.evaluate(
            """() => { const e = document.querySelector('#music-wave'); const bars = [...e.querySelectorAll('i')];
              return { box: Math.round(e.getBoundingClientRect().height),
                       n: bars.length,
                       w: bars.length ? Math.round(bars[0].getBoundingClientRect().width) : null }; }"""
        )
        if wave["n"] >= 20 and wave["w"] and wave["w"] <= 7 and wave["box"] <= 40:
            ok("mobile-music", "声波改成细条，不再是灰砖块", wave)
        else:
            bad("mobile-music", "声波改成细条，不再是灰砖块", wave)

        search = page.evaluate(BOX, "#music-search-input")
        if search and search[3] >= 40:
            ok("mobile-music", "搜索框够高，好点", search)
        else:
            bad("mobile-music", "搜索框够高，好点", search)

        tab = page.evaluate(BOX, ".music-tab")
        if tab and tab[3] >= 36:
            ok("mobile-music", "标签够高", tab)
        else:
            bad("mobile-music", "标签够高", tab)

        overflow = page.evaluate("() => document.scrollingElement.scrollWidth - innerWidth")
        if overflow <= 0:
            ok("mobile-music", "播放器没有横向溢出", overflow)
        else:
            bad("mobile-music", "播放器没有横向溢出", overflow)

        # 用 QA 夹具塞两首歌，绕开接口，量列表行
        page.evaluate(
            """() => { const m = window.__QISH_MUSIC__;
              if (m.feed) { m.feed([{id:'1', title:'unravel', artist:'ヨルシカ', album:'Tribute'},
                                    {id:'2', title:'言って。', artist:'ヨルシカ', album:'夏草が邪魔をする'}]); } }"""
        )
        page.wait_for_timeout(700)
        page.evaluate("() => window.__QISH_MUSIC__.setTab('search')")
        page.wait_for_timeout(400)
        row = page.evaluate(
            """() => { const r = document.querySelector('.music-row'); const t = document.querySelector('.music-row-thumb');
              if (!r) return null; return [Math.round(r.getBoundingClientRect().height),
                                            t ? Math.round(t.getBoundingClientRect().width) : 0]; }"""
        )
        if row and row[0] >= 44 and row[1] >= 32:
            ok("mobile-music", "歌曲行够大，缩略图看得清", row)
        else:
            bad("mobile-music", "歌曲行够大，缩略图看得清", row)

        page.evaluate("() => window.__QISH_MUSIC__.setTab('lyric')")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(SHOTS, "v163-music-lyric.png"))
        if not perrs:
            ok("mobile-music", "手机上没 JS 报错", [])
        else:
            bad("mobile-music", "手机上没 JS 报错", perrs[:3])
        phone.close()
        browser.close()

    results["checks"] = checks
    results["total"] = len(checks)
    results["passed"] = sum(1 for c in checks if c["ok"])
    results["failed"] = [c["name"] for c in checks if not c["ok"]]
    out = os.path.join(ROOT, "qa", "qish_nest_v163_qa.result.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(results, fh, ensure_ascii=False, indent=2)

    for c in checks:
        print("{:<12} {:<4} {:<28} {}".format(c["group"], "ok" if c["ok"] else "FAIL", c["name"], c["detail"]))
    print("\n{} / {} passed".format(results["passed"], results["total"]))
    if results["failed"]:
        print("failed:", results["failed"])


if __name__ == "__main__":
    main()
