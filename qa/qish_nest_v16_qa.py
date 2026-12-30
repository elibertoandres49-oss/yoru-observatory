"""v16.x 验收：手机上播放器不再闪 / 梓的眼神不再跑出眼眶。

跑法：python qa\\qish_nest_v16_qa.py
产出：同目录 qish_nest_v16_qa.result.json，截图落 qa/shots/
"""

import json
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from PIL import Image, ImageChops

EXPECT_VERSION = "qish-nest-v16.3.1"
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "qa", "shots")
PORT = 8841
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


def diff_ratio(a, b):
    ia = Image.open(a).convert("L")
    ib = Image.open(b).convert("L")
    d = ImageChops.difference(ia, ib)
    h = d.histogram()
    return round(sum(h[6:]) / max(1, sum(h)) * 100, 2)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    serve()
    time.sleep(1)
    results = {"site_version": None, "passed": 0, "total": 0, "failed": [], "checks": []}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)

        # ---------- 手机 ----------
        phone = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        page = phone.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(4000)
        results["site_version"] = page.get_attribute("meta[name=site-version]", "content")
        if results["site_version"] == EXPECT_VERSION:
            ok("version", "版本号是 " + EXPECT_VERSION, results["site_version"])
        else:
            bad("version", "版本号是 " + EXPECT_VERSION, results["site_version"])

        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(900)
        stage = page.evaluate(
            """() => {
              const st = document.getElementById('music-stage');
              const sh = st.querySelector('.music-sheet');
              const cs = getComputedStyle(st), ss = getComputedStyle(sh);
              const wave = sh.querySelector('.music-wave');
              const bars = wave ? Array.from(wave.children).filter(el => getComputedStyle(el).display !== 'none').length : 0;
              return {
                filter: (cs.backdropFilter || cs.webkitBackdropFilter || 'none'),
                bg: cs.backgroundColor,
                stageAnim: cs.animationName,
                sheetAnim: ss.animationName,
                stageH: Math.round(st.getBoundingClientRect().height),
                sheetH: Math.round(sh.getBoundingClientRect().height),
                mask: wave ? (getComputedStyle(wave).maskImage || 'none') : 'none',
                bars: bars,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
              };
            }"""
        )
        if stage["filter"] in ("none", ""):
            ok("mobile", "手机上播放器不再用 backdrop-filter", stage["filter"])
        else:
            bad("mobile", "手机上播放器不再用 backdrop-filter", stage["filter"])
        if stage["bg"] in ("rgb(10, 10, 10)", "rgb(8, 8, 8)"):
            ok("mobile", "播放器底是不透明墨色", stage["bg"])
        else:
            bad("mobile", "播放器底是不透明墨色", stage["bg"])
        if stage["stageAnim"] == "none" and stage["sheetAnim"] == "none":
            ok("mobile", "手机上去掉了入场动画，不再重播闪", stage)
        else:
            bad("mobile", "手机上去掉了入场动画，不再重播闪", stage)
        if abs(stage["stageH"] - stage["sheetH"]) <= 1:
            ok("mobile", "整屏高度用 svh，和容器严丝合缝", [stage["stageH"], stage["sheetH"]])
        else:
            bad("mobile", "整屏高度用 svh，和容器严丝合缝", [stage["stageH"], stage["sheetH"]])
        if stage["mask"] == "none":
            ok("mobile", "声波去掉了 mask 渐变", stage["mask"])
        else:
            bad("mobile", "声波去掉了 mask 渐变", stage["mask"])
        if stage["bars"] <= 14:
            ok("mobile", "手机声波条数压到 14 根以内", stage["bars"])
        else:
            bad("mobile", "手机声波条数压到 14 根以内", stage["bars"])
        if stage["overflow"] <= 0:
            ok("mobile", "播放器没有横向溢出", stage["overflow"])
        else:
            bad("mobile", "播放器没有横向溢出", stage["overflow"])

        # 静止 6 帧，看画面有没有自己闪（先等搜索状态落定）
        page.wait_for_timeout(2600)
        frames = []
        for i in range(6):
            p = os.path.join(SHOTS, f"v16-m-flash-{i}.png")
            page.screenshot(path=p)
            frames.append(p)
            page.wait_for_timeout(200)
        diffs = [diff_ratio(frames[i - 1], frames[i]) for i in range(1, len(frames))]
        if max(diffs) < 1.0:
            ok("mobile", "摆着不动时画面不抖", diffs)
        else:
            bad("mobile", "摆着不动时画面不抖", diffs)

        page.screenshot(path=os.path.join(SHOTS, "v16-music-mobile.png"))
        page.evaluate("() => window.__QISH_MUSIC__.close()")
        page.wait_for_timeout(500)
        if page.evaluate("() => document.getElementById('music-stage').hidden"):
            ok("mobile", "播放器能关掉", None)
        else:
            bad("mobile", "播放器能关掉", None)

        # 播放器里的拖动不该翻页
        before = page.evaluate("() => window.__QISH_PAGER__.index")
        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(600)
        page.evaluate(
            """() => new Promise(res => {
              const target = document.querySelector('.music-sheet-body');
              const r = target.getBoundingClientRect();
              const x0 = r.left + r.width * 0.7, y0 = r.top + r.height * 0.5;
              function fire(type, x) {
                const t = new Touch({identifier: 1, target, clientX: x, clientY: y0, pageX: x, pageY: y0});
                const list = type === 'touchend' ? [] : [t];
                target.dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true, touches: list, targetTouches: list, changedTouches: [t]}));
              }
              fire('touchstart', x0);
              let step = 0;
              const id = setInterval(() => {
                step += 1;
                fire('touchmove', x0 - 70 * step / 5);
                if (step >= 5) { clearInterval(id); fire('touchend', x0 - 70); res(); }
              }, 16);
            })"""
        )
        page.wait_for_timeout(600)
        after = page.evaluate("() => window.__QISH_PAGER__.index")
        if before == after:
            ok("mobile", "在播放器里横拖不会翻页", [before, after])
        else:
            bad("mobile", "在播放器里横拖不会翻页", [before, after])
        page.evaluate("() => window.__QISH_MUSIC__.close()")
        page.wait_for_timeout(400)

        if not errs:
            ok("mobile", "手机上没 JS 报错", errs)
        else:
            bad("mobile", "手机上没 JS 报错", errs[:3])

        # ---------- 梓 ----------
        page.wait_for_timeout(800)
        live = []
        for i in range(4):
            p = os.path.join(SHOTS, f"v16-live-{i}.png")
            page.locator("#model-stage").screenshot(path=p)
            live.append(p)
            page.wait_for_timeout(420)
        live_diffs = [diff_ratio(live[i - 1], live[i]) for i in range(1, len(live))]
        if sum(live_diffs) > 1.5 and max(live_diffs) > 0.8:
            ok("live2d", "梓还在动，不是贴图", live_diffs)
        else:
            bad("live2d", "梓还在动，不是贴图", live_diffs)

        # v16.1：眼睛不全闭（闭到 0 会变成一条白带），也不被 idle 动作抢参数
        eyes = page.evaluate(
            """() => new Promise(res => {
              const L = window.__QISH_LIVE2D__, out = [];
              let n = 0;
              const id = setInterval(() => {
                out.push(L.applied ? L.applied.eye : null);
                if (++n >= 70) { clearInterval(id); res(out); }
              }, 70);
            })"""
        )
        eyes = [e for e in eyes if isinstance(e, (int, float))]
        if eyes and min(eyes) >= 0.27:
            ok("live2d", "眨眼只压到 0.28，眼睛不会变成白条", [min(eyes), max(eyes)])
        else:
            bad("live2d", "眨眼只压到 0.28，眼睛不会变成白条", [min(eyes) if eyes else None, max(eyes) if eyes else None])
        if page.evaluate("() => window.__QISH_LIVE2D__.param('ParamEyeBallRX')") in (0, 0.0):
            ok("live2d", "视线只走通用一路，没有叠加右眼专用参数", None)
        else:
            bad("live2d", "视线只走通用一路，没有叠加右眼专用参数", page.evaluate("() => window.__QISH_LIVE2D__.param('ParamEyeBallRX')"))

        page.screenshot(path=os.path.join(SHOTS, "v16-home-mobile.png"))

        # ---------- 桌面 ----------
        desk = browser.new_context(viewport={"width": 1440, "height": 900})
        dpage = desk.new_page()
        derrs = []
        dpage.on("pageerror", lambda e: derrs.append(str(e)))
        dpage.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        dpage.wait_for_timeout(3500)
        dpage.evaluate("() => window.__QISH_MUSIC__.open()")
        dpage.wait_for_timeout(800)
        dfilter = dpage.evaluate(
            "() => { const cs = getComputedStyle(document.getElementById('music-stage')); return cs.backdropFilter || cs.webkitBackdropFilter || 'none'; }"
        )
        if dfilter not in ("none", ""):
            ok("desktop", "桌面还留着毛玻璃", dfilter)
        else:
            bad("desktop", "桌面还留着毛玻璃", dfilter)
        dpage.screenshot(path=os.path.join(SHOTS, "v16-music-desktop.png"))
        dpage.evaluate("() => window.__QISH_MUSIC__.close()")
        dpage.wait_for_timeout(300)
        if not derrs:
            ok("desktop", "桌面上没 JS 报错", derrs)
        else:
            bad("desktop", "桌面上没 JS 报错", derrs[:3])

        browser.close()

    passed = sum(1 for c in checks if c["ok"])
    results["passed"] = passed
    results["total"] = len(checks)
    results["failed"] = [c["name"] for c in checks if not c["ok"]]
    results["checks"] = checks

    with open(os.path.join(ROOT, "qa", "qish_nest_v16_qa.result.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    for c in checks:
        print(f"{c['group']:<8} {'ok  ' if c['ok'] else 'FAIL'} {c['name']}  {json.dumps(c['detail'], ensure_ascii=False)[:160]}")
    print(f"\n{passed} / {len(checks)} passed")
    if results["failed"]:
        print("failed:", results["failed"])


if __name__ == "__main__":
    main()
