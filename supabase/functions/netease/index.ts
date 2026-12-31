/* QISHの窝 · 网易云小代理（Supabase Edge Function / Deno，零依赖）
   静态站够不着 music.163.com，所以让这个函数在服务端带 cookie 去取。
   前端只把 cookie 带上来，这里不存任何东西。
   body: { action, cookie?, key?, id?, ids?, uid? } */

const NE = "https://music.163.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const KEEP = ["MUSIC_U", "MUSIC_A", "__csrf", "__remember_me", "NMTID"];

function headers(cookie?: string): Record<string, string> {
  const base = "os=pc; appver=8.9.70; osver=Microsoft-Windows-10; channel=netease;";
  return {
    "User-Agent": UA,
    Referer: NE + "/",
    Origin: NE,
    Accept: "*/*",
    Cookie: cookie ? base + " " + cookie : base,
  };
}

function pickCookie(res: Response): string {
  const raw: string[] = typeof (res.headers as any).getSetCookie === "function"
    ? (res.headers as any).getSetCookie()
    : (res.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_\-]+=)/);
  const kept: string[] = [];
  (raw || []).forEach((line) => {
    const pair = String(line || "").split(";")[0].trim();
    const name = pair.split("=")[0];
    if (KEEP.indexOf(name) >= 0 && pair.indexOf("=") > 0) kept.push(pair);
  });
  return kept.join("; ");
}

async function ne(path: string, opts: { method?: string; cookie?: string; body?: string } = {}) {
  const res = await fetch(NE + path, {
    method: opts.method || "GET",
    headers: opts.body ? { ...headers(opts.cookie), "Content-Type": "application/x-www-form-urlencoded" } : headers(opts.cookie),
    body: opts.body,
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch (_e) { json = null; }
  return { json, text, cookie: pickCookie(res) };
}

function shaped(song: any) {
  if (!song) return null;
  const ar = song.ar || song.artists || [];
  const al = song.al || song.album || {};
  return {
    id: String(song.id || ""),
    title: String(song.name || ""),
    artist: ar.map((a: any) => a && a.name).filter(Boolean).join(" / "),
    album: String(al.name || ""),
    cover: String(al.picUrl || ""),
  };
}

const out = (payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status: 200,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
const bad = (message: string) => out({ ok: false, message });
const good = (payload: Record<string, unknown>) => out({ ok: true, ...payload });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return bad("只收 POST");

  let body: any = {};
  try { body = await req.json(); } catch (_e) { return bad("body 不是 JSON"); }

  const action = String(body.action || "");
  const cookie = typeof body.cookie === "string" ? body.cookie : "";
  if (["me", "playlists", "urls"].indexOf(action) >= 0 && !cookie) return bad("还没登录网易云");

  try {
    if (action === "qrkey") {
      const r = await ne("/api/login/qrcode/unikey", { method: "POST", body: "type=1" });
      const key = r.json && r.json.unikey;
      return key ? good({ key }) : bad("没拿到扫码 key");
    }

    if (action === "qrcheck") {
      const key = String(body.key || "");
      if (!key) return bad("缺 key");
      const r = await ne("/api/login/qrcode/client/login?key=" + encodeURIComponent(key) + "&type=1");
      const code = r.json ? Number(r.json.code || 0) : 0;
      const payload: Record<string, unknown> = { code, message: (r.json && r.json.message) || "" };
      if (r.cookie) payload.cookie = r.cookie;
      if (code === 803 && r.cookie) {
        const me = await ne("/api/nuser/account/get", { cookie: r.cookie });
        if (me.json && me.json.profile) payload.profile = profile(me.json.profile);
      }
      return good(payload);
    }

    if (action === "me") {
      const r = await ne("/api/nuser/account/get", { cookie });
      if (!r.json || !r.json.profile) return bad("登录过期了，重新扫一次");
      return good({ profile: profile(r.json.profile), cookie: r.cookie || "" });
    }

    if (action === "playlists") {
      const uid = String(body.uid || "");
      if (!uid) return bad("缺 uid");
      const r = await ne("/api/user/playlist?uid=" + encodeURIComponent(uid) + "&limit=1001&offset=0", { cookie });
      const list = (r.json && r.json.playlist) || [];
      return good({
        playlist: list.map((p: any) => ({
          id: String(p.id || ""),
          name: String(p.name || ""),
          cover: String(p.coverImgUrl || ""),
          count: Number(p.trackCount || 0),
        })),
      });
    }

    if (action === "playlist") {
      const id = String(body.id || "");
      if (!id) return bad("缺歌单 id");
      const r = await ne("/api/v6/playlist/detail?id=" + encodeURIComponent(id) + "&n=1000&s=8", { cookie });
      const pl = r.json && r.json.playlist;
      if (!pl) return bad("歌单没取到");
      return good({
        name: String(pl.name || ""),
        cover: String(pl.coverImgUrl || ""),
        tracks: (pl.tracks || []).map(shaped).filter(Boolean),
      });
    }

    if (action === "urls") {
      const ids = Array.isArray(body.ids) ? body.ids : [];
      if (!ids.length) return bad("缺 ids");
      const br = Number(body.br || 320000);
      const r = await ne("/api/song/enhance/player/url?ids=" + encodeURIComponent(JSON.stringify(ids)) + "&br=" + br, { cookie });
      const rows = (r.json && r.json.data) || [];
      return good({
        urls: rows.map((row: any) => ({ id: String(row.id || ""), url: row.url || "", code: Number(row.code || 0) })),
      });
    }

    return bad("不认识的 action: " + action);
  } catch (error) {
    return bad("代理出错：" + String((error as Error)?.message || error));
  }
});

function profile(p: any) {
  return {
    uid: String(p.userId || p.id || ""),
    name: String(p.nickname || ""),
    avatar: String(p.avatarUrl || ""),
    vip: Number(p.vipType || 0) > 0,
  };
}
