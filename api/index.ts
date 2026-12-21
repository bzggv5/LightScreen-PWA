// @ts-nocheck
// LightScreen PWA API — shared handler for local Deno and Vercel Node (no dependencies, no keys).
// It only reads the built-in public catalog endpoints and Douban/Bilibili rankings.
const sourceData = [{"id":"s01","name":"360资源","url":"http://360zy.com/api.php/provide/vod","site":"http://360zy.com","enabledDefault":true},{"id":"s02","name":"量子资源","url":"http://Izizy.net/api.php/provide/vod","site":"http://Izizy.net","enabledDefault":true},{"id":"s03","name":"急速资源","url":"http://www.jisuzy.com/api.php/provide/vod","site":"http://www.jisuzy.com","enabledDefault":false},{"id":"s04","name":"豪华资源","url":"http://haohuazy.com/api.php/provide/vod","site":"http://haohuazy.com","enabledDefault":false},{"id":"s05","name":"金资源","url":"http://jinyingzy.com/api.php/provide/vod","site":"http://jinyingzy.com","enabledDefault":false},{"id":"s06","name":"非凡资源","url":"http://ffzy5.tv/api.php/provide/vod","site":"http://ffzy5.tv","enabledDefault":true},{"id":"s07","name":"暴风资源","url":"https://apibfzy.com/api.php/provide/vod/","site":"https://apibfzy.com","enabledDefault":true},{"id":"s08","name":"红牛资源","url":"https://www.hongniuzy2.com/api.php/provide/vod/from/hnm3u8/at/xml/","site":"https://www.hongniuzy2.com","enabledDefault":true},{"id":"s09","name":"新浪资源","url":"https://api.xinlangapi.com/xinlangapi.php/provide/vod/from/xlm3u8/at/xml/","site":"https://api.xinlangapi.com","enabledDefault":false},{"id":"s10","name":"ZCOCC资源 HTTPS","url":"https://zy.zcocc.com/api.php/provide/vod/at/xml","site":"https://zy.zcocc.com","enabledDefault":false},{"id":"s11","name":"片库资源","url":"https://pianku.wang/api.php/provide/vod/at/xml","site":"https://pianku.wang","enabledDefault":false},{"id":"s12","name":"360资源备用","url":"http://360.hexh.ink/api.php/provide/vod/at/xml","site":"http://360.hexh.ink","enabledDefault":false},{"id":"s13","name":"淘片资源","url":"https://taopianzy.com/home/cjapi/c4ca4238a0b923820dcc509a6f75849b/vod/xml","site":"https://taopianzy.com","enabledDefault":false},{"id":"s14","name":"BL解析目录","url":"https://bljiex.com/api.php/provide/vod/at/xml","site":"https://bljiex.com","enabledDefault":false},{"id":"s15","name":"看看韩剧","url":"http://www.kkkanju.com/api.php/provide/vod/at/xml","site":"http://www.kkkanju.com","enabledDefault":false},{"id":"s16","name":"韩剧资源","url":"http://www.hanjuzy.com/inc/api.php","site":"http://www.hanjuzy.com","enabledDefault":false},{"id":"s17","name":"黄瓜资源","url":"http://ys.huangguay.com/api.php/provide/vod/at/xml/","site":"http://ys.huangguay.com","enabledDefault":false},{"id":"s18","name":"资源采集","url":"http://www.zycaiji.net:7788/api.php/provide/vod/at/xml/","site":"http://www.zycaiji.net:7788","enabledDefault":false},{"id":"s19","name":"VIPMV资源","url":"http://vipmv.cc/api.php/provide/vod/at/xml/","site":"http://vipmv.cc","enabledDefault":false},{"id":"s20","name":"88资源","url":"http://www.88zyw.net/inc/api.php","site":"http://www.88zyw.net","enabledDefault":false},{"id":"s21","name":"605资源","url":"http://www.605zy.co/inc/api.php","site":"http://www.605zy.co","enabledDefault":false},{"id":"s22","name":"ZCOCC资源 HTTP","url":"http://zy.zcocc.com/api.php/provide/vod/at/xml","site":"http://zy.zcocc.com","enabledDefault":false},{"id":"s23","name":"Appearoo资源","url":"http://api.appearoo.top/api.php/provide/vod/at/xml","site":"http://api.appearoo.top","enabledDefault":false},{"id":"s24","name":"八戒资源","url":"http://cj.bajiecaiji.com/inc/bjm3u8.php","site":"http://cj.bajiecaiji.com","enabledDefault":false},{"id":"s25","name":"天空资源 HTTPS","url":"https://api.tiankongapi.com/api.php/provide/vod/at/xml/from/tkm3u8/","site":"https://api.tiankongapi.com","enabledDefault":true},{"id":"s26","name":"快播资源 M3U8","url":"http://www.kuaibozy.com/api.php/provide/vod/from/kbm3u8/at/xml/","site":"http://www.kuaibozy.com","enabledDefault":true},{"id":"s27","name":"百度资源","url":"https://cj.apibdzy.com/inc/api.php","site":"https://cj.apibdzy.com","enabledDefault":true},{"id":"s28","name":"天空资源 HTTP","url":"http://api.tiankongapi.com/api.php/provide/vod/at/xml","site":"http://api.tiankongapi.com","enabledDefault":false},{"id":"s29","name":"快播资源 XML","url":"http://www.kuaibozy.com/api.php/provide/vod/at/xml","site":"http://www.kuaibozy.com","enabledDefault":false},{"id":"s30","name":"如意资源","url":"https://cj.rycjapi.com/api.php/provide/vod","site":"https://cj.rycjapi.com","enabledDefault":true},{"id":"s31","name":"CK 资源","url":"https://ckzy.me/api.php/provide/vod","site":"https://ckzy.me","enabledDefault":true},{"id":"s32","name":"厂长二号","url":"https://api.changzhang.tv/api.php/provide/vod","site":"https://api.changzhang.tv","enabledDefault":false},{"id":"s33","name":"光速资源","url":"https://api.guangsuapi.com/api.php/provide/vod","site":"https://api.guangsuapi.com","enabledDefault":true},{"id":"s34","name":"U酷资源","url":"https://api.ukuapi88.com/api.php/provide/vod","site":"https://api.ukuapi88.com","enabledDefault":true},{"id":"s35","name":"虎牙资源","url":"https://www.huyaapi.com/api.php/provide/vod","site":"https://www.huyaapi.com","enabledDefault":true},{"id":"s36","name":"速播资源","url":"https://subocaiji.com/api.php/provide/vod","site":"https://subocaiji.com","enabledDefault":false},{"id":"s37","name":"电影天堂","url":"https://caiji.dyttzyapi.com/api.php/provide/vod","site":"https://caiji.dyttzyapi.com","enabledDefault":true},{"id":"s38","name":"最大资源","url":"https://api.zuidapi.com/api.php/provide/vod","site":"https://api.zuidapi.com","enabledDefault":true},{"id":"s39","name":"茅台资源","url":"https://caiji.maotaizy.cc/api.php/provide/vod","site":"https://caiji.maotaizy.cc","enabledDefault":true},{"id":"s40","name":"卧龙资源","url":"https://collect.wolongzyw.com/api.php/provide/vod/","site":"https://collect.wolongzyw.com","enabledDefault":true},{"id":"s41","name":"爱坤资源","url":"https://ikunzyapi.com/api.php/provide/vod","site":"https://ikunzyapi.com","enabledDefault":false},{"id":"s42","name":"猫眼资源","url":"https://api.maoyanapi.top/api.php/provide/vod","site":"https://api.maoyanapi.top","enabledDefault":false},{"id":"s43","name":"飘零资源","url":"https://p2100.net/api.php/provide/vod","site":"https://p2100.net","enabledDefault":false},{"id":"s44","name":"樱花资源","url":"https://m3u8.apiyhzy.com/api.php/provide/vod","site":"https://m3u8.apiyhzy.com","enabledDefault":false},{"id":"s45","name":"天涯影视","url":"https://ty.tyyszy5.com/api.php/provide/vod/","site":"https://ty.tyyszy5.com","enabledDefault":false},{"id":"s46","name":"快车资源","url":"https://caiji.kuaichezy.org/api.php/provide/vod/at/xml/","site":"https://caiji.kuaichezy.org","enabledDefault":false},{"id":"s47","name":"闪电资源","url":"https://xsd.sdzyapi.com/api.php/provide/vod/from/sdm3u8/at/xml/","site":"https://xsd.sdzyapi.com","enabledDefault":true},{"id":"s48","name":"飞速资源","url":"https://www.feisuzyapi.com/api.php/provide/vod/","site":"https://www.feisuzyapi.com","enabledDefault":true},{"id":"s49","name":"黑木耳资源","url":"https://www.heimuer.tv/api.php/provide/vod","site":"https://www.heimuer.tv","enabledDefault":false}];

