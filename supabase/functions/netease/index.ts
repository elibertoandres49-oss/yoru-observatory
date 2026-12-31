/* ============================================================================
   QISHの窝 · 网易云小代理（Supabase Edge Function，Deno，零依赖）
   ---------------------------------------------------------------------------
   静态站（github.io）没法直接访问 music.163.com：跨域会被浏览器拦，
   登录 cookie 也存不进去。所以把请求转给这个函数，它在服务端带 cookie 去取。

   一个入口，靠 body.action 分流：
     qrkey    生成扫码 key
     qrcheck  轮询扫码状态（803 = 成了，同时回传 cookie）
     me       当前账号资料
     playlists 我的歌单
     playlist  某个歌单的歌
     daily    每日推荐
     urls     播放地址（要有 cookie，不然 404）
     search   搜歌
     lyric    歌词

   body: { action, cookie?, key?, q?, id?, ids?, uid? }
   cookie 由前端 localStorage 保管，每次带上来，这里不存任何东西。
   ========================================================================== */

const NE = "https://music.163.com";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const KEEP_COOKIES = ["MUSIC_U", "MUSIC_A", "__csrf", "__remember_me", "NMTID"];

function headers(cookie?: string): Record<string, string> {
  const base = "os=pc; appver=8.9.70; osver=Microsoft-Windows-10; channel=netease;";
  return {
    "User-Agent": UA,
    Referer: NE + "/",
    Origin: NE,
    Accept: "*/*",
    "Accept-Language": "zh-CN,zh;q=0.9",
    Cookie: cookie ? base + " " + cookie : base,
  };
}

function pickSetCookie(res: Response): string {
  const list: string[] = typeof (res.headers as any).getSetCookie === "function"
    ? (res.headers as any).getSetCookie()
    : (res.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_\-]+=)/);
  const kept: string[] = [];
  (list || []).forEach((line) => {
    if (!line) return;
    const pair = line.split(";")[0].trim();
    const name = pair.split("=")[0];
    if (KEEP_COOKIES.indexOf(name) >= 0 && pair.indexOf("=") > 0) kept.push(pair);
  });
  return kept.join("; ");
}