const SOURCES = sourceData;
const BY_ID = new Map(SOURCES.map((s) => [s.id, s]));
const UA = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
const MAX_SEARCH_SOURCES = 12;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type",
};

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
  });
}

function fail(message, status = 400) {
  return json({ error: message }, status);
}

function clean(value) {
  return String(value ?? "").replace(/^\uFEFF/, "").trim();
}

function norm(value) {
  return clean(value).normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "");
}

function validHttp(value) {
  try {
    const u = new URL(value);
    return (u.protocol === "http:" || u.protocol === "https:") && !!u.hostname;
  } catch {
    return false;
  }
}

function secureUrl(value) {
  let s = clean(value).replace(/\\\//g, "/");
  if (!s) return "";
  if (s.startsWith("//")) s = "https:" + s;
  if (!validHttp(s)) return "";
  return s;
}

function endpoint(base, params) {
  const u = new URL(base);
  const q = new URLSearchParams();
  for (const [k, v] of u.searchParams) {
    if (!["wd", "ac", "pg", "ids"].includes(k.toLowerCase())) q.append(k, v);
  }
  for (const [k, v] of new URLSearchParams(params)) q.append(k, v);
  u.search = q.toString();
  return u.toString();
}

const memory = new Map();
function cacheGet(key) {
  const item = memory.get(key);
  if (!item) return null;
  if (item.until < Date.now()) { memory.delete(key); return null; }
  return item.value;
}
function cacheSet(key, value, seconds) {
  if (memory.size > 250) memory.delete(memory.keys().next().value);
  memory.set(key, { value, until: Date.now() + seconds * 1000 });
  return value;
}

async function fetchText(url, referer = "", timeout = 8000) {
  const res = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(timeout),
    headers: {
      "user-agent": UA,
      "accept": "application/json, application/xml, text/xml, text/html, */*",
      "accept-language": "zh-CN,zh;q=0.9",
      ...(referer ? { referer } : {}),
    },
  });
  if (!res.ok) throw new Error("远端 HTTP " + res.status);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) throw new Error("响应过大");
  let charset = "utf-8";
  const m = (res.headers.get("content-type") || "").match(/charset\s*=\s*["']?([\w-]+)/i);
  if (m) charset = m[1];
  try { return new TextDecoder(charset).decode(buf); }
  catch { return new TextDecoder("utf-8").decode(buf); }
}

function sexagesimalScore(raw) {
  const n = Number.parseFloat(String(raw ?? "").replace("分", ""));
  return Number.isFinite(n) ? n : 0;
}

function categoryOf(text) {
  const t = clean(text);
  if (!t) return "其他";
  if (/动漫|动画/.test(t)) return "动漫";
  if (/综艺/.test(t)) return "综艺";
  if (/纪录|记录/.test(t)) return "纪录";
  if (/少儿|儿童/.test(t)) return "少儿";
  if ((/连续剧|电视剧|短剧/.test(t) || t.endsWith("剧")) && !/喜剧片|剧情片/.test(t)) return "电视剧";
  return "电影";
}

function decodeXml(value) {
  return clean(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, " ");
}

function xmlTag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return m ? decodeXml(m[1]) : "";
}

function tagAttr(block, name) {
  const m = block.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"));
  return m ? decodeXml(m[1]) : "";
}

function addRoute(epMap, label, rawText) {
  let count = 0;
  for (const piece of String(rawText || "").split("#").slice(0, 1000)) {
    const s = piece.trim();
    if (!s) continue;
    let cut = s.indexOf("$");
    let epName = "正片";
    let url = s;
    if (cut > 0) { epName = s.slice(0, cut).trim() || "正片"; url = s.slice(cut + 1).trim(); }
    if (!validHttp(url)) continue;
    let ep = epMap.get(epName);
    if (!ep) { ep = { name: epName, lines: [] }; epMap.set(epName, ep); }
    if (ep.lines.length >= 32 || ep.lines.some((x) => x.url === url)) continue;
    ep.lines.push({ name: clean(label) || `线路 ${ep.lines.length + 1}`, url });
    count++;
  }
  return count;
}

function routesFromJson(row) {
  const epMap = new Map();
  const from = String(row.vod_play_from ?? "").split("$$$");
  const groups = String(row.vod_play_url ?? "").split("$$$");
  for (let i = 0; i < Math.min(32, groups.length); i++) addRoute(epMap, from[i] || "", groups[i]);
  return [...epMap.values()].slice(0, 1000);
}