async function ne(
  path: string,
  opts: { method?: string; cookie?: string; body?: string } = {},
): Promise<{ status: number; json: any; text: string; cookie: string }> {
  const res = await fetch(NE + path, {
    method: opts.method || "GET",
    headers: opts.body
      ? { ...headers(opts.cookie), "Content-Type": "application/x-www-form-urlencoded" }
      : headers(opts.cookie),
    body: opts.body,
    redirect: "follow",
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch (_e) {
    json = null;
  }
  return { status: res.status, json, text, cookie: pickSetCookie(res) };
}

/* 网易云的歌对象 -> 站点认的形状（和公开镜像那套字段对齐） */
function toTrack(song: any) {
  if (!song) return null;
  const ar = song.ar || song.artists || [];
  const al = song.al || song.album || {};
  const artists = ar.map((a: any) => a && a.name).filter(Boolean).join(" / ");
  return {
    id: String(song.id || ""),
    title: String(song.name || ""),
    artist: artists,
    album: String(al.name || ""),
    cover: String(al.picUrl || ""),
    duration: Number(song.dt || song.duration || 0),
  };
}

function fail(message: string, extra: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({ ok: false, message, ...extra }), {
    status: 200,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function ok(payload: Record<string, unknown>) {
  return new Response(JSON.stringify({ ok: true, ...payload }), {
    status: 200,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return fail("只收 POST");

  let body: any = {};
  try {
    body = await req.json();
  } catch (_e) {
    return fail("body 不是 JSON");
  }
  const action = String(body.action || "");
  const cookie = typeof body.cookie === "string" ? body.cookie : "";
  const needCookie = ["me", "playlists", "daily", "urls"].indexOf(action) >= 0;
  if (needCookie && !cookie) return fail("还没登录网易云");

  try {
    if (action === "qrkey") {
      const r = await ne("/api/login/qrcode/unikey", { method: "POST", body: "type=1" });
      const key = r.json && r.json.unikey;
      if (!key) return fail("没拿到扫码 key", { raw: (r.text || "").slice(0, 200) });
      return ok({ key });
    }

    if (action === "qrcheck") {
      const key = String(body.key || "");
      if (!key) return fail("缺 key");
      const r = await ne("/api/login/qrcode/client/login?key=" + encodeURIComponent(key) + "&type=1");
      const code = r.json ? Number(r.json.code || 0) : 0;
      const out: Record<string, unknown> = {
        code,
        message: (r.json && (r.json.message || r.json.nickname)) || "",
      };
      if (r.cookie) out.cookie = r.cookie;
      if (code === 803) {
        // 803 之后立刻拿一次账号资料，省一次往返
        const me = await ne("/api/nuser/account/get", { cookie: r.cookie || cookie });
        if (me.json && me.json.profile) out.profile = shapeProfile(me.json.profile);
      }
      return ok(out);
    }

    if (action === "me") {
      const r = await ne("/api/nuser/account/get", { cookie });
      if (!r.json || !r.json.profile) return fail("登录过期了，重新扫一次");
      return ok({ profile: shapeProfile(r.json.profile), cookie: r.cookie || "" });
    }

    if (action === "playlists") {
      const uid = String(body.uid || "");
      if (!uid) return fail("缺 uid");
      const r = await ne(
        "/api/user/playlist?uid=" + encodeURIComponent(uid) + "&limit=1001&offset=0",
        { cookie },
      );
      const list = (r.json && r.json.playlist) || [];
      return ok({
        playlist: list.map((p: any) => ({
          id: String(p.id || ""),
          name: String(p.name || ""),
          cover: String(p.coverImgUrl || ""),
          count: Number(p.trackCount || 0),
          mine: !!p.userId && String(p.userId) === uid,
        })),
      });
    }

    if (action === "playlist") {
      const id = String(body.id || "");
      if (!id) return fail("缺歌单 id");
      const r = await ne("/api/v6/playlist/detail?id=" + encodeURIComponent(id) + "&n=1000&s=8", { cookie });
      const pl = r.json && r.json.playlist;
      if (!pl) return fail("歌单没取到");
      const tracks = (pl.tracks || []).map(toTrack).filter(Boolean);
      return ok({
        name: String(pl.name || ""),
        cover: String(pl.coverImgUrl || ""),
        tracks,
      });
    }

    if (action === "daily") {
      const r = await ne("/api/discovery/recommend/songs", { cookie });
      const list = (r.json && (r.json.recommend || (r.json.data && r.json.data.dailySongs))) || [];
      if (!list.length) return fail("每日推荐要登录才给", { raw: (r.text || "").slice(0, 160) });
      return ok({ tracks: list.map(toTrack).filter(Boolean) });
    }

    if (action === "urls") {
      const ids: Array<string | number> = Array.isArray(body.ids) ? body.ids : [];
      if (!ids.length) return fail("缺 ids");
      const br = Number(body.br || 320000);
      const r = await ne(
        "/api/song/enhance/player/url?ids=" + encodeURIComponent(JSON.stringify(ids)) + "&br=" + br,
        { cookie },
      );
      const rows = (r.json && r.json.data) || [];
      return ok({
        urls: rows.map((row: any) => ({
          id: String(row.id || ""),
          url: row.url || "",
          br: Number(row.br || 0),
          code: Number(row.code || 0),
        })),
      });
    }

    if (action === "search") {
      const q = String(body.q || "").trim();
      if (!q) return fail("缺关键词");
      const r = await ne(
        "/api/search/get?s=" + encodeURIComponent(q) + "&type=1&limit=30&offset=0",
        { cookie },
      );
      const songs = (r.json && r.json.result && r.json.result.songs) || [];
      return ok({
        tracks: songs.map((s: any) => {
          const ar = s.artists || s.ar || [];
          const al = s.album || s.al || {};
          return {
            id: String(s.id || ""),
            title: String(s.name || ""),
            artist: ar.map((a: any) => a && a.name).filter(Boolean).join(" / "),
            album: String(al.name || ""),
            cover: "",
            duration: Number(s.duration || s.dt || 0),
          };
        }).filter((t: any) => t.title),
      });
    }

    if (action === "lyric") {
      const id = String(body.id || "");
      if (!id) return fail("缺歌曲 id");
      const r = await ne("/api/song/lyric?id=" + encodeURIComponent(id) + "&lv=-1&kv=-1&tv=-1", { cookie });
      const lrc = (r.json && r.json.lrc && r.json.lrc.lyric) || "";
      return ok({ lrc });
    }

    return fail("不认识的 action: " + action);
  } catch (error) {
    return fail("代理出错：" + String((error as Error)?.message || error));
  }
});

function shapeProfile(p: any) {
  return {
    uid: String(p.userId || p.id || ""),
    name: String(p.nickname || ""),
    avatar: String(p.avatarUrl || ""),
    vip: Number(p.vipType || 0) > 0 || !!(p.vipRights && p.vipRights.redVipLevel),
  };
}