function routesFromXml(block) {
  const epMap = new Map();
  const dd = block.match(/<dd\b[^>]*>[\s\S]*?<\/dd>/gi) || [];
  for (let i = 0; i < Math.min(32, dd.length); i++) addRoute(epMap, tagAttr(dd[i], "flag") || "", decodeXml(dd[i]));
  return [...epMap.values()].slice(0, 1000);
}

function titleFields(row) {
  const alias = [row.vod_sub, row.vod_en].filter(Boolean).join(" ");
  return {
    title: clean(row.vod_name ?? row.name ?? row.title),
    cast: clean(row.vod_actor ?? row.actor ?? ""),
    director: clean(row.vod_director ?? row.director ?? ""),
    alias,
  };
}

function makeItem(row, source, includeEpisodes = true) {
  const title = clean(row.vod_name ?? row.name ?? row.title);
  const catalogId = clean(row.vod_id ?? row.id ?? "");
  if (!title || !catalogId) return null;
  const category = categoryOf(row.type_name ?? row.type ?? "");
  const poster = secureUrl(row.vod_pic ?? row.vod_pic_thumb ?? row.pic ?? row.cover ?? row.poster);
  const item = {
    key: `${source.id}:${catalogId}`,
    sourceId: source.id,
    sourceName: source.name,
    catalogId,
    title,
    category,
    typeName: clean(row.type_name ?? row.type ?? ""),
    year: clean(row.vod_year ?? row.year ?? ""),
    area: clean(row.vod_area ?? row.area ?? ""),
    poster,
    description: clean(row.vod_content ?? row.vod_blurb ?? row.des ?? row.description ?? "").replace(/\s+/g, " ").slice(0, 3000),
    rating: sexagesimalScore(row.vod_score ?? row.rating ?? row.score ?? 0),
    status: clean(row.vod_remarks ?? row.note ?? row.remarks ?? ""),
    updatedAt: clean(row.vod_time ?? row.last ?? ""),
    cast: clean(row.vod_actor ?? row.actor ?? ""),
    director: clean(row.vod_director ?? row.director ?? ""),
    alias: [row.vod_sub, row.vod_en].filter(Boolean).join(" "),
    episodes: includeEpisodes ? routesFromJson(row) : [],
  };
  return item;
}

function parseVod(body) {
  const s = clean(body);
  const out = [];
  if (s.startsWith("{") || s.startsWith("[")) {
    let root;
    try { root = JSON.parse(s); } catch { throw new Error("片源返回了无效 JSON"); }
    let list = null;
    if (Array.isArray(root)) list = root;
    else {
      if (Array.isArray(root.list)) list = root.list;
      else if (Array.isArray(root.data)) list = root.data;
      else if (root.data && Array.isArray(root.data.list)) list = root.data.list;
    }
    if (!Array.isArray(list)) return out;
    for (const row of list.slice(0, 500)) {
      if (row && typeof row === "object") out.push(row);
    }
    return out;
  }
  if (s.startsWith("<")) {
    const videos = s.match(/<video\b[^>]*>[\s\S]*?<\/video>/gi) || [];
    for (const v of videos.slice(0, 500)) {
      const row = {
        vod_id: xmlTag(v, "id"), vod_name: xmlTag(v, "name"), type_name: xmlTag(v, "type"),
        vod_year: xmlTag(v, "year"), vod_area: xmlTag(v, "area"), vod_pic: xmlTag(v, "pic"),
        vod_content: xmlTag(v, "des"), vod_remarks: xmlTag(v, "note"), vod_score: xmlTag(v, "score"),
        vod_time: xmlTag(v, "last"), vod_actor: xmlTag(v, "actor"), vod_director: xmlTag(v, "director"),
        vod_lang: xmlTag(v, "lang"), vod_play_from: xmlTag(v, "dt"),
      };
      const dd = v.match(/<dd\b[^>]*>[\s\S]*?<\/dd>/gi) || [];
      row._routes = routesFromXml(v);
      row._playGroups = dd.map((d) => decodeXml(d));
      row._flags = dd.map((d) => tagAttr(d, "flag"));
      out.push(row);
    }
    return out;
  }
  return out;
}

// XML rows do not provide a parseable vod_play_url in the generic `makeItem` path.
function normalizeRow(row, source) {
  const item = makeItem(row, source, true);
  if (!item) return null;
  if (row._routes && item.episodes.length === 0) item.episodes = row._routes;
  return item;
}

async function searchSource(source, q) {
  let lastError = "";
  for (const action of ["list", "detail"]) {
    try {
      const url = endpoint(source.url, { ac: action, pg: "1", wd: q });
      const body = await fetchText(url, source.site, 4500);
      const rows = parseVod(body);
      const needle = norm(q);
      const items = [];
      for (const row of rows) {
        const item = normalizeRow(row, source);
        if (!item) continue;
        const hay = norm([item.title, item.cast, item.director, item.alias].join(" "));
        if (needle && !hay.includes(needle)) continue;
        items.push(item);
      }
      if (items.length) return items.slice(0, 120);
      if (rows.length === 0) break;
    } catch (e) { lastError = String(e?.message || e); }
  }
  if (lastError) throw new Error(lastError);
  return [];
}

async function detailSource(source, catalogId) {
  let lastError = "";
  for (const action of ["detail", "videolist"]) {
    try {
      const url = endpoint(source.url, { ac: action, ids: catalogId });
      const body = await fetchText(url, source.site, 9000);
      const rows = parseVod(body);
      for (const row of rows) {
        const item = normalizeRow(row, source);
        if (item && item.catalogId === catalogId) return item;
      }
    } catch (e) { lastError = String(e?.message || e); }
  }
  throw new Error(lastError || "详情接口未返回匹配的剧集");
}

const DOUBAN_TAG = { "电视剧": "热门", "综艺": "综艺", "纪录": "纪录片", "动漫": "动画", "电影": "热门" };
const DOUBAN_TYPES = { "电影": "movie", "电视剧": "tv", "综艺": "tv", "纪录": "movie", "动漫": "movie" };
const BILI_TYPES = { "电影": [2], "电视剧": [5], "综艺": [7], "纪录": [3], "动漫": [2, 5] };

async function doubanRank(category, start) {
  const type = DOUBAN_TYPES[category] || "movie";
  const tag = DOUBAN_TAG[category] || "热门";
  const url = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(tag)}&sort=recommend&page_limit=100&page_start=${start}`;
  const body = await fetchText(url, "https://movie.douban.com/", 10000);
  let root; try { root = JSON.parse(body); } catch { throw new Error("豆瓣热榜响应无效"); }
  const subjects = Array.isArray(root.subjects) ? root.subjects : [];
  const items = [];
  for (let i = 0; i < subjects.length; i++) {
    const s = subjects[i];
    if (!s?.id) continue;
    const rank = start + i + 1;
    items.push({
      key: `rank:douban:${type}:${s.id}`, id: `douban:${type}:${s.id}`, title: clean(s.title),
      poster: secureUrl(s.cover), rating: Number(s.rate) || 0, rank,
      heatText: `豆瓣热门 第 ${rank} 名`, source: "豆瓣", category, rankIndex: rank,
      description: clean(s.episodes_info), sourcePage: s.url || "https://movie.douban.com/",
    });
  }
  return { items, nextStart: subjects.length >= 100 ? start + 100 : null };
}

async function biliRank(category) {
  const out = [];
  const seen = new Set();
  let rank = 0;
  for (const st of BILI_TYPES[category] || [2]) {
    const url = `https://api.bilibili.com/pgc/season/rank/web/list?day=3&season_type=${st}`;
    let body, root;
    try { body = await fetchText(url, "https://www.bilibili.com/", 10000); root = JSON.parse(body); }
    catch { continue; }
    const list = root?.data?.list || root?.data?.result || [];
    for (const s of list.slice(0, 300)) {
      if (!s || seen.has(s.season_id)) continue;
      seen.add(s.season_id);
      rank += 1;
      const rating = Number(String(s.rating || "").replace("分", "")) || 0;
      out.push({
        key: `rank:bilibili:${s.season_id}`, id: `bilibili:${s.season_id}`, title: clean(s.title),
        poster: secureUrl(s.cover), rating, rank, heatText: `B站热榜 第 ${rank} 名`,
        source: "哔哩哔哩", category, rankIndex: rank,
        description: clean(s.desc), sourcePage: s.url || "https://www.bilibili.com/",
      });
    }
  }
  return { items: out.slice(0, 300), nextStart: null };
}

async function handleRank(u) {
  const source = u.searchParams.get("source") || "douban";
  const category = u.searchParams.get("category") || "电影";
  const start = Math.max(0, Math.min(400, Number(u.searchParams.get("start") || 0) | 0));
  if (!["douban", "bilibili"].includes(source)) return fail("未知的榜单来源");
  if (source === "douban" && !["电影", "电视剧", "综艺", "纪录"].includes(category)) return fail("豆瓣榜不支持该分类");
  if (!["电影", "电视剧", "综艺", "纪录", "动漫"].includes(category)) return fail("未知分类");
  const key = `rank:${source}:${category}:${start}`;
  const cached = cacheGet(key);
  if (cached) return json(cached);
  try {
    const data = source === "douban" ? await doubanRank(category, start) : await biliRank(category);
    return json(cacheSet(key, data, 300));
  } catch (e) {
    return json({ error: `热榜加载失败：${String(e?.message || e)}`, items: [] }, 502);
  }
}

async function handleSearch(u) {
  const q = clean(u.searchParams.get("q")).slice(0, 100);
  if (!q) return fail("请输入搜索关键词");
  const ids = (u.searchParams.get("sources") || "").split(",").map((x) => x.trim()).filter((x) => BY_ID.has(x));
  if (!ids.length) return fail("没有可用的片源");
  if (ids.length > MAX_SEARCH_SOURCES) return fail(`一次最多查询 ${MAX_SEARCH_SOURCES} 个片源`);
  const key = `search:${q}:${ids.slice().sort().join(",")}`;
  const cached = cacheGet(key);
  if (cached) return json(cached);
  const result = await Promise.all(ids.map(async (id) => {
    const source = BY_ID.get(id);
    try {
      const items = await searchSource(source, q);
      return { id, name: source.name, ok: true, items };
    } catch (e) {
      return { id, name: source.name, ok: false, items: [], error: String(e?.message || e).slice(0, 200) };
    }
  }));
  const payload = { query: q, items: result.flatMap((r) => r.items), reports: result.map(({ items, ...r }) => ({ ...r, count: items.length })) };
  return json(cacheSet(key, payload, 180));
}

async function handleDetail(u) {
  const source = BY_ID.get(u.searchParams.get("source") || "");
  const id = clean(u.searchParams.get("id") || "");
  if (!source) return fail("未知片源");
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return fail("影片编号无效");
  const key = `detail:${source.id}:${id}`;
  const cached = cacheGet(key);
  if (cached) return json(cached);
  try { return json(cacheSet(key, { item: await detailSource(source, id) }, 300)); }
  catch (e) { return json({ error: String(e?.message || e) }, 502); }
}

async function handleImage(u) {
  const url = u.searchParams.get("url") || "";
  let checked;
  try { checked = new URL(url); } catch { return fail("无效图片地址"); }
  if (!["http:", "https:"].includes(checked.protocol)) return fail("无效图片协议");
  const h = checked.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":")) return fail("不允许的图片主机");
  const key = "image:" + url;
  const cached = cacheGet(key);
  if (cached) return cached.clone();
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "user-agent": UA, "referer": checked.origin + "/" } });
    if (!r.ok) return new Response("image upstream " + r.status, { status: 502, headers: CORS });
    const ct = r.headers.get("content-type") || "application/octet-stream";
    if (!ct.startsWith("image/")) return new Response("not an image", { status: 415, headers: CORS });
    const body = await r.arrayBuffer();
    if (body.byteLength > 8 * 1024 * 1024) return new Response("image too large", { status: 413, headers: CORS });
    const resp = new Response(body, { headers: { "content-type": ct, "cache-control": "public, max-age=86400", ...CORS } });
    cacheSet(key, resp, 3600);
    return resp;
  } catch (e) { return new Response("image fetch failed", { status: 502, headers: CORS }); }
}

export async function handleRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "GET") return fail("Method not allowed", 405);
  const u = new URL(req.url);
  try {
    if (u.pathname === "/health" || u.pathname === "/api/health") return json({ ok: true, sources: SOURCES.length, cache: memory.size });
    if (u.pathname === "/api/rank") return await handleRank(u);
    if (u.pathname === "/api/search") return await handleSearch(u);
    if (u.pathname === "/api/detail") return await handleDetail(u);
    if (u.pathname === "/api/image") return await handleImage(u);
    return fail("Not found", 404);
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
}


// Vercel Node.js Function adapter (single-file bundle: no relative TS imports).
export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers.host || "localhost";
  const url = new URL(req.url, `${proto}://${host}`);
  const request = new Request(url.toString(), { method: req.method, headers: req.headers });
  const response = await handleRequest(request);
  res.statusCode = response.status;
  for (const [key, value] of response.headers) if (value != null) res.setHeader(key, value);
  const body = response.body ? new Uint8Array(await response.arrayBuffer()) : new Uint8Array();
  res.end(body);
}
