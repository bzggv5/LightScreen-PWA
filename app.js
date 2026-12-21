/* 轻幕 PWA — vanilla ES module, no build step. */
const CFG = window.LIGHTSCREEN_CONFIG || {};
const API = String(CFG.apiBase || "").replace(/\/$/, "");
const SRC_KEY = "ls.pwa.sources.v1";
const STORE_KEY = "ls.pwa.store.v1";
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) node.setAttribute(k, "");
    else node.setAttribute(k, String(v));
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const norm = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "");
function fmtClock(total) {
  if (!Number.isFinite(total) || total < 0) total = 0;
  const s = Math.floor(total % 60), m = Math.floor(total / 60 % 60), h = Math.floor(total / 3600);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function safeParse(value, fallback) { try { return JSON.parse(value) ?? fallback; } catch { return fallback; } }
function compact(s, n = 85) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; }
function hasStorage() { try { localStorage.setItem("__ls_t", "1"); localStorage.removeItem("__ls_t"); return true; } catch { return false; } }

function defaultStore() {
  return { favorites: [], history: [], progress: {}, searchHistory: [] };
}
const store = (() => {
  const raw = safeParse(localStorage.getItem(STORE_KEY), null);
  return { ...defaultStore(), ...(raw && typeof raw === "object" ? raw : {}) };
})();
function saveStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { toast("本地存储已满，部分记录可能未保存"); } }

let sources = [];
let state = {
  view: "home", ready: false, sourcesReturn: "home",
  rankSource: "douban", rankCategory: "电影", rankCache: {}, rankNext: {}, rankLoading: false,
  rankError: "", rankVisible: 30, rankEpoch: 0, rankLoadingMore: false,
  query: "", searchResults: [], searchReports: [], searchLoading: false, searchEpoch: 0,
  searchProgress: 0, searchTotal: 0, searchVisible: 50, searchError: "", searchDone: false,
  detailFrom: "search", detailItem: null, detailLoading: false, detailError: "", detailEpoch: 0,
  epIndex: 0, lineIndex: 0, player: null, toastTimer: 0,
};

/* --------------------------- persistence --------------------------- */
function prefsFromSources() {
  const out = {};
  for (const s of sources) out[s.id] = !!s.enabled;
  return out;
}
function saveSourcePrefs() { try { localStorage.setItem(SRC_KEY, JSON.stringify(prefsFromSources())); } catch {} }
function enabledSources() { return sources.filter((s) => s.enabled); }
function progressKey(item, epName) { return norm(item.title) + "::" + String(epName || "正片").trim(); }
function progressFor(item, epName) { return store.progress[progressKey(item, epName)] || null; }
function historyFor(item) { return store.history.find((x) => x.key === item.key) || null; }
function isFavorite(item) { return store.favorites.some((x) => x.key === item.key); }
function upsertHistory(item, epName, lineName) {
  const entry = {
    key: item.key, title: item.title, poster: item.poster || "", sourceId: item.sourceId,
    sourceName: item.sourceName, catalogId: item.catalogId, year: item.year || "",
    category: item.category || "", episodeName: epName || "正片", lineName: lineName || "",
    updatedAt: Date.now(),
  };
  store.history = [entry, ...store.history.filter((x) => x.key !== item.key)].slice(0, 40);
  saveStore();
}
function saveProgress(item, epName, cur, duration) {
  if (!Number.isFinite(cur) || !Number.isFinite(duration) || duration < 8) return;
  store.progress[progressKey(item, epName)] = { seconds: Math.max(0, cur), duration, updatedAt: Date.now() };
  // Avoid unbounded growth while preserving recent progress.
  const keys = Object.keys(store.progress);
  if (keys.length > 200) {
    keys.sort((a, b) => (store.progress[a].updatedAt || 0) - (store.progress[b].updatedAt || 0));
    for (const k of keys.slice(0, keys.length - 200)) delete store.progress[k];
  }
  saveStore();
}
function pushSearchHistory(q) {
  q = q.trim(); if (!q) return;
  store.searchHistory = [q, ...store.searchHistory.filter((x) => x !== q)].slice(0, 12);
  saveStore();
}
function toggleFavorite(item) {
  if (isFavorite(item)) {
    store.favorites = store.favorites.filter((x) => x.key !== item.key);
    toast("已取消收藏");
  } else {
    store.favorites.unshift({
      key: item.key, title: item.title, poster: item.poster || "", sourceId: item.sourceId,
      sourceName: item.sourceName, catalogId: item.catalogId, year: item.year || "",
      category: item.category || "", addedAt: Date.now(),
    });
    toast("已收藏");
  }
  saveStore();
  render();
}

/* --------------------------- utilities --------------------------- */
function toast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}
function posterSrc(url) {
  url = String(url || "").trim();
  if (!url) return "";
  if (url.startsWith("//")) url = "https:" + url;
  if (url.startsWith("http://")) return API + "/api/image?url=" + encodeURIComponent(url);
  return url;
}
function posterImg(item, cls = "poster") {
  const wrap = h("div", { class: cls });
  wrap.append(h("div", { class: "poster-fallback" }, (item.title || "影").slice(0, 1)));
  if (item.poster) {
    const img = h("img", { alt: "", loading: "lazy", decoding: "async", src: posterSrc(item.poster) });
    img.addEventListener("error", () => {
      if (img.dataset.retried) { img.remove(); return; }
      img.dataset.retried = "1";
      if (item.poster.startsWith("https://")) img.src = API + "/api/image?url=" + encodeURIComponent(item.poster);
      else img.remove();
    });
    wrap.prepend(img);
  }
  return wrap;
}
function smallPoster(item) {
  if (!item.poster) return h("div", { class: "result-thumb" });
  return h("img", { class: "result-thumb", alt: "", loading: "lazy", src: posterSrc(item.poster) });
}
function render() {
  const root = document.getElementById("app");
  if (!root) return;
  if (!state.ready) return;
  const active = state.view === "detail" ? state.detailFrom : state.view;
  root.replaceChildren(h("div", { class: "shell" },
    renderTopbar(active),
    h("main", { class: "main" }, renderView()),
    footer(),
  ));
  if (state.view === "player") mountPlayer();
}
function renderTopbar(active) {
  const mk = (key, label) => h("button", { class: "tab" + (active === key ? " active" : ""), onclick: () => go(key) }, label);
  return h("header", { class: "topbar" },
    h("button", { class: "brand", "aria-label": "返回首页", onclick: () => go("home") }, "轻幕", h("small", {}, "WEB")),
    h("nav", { class: "tabs", "aria-label": "主导航" }, mk("home", "首页"), mk("search", "搜索"), mk("mine", "我的")),
  );
}
function footer() {
  return h("footer", { class: "site-foot" },
    "轻幕 PWA · 不提供视频内容，只聚合公开榜单和用户自行启用的片源目录。请仅访问和播放你有权观看的内容。",
    h("br"),
    "此网页版与原 iOS App 数据互相独立；网页版不支持原生离线下载、直播、投屏等原生功能。",
  );
}
function go(view) {
  state.view = view;
  if (view === "home") ensureRank();
  else { render(); window.scrollTo(0, 0); }
}

/* --------------------------- HTTP --------------------------- */
async function api(path) {
  const r = await fetch(API + path, { headers: { "accept": "application/json" } });
  let data;
  try { data = await r.json(); } catch { throw new Error("服务器返回了非 JSON 响应"); }
  if (!r.ok) throw new Error(data?.error || `请求失败（HTTP ${r.status}）`);
  return data;
}
const RANK_CATS = {
  douban: ["电影", "电视剧", "综艺", "纪录"],
  bilibili: ["电影", "电视剧", "综艺", "纪录", "动漫"],
};
const RANK_NAME = { douban: "豆瓣热榜", bilibili: "哔哩哔哩热榜" };
const rankKey = () => state.rankSource + "|" + state.rankCategory;
function ensureRank() {
  if (!state.rankCache[rankKey()] && !state.rankLoading) loadRank(false);
  else { render(); if (state.view === "home") window.scrollTo(0, 0); }
}
async function loadRank(force) {
  const key = rankKey();
  if (!force && state.rankCache[key]) { state.rankVisible = 30; render(); return; }
  const epoch = ++state.rankEpoch;
  state.rankLoading = true; state.rankError = ""; state.rankVisible = 30;
  render();
  try {
    const data = await api(`/api/rank?source=${state.rankSource}&category=${encodeURIComponent(state.rankCategory)}&start=0`);
    if (epoch !== state.rankEpoch) return;
    state.rankCache[key] = data.items || [];
    state.rankNext[key] = data.nextStart ?? null;
  } catch (e) {
    if (epoch !== state.rankEpoch) return;
    state.rankError = String(e.message || e);
  } finally {
    if (epoch === state.rankEpoch) { state.rankLoading = false; if (state.view === "home") render(); }
  }
}
async function loadMoreRank() {
  const key = rankKey();
  const next = state.rankNext[key];
  if (next == null || state.rankLoadingMore) return;
  state.rankLoadingMore = true; render();
  try {
    const data = await api(`/api/rank?source=${state.rankSource}&category=${encodeURIComponent(state.rankCategory)}&start=${next}`);
    const existing = state.rankCache[key] || [];
    const seen = new Set(existing.map((x) => x.id));
    for (const it of data.items || []) if (!seen.has(it.id)) existing.push(it);
    state.rankCache[key] = existing;
    state.rankNext[key] = data.nextStart ?? null;
  } catch (e) { toast("加载更多榜单失败：" + e.message); }
  state.rankLoadingMore = false; if (state.view === "home") render();
}

/* --------------------------- home --------------------------- */
function renderHome() {
  const key = rankKey();
  const items = state.rankCache[key] || [];
  const cats = RANK_CATS[state.rankSource] || RANK_CATS.douban;
  const hero = h("div", { class: "hero" },
    h("p", { class: "eyebrow" }, "DOMESTIC CHART"),
    h("h1", {}, "国内热榜"),
    h("p", { class: "sub" }, "豆瓣与哔哩哔哩榜单分开显示、海报平铺浏览。点条目后在已启用的片源中搜索同名影片。"),
    h("div", { class: "chips", "aria-label": "热榜来源" },
      ...Object.entries(RANK_NAME).map(([k, label]) => h("button", {
        class: "chip" + (state.rankSource === k ? " active" : ""),
        onclick: () => { state.rankSource = k; state.rankVisible = 30; if (!RANK_CATS[k].includes(state.rankCategory)) state.rankCategory = "电影"; loadRank(); },
      }, label)),
    ),
    h("div", { class: "chips", "aria-label": "热榜分类" },
      ...cats.map((c) => h("button", {
        class: "chip" + (state.rankCategory === c ? " active" : ""),
        onclick: () => { state.rankCategory = c; state.rankVisible = 30; loadRank(); },
      }, c)),
    ),
  );
  const toolbar = h("div", { class: "toolbar" },
    h("div", {},
      h("h2", {}, `${RANK_NAME[state.rankSource]} · ${state.rankCategory}`),
      h("div", { class: "small muted" }, "榜单只表示热度，不代表有可播片源"),
    ),
    h("div", { class: "row" },
      h("button", { class: "btn", onclick: () => loadRank(true) }, "刷新"),
      h("button", { class: "btn", onclick: () => openSources("home") }, "片源管理"),
    ),
  );
  let body;
  if (state.rankLoading) body = h("div", { class: "loading-state" }, h("span", { class: "spinner" }), "正在读取热榜…");
  else if (state.rankError) body = h("div", { class: "empty-state" }, h("div", {}, state.rankError), h("button", { class: "btn", style: { marginTop: "13px" }, onclick: () => loadRank(true) }, "重试"));
  else if (!items.length) body = h("div", { class: "empty-state" }, "这个分类暂无榜单数据。");
  else {
    const show = items.slice(0, state.rankVisible);
    const grid = h("div", { class: "grid", "aria-label": "热榜海报" },
      ...show.map((it) => h("button", { class: "poster-card", "aria-label": it.title, onclick: () => rankSearch(it.title) },
        (() => { const p = posterImg(it); p.append(h("span", { class: "badge" }, `#${it.rank || ""}`)); if (it.rating > 0) p.append(h("span", { class: "score" }, Number(it.rating).toFixed(1))); return p; })(),
        h("span", { class: "card-title" }, it.title),
        h("span", { class: "card-meta" }, (it.category || "") + (it.rating > 0 ? ` · ${Number(it.rating).toFixed(1)} 分` : "")),
      )),
    );
    const more = [];
    if (show.length < items.length) more.push(h("button", { class: "btn", onclick: () => { state.rankVisible += 30; render(); } }, `显示更多海报（${show.length}/${items.length}）`));
    if (state.rankNext[key] != null) more.push(h("button", { class: "btn", disabled: state.rankLoadingMore, onclick: loadMoreRank }, state.rankLoadingMore ? "加载中…" : "加载更多榜单"));
    body = h("div", {}, grid, more.length ? h("div", { class: "row", style: { marginTop: "20px" } }, ...more) : null);
  }
  return h("section", { class: "view" }, hero, toolbar, body);
}
function rankSearch(title) {
  state.query = title;
  state.view = "search";
  doSearch(title);
}

/* --------------------------- search --------------------------- */
function renderSearch() {
  const input = h("input", { id: "searchInput", type: "search", placeholder: "搜索片名、演员、导演", value: state.query, autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "search" });
  const form = h("form", { class: "search-box", role: "search", onsubmit: (e) => { e.preventDefault(); doSearch(input.value); } }, input, h("button", { class: "btn accent", type: "submit", disabled: !enabledSources().length }, "搜索"));
  const head = h("div", { class: "masthead" }, h("div", {}, h("p", { class: "eyebrow" }, "MULTI SOURCE"), h("h1", {}, "跨片源搜索")),
    h("button", { class: "btn", onclick: () => openSources("search") }, `片源 ${enabledSources().length}/${sources.length}`));
  const top = [head, form, h("div", { class: "statusline" }, `已启用 ${enabledSources().length} / ${sources.length} 个片源。多个片源会并行查询，结果会逐步出现。`),
    h("button", { class: "btn ghost small", onclick: () => openSources("search") }, "管理片源")];
  if (!state.query && !state.searchResults.length) {
    top.push(h("div", { class: "empty-state" }, "输入片名开始搜索。也可以点首页热榜海报，自动用片名搜索。"));
    if (store.searchHistory.length) {
      top.push(h("div", { class: "chips" }, ...store.searchHistory.map((q) => h("button", { class: "chip", onclick: () => { state.query = q; doSearch(q); } }, q))));
    }
    return h("section", { class: "view" }, top);
  }
  if (state.searchLoading || (state.searchTotal && state.searchProgress < state.searchTotal)) {
    const pct = state.searchTotal ? Math.round(state.searchProgress / state.searchTotal * 100) : 0;
    top.push(h("div", { class: "statusline" }, h("span", { class: "spinner" }), `正在查询 ${state.searchProgress} / ${state.searchTotal} 个片源，已找到 ${state.searchResults.length} 条结果`));
    top.push(h("div", { class: "progress" }, h("span", { style: { width: pct + "%" } })));
  } else if (state.searchDone) {
    top.push(h("div", { class: "statusline" }, `已查询 ${state.searchProgress} 个片源，找到 ${state.searchResults.length} 条相关结果`));
  }
  if (state.searchError) top.push(h("div", { class: "empty-state" }, state.searchError));
  if (state.searchDone && !state.searchLoading && !state.searchResults.length) {
    top.push(h("div", { class: "empty-state" }, h("div", {}, "没有找到匹配结果。"), h("div", { class: "small" }, "可以换一个片名、减少关键词，或在片源管理里启用更多片源。"), h("div", { class: "chips", style: { justifyContent: "center" } }, ...store.searchHistory.slice(0, 5).map((q) => h("button", { class: "chip", onclick: () => { state.query = q; doSearch(q); } }, q)))));
  }
  if (state.searchResults.length) {
    const list = h("div", { class: "result-list" });
    for (const item of state.searchResults.slice(0, state.searchVisible)) {
      list.append(h("button", { class: "result-row", onclick: () => openDetail(item, "search") },
        smallPoster(item),
        h("div", { class: "result-body" },
          h("div", { class: "result-title" }, item.title),
          h("div", { class: "result-info" }, [item.year, item.category, item.sourceName].filter(Boolean).join(" · ")),
          h("div", { class: "result-info" }, compact(item.typeName || item.alias || "", 46)),
        ),
        h("div", { class: "result-side" }, h("div", {}, "查看"), h("div", { style: { marginTop: "5px" } }, "详情 →")),
      ));
    }
    top.push(list);
    if (state.searchResults.length > state.searchVisible) {
      top.push(h("div", { class: "row", style: { marginTop: "15px" } }, h("button", { class: "btn", onclick: () => { state.searchVisible += 50; render(); } }, `显示更多（${state.searchVisible}/${state.searchResults.length}）`)));
    }
  }
  if (state.searchReports.length) {
    top.push(h("details", { style: { marginTop: "19px" } },
      h("summary", {}, `片源响应详情（成功 ${state.searchReports.filter((r) => r.ok).length} / ${state.searchReports.length}）`),
      ...state.searchReports.map((r) => h("div", {}, `${r.ok ? "✓" : "×"} ${r.name || r.id || ""} · ${r.ok ? `${r.count} 条` : (r.error || "无结果")}`)),
    ));
  }
  return h("section", { class: "view" }, top);
}
function sortSearchResults() {
  const q = norm(state.query);
  const score = (it) => {
    const t = norm(it.title);
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (t.includes(q)) return 2;
    return 3;
  };
  state.searchResults.sort((a, b) => score(a) - score(b) || String(a.title).localeCompare(String(b.title), "zh-Hans-CN") || String(a.sourceName).localeCompare(String(b.sourceName), "zh-Hans-CN"));
}
async function doSearch(rawQuery) {
  const q = String(rawQuery || "").trim().slice(0, 100);
  if (!q) { toast("请输入搜索关键词"); return; }
  state.view = "search"; state.query = q; state.searchEpoch++;
  const epoch = state.searchEpoch;
  state.searchResults = []; state.searchReports = []; state.searchError = "";
  state.searchProgress = 0; state.searchTotal = 0; state.searchVisible = 50; state.searchDone = false;
  pushSearchHistory(q);
  const ids = enabledSources().map((s) => s.id);
  if (!ids.length) { state.searchError = "没有启用的片源，请先在片源管理里启用。"; state.searchDone = true; render(); return; }
  state.searchLoading = true; state.searchTotal = ids.length;
  render(); window.scrollTo(0, 0);
  const seen = new Set();
  const BATCH = 10;
  // Launch every batch at once: slow/failed sources no longer hold up later batches.
  const batches = [];
  for (let i = 0; i < ids.length; i += BATCH) batches.push(ids.slice(i, i + BATCH));
  await Promise.all(batches.map(async (batch) => {
    if (epoch !== state.searchEpoch) return;
    try {
      const data = await api(`/api/search?q=${encodeURIComponent(q)}&sources=${encodeURIComponent(batch.join(","))}`);
      if (epoch !== state.searchEpoch) return;
      for (const item of data.items || []) {
        if (!item || !item.key || seen.has(item.key)) continue;
        seen.add(item.key); state.searchResults.push(item);
      }
      if (data.reports) state.searchReports.push(...data.reports);
    } catch (e) {
      if (epoch !== state.searchEpoch) return;
      for (const id of batch) {
        const s = sources.find((x) => x.id === id);
        state.searchReports.push({ id, name: s?.name || id, ok: false, count: 0, error: String(e.message || e).slice(0, 120) });
      }
    }
    state.searchProgress = Math.min(state.searchTotal, state.searchProgress + batch.length);
    sortSearchResults();
    if (epoch === state.searchEpoch && state.view === "search") render();
  }));
  if (epoch !== state.searchEpoch) return;
  if (epoch !== state.searchEpoch) return;
  state.searchLoading = false; state.searchDone = true;
  if (state.view === "search") render();
  else updateSearchBadge();
}
function updateSearchBadge() {}
function openSources(from) { state.sourcesReturn = from; state.view = "sources"; render(); window.scrollTo(0, 0); }

/* --------------------------- detail --------------------------- */
function detailItemWithHistory(item) {
  if (!item.episodes?.length) return;
  const hist = historyFor(item);
  if (hist) {
    const ix = item.episodes.findIndex((e) => e.name === hist.episodeName);
    if (ix >= 0) {
      state.epIndex = ix;
      const li = item.episodes[ix].lines.findIndex((l) => l.name === hist.lineName);
      state.lineIndex = li >= 0 ? li : 0;
    }
  }
}
async function openDetail(item, from) {
  state.view = "detail"; state.detailFrom = from || state.view;
  state.detailItem = { ...item }; state.detailError = ""; state.detailLoading = !item.episodes?.length;
  state.epIndex = 0; state.lineIndex = 0; state.detailEpoch++;
  const epoch = state.detailEpoch;
  if (!state.detailLoading) detailItemWithHistory(state.detailItem);
  render(); window.scrollTo(0, 0);
  if (!state.detailLoading) return;
  try {
    const data = await api(`/api/detail?source=${encodeURIComponent(item.sourceId)}&id=${encodeURIComponent(item.catalogId)}`);
    if (epoch !== state.detailEpoch) return;
    state.detailItem = { ...item, ...data.item };
    if (!state.detailItem.episodes?.length) state.detailError = "该片源详情没有返回可播放的 HTTP(S) 线路。";
    detailItemWithHistory(state.detailItem);
  } catch (e) {
    if (epoch !== state.detailEpoch) return;
    state.detailError = String(e.message || e);
  }
  state.detailLoading = false; if (state.view === "detail") render();
}
function renderDetail() {
  const it = state.detailItem;
  const back = h("button", { class: "back-btn", onclick: () => { state.view = state.detailFrom; if (state.view === "home") ensureRank(); else render(); } }, "← 返回");
  if (!it) return h("section", { class: "view" }, back);
  const meta = [it.year, it.area, it.category, it.sourceName].filter(Boolean).join(" · ");
  const head = h("div", { class: "detail-head" },
    it.poster ? h("img", { class: "detail-poster", alt: "", src: posterSrc(it.poster) }) : h("div", { class: "detail-poster" }),
    h("div", { class: "detail-info" },
      h("p", { class: "eyebrow" }, "FILM DETAILS"),
      h("h1", {}, it.title),
      h("div", { class: "detail-meta" }, meta),
      h("div", { class: "detail-meta" }, [it.rating > 0 ? `${it.rating} 分` : "", it.status, it.typeName].filter(Boolean).join(" · ")),
      h("p", { class: "detail-desc" }, it.description || "暂无简介"),
      h("div", { class: "detail-actions" },
        h("button", { class: "btn" + (isFavorite(it) ? " accent" : ""), onclick: () => toggleFavorite(it) }, isFavorite(it) ? "★ 已收藏" : "☆ 收藏"),
        h("a", { class: "btn ghost", href: it.sourcePage || `https://${it.sourceId}`, target: "_blank", rel: "noopener noreferrer" }, "来源页 ↗"),
      ),
    ),
  );
  let body;
  if (state.detailLoading) body = h("div", { class: "loading-state" }, h("span", { class: "spinner" }), "正在加载剧集和线路…");
  else if (state.detailError || !it.episodes?.length) body = h("div", { class: "empty-state" }, state.detailError || "还没有可播放剧集。");
  else {
    const ep = it.episodes[Math.min(state.epIndex, it.episodes.length - 1)];
    state.epIndex = Math.min(state.epIndex, it.episodes.length - 1);
    state.lineIndex = Math.min(state.lineIndex, Math.max(0, ep.lines.length - 1));
    const lines = ep.lines || [];
    const saved = progressFor(it, ep.name);
    const epGrid = h("div", { class: "episode-grid", "aria-label": "剧集" },
      ...it.episodes.slice(0, 300).map((e, i) => h("button", { class: "episode-btn" + (i === state.epIndex ? " active" : ""), onclick: () => { state.epIndex = i; state.lineIndex = 0; render(); } }, e.name)),
    );
    const select = h("select", { id: "lineSelect", "aria-label": "播放线路" }, ...lines.map((l, i) => h("option", { value: i }, `${i + 1}. ${l.name}`)));
    select.value = String(state.lineIndex);
    select.addEventListener("change", () => { state.lineIndex = Number(select.value); render(); });
    const playLabel = saved?.seconds > 3 ? `▶ 继续播放 · ${ep.name} · ${fmtClock(saved.seconds)}` : (it.episodes.length > 1 ? `▶ 播放 · ${ep.name}` : "▶ 播放");
    body = h("div", { class: "stack" },
      h("div", { class: "panel" },
        h("div", { class: "row between" }, h("h2", { style: { margin: 0 } }, "选集"), h("span", { class: "small muted" }, `${it.episodes.length} 集`)),
        epGrid,
        lines.length ? h("div", { class: "field" }, h("span", {}, `线路（当前 ${state.lineIndex + 1}/${lines.length}）`), select) : null,
        lines.length ? h("div", { class: "row", style: { marginTop: "16px" } }, h("button", { class: "btn accent", onclick: () => startPlaying() }, playLabel)) : h("div", { class: "empty-state" }, "这一集没有可用线路。"),
      ),
      h("div", { class: "notice" }, "播放由浏览器原生 video 完成，HLS（.m3u8）依赖 Safari；如线路失效可换源或换片源。请仅播放你有权观看的内容。"),
    );
  }
  return h("section", { class: "view" }, h("div", { class: "masthead" }, back, h("button", { class: "btn", onclick: () => { state.detailFrom = "mine"; state.view = "mine"; render(); } }, "我的")), head, body);
}

/* --------------------------- player --------------------------- */
let playerCleanup = null;
function startPlaying(epIndex = state.epIndex, lineIndex = state.lineIndex) {
  const it = state.detailItem;
  if (!it?.episodes?.length) return;
  const ep = it.episodes[Math.max(0, Math.min(epIndex, it.episodes.length - 1))];
  const line = ep.lines?.[Math.max(0, Math.min(lineIndex, (ep.lines?.length || 1) - 1))];
  if (!line) { toast("没有可播放线路"); return; }
  state.epIndex = epIndex; state.lineIndex = lineIndex;
  state.view = "player";
  state.player = { item: it, epName: ep.name, lineName: line.name, url: line.url, subUrl: null };
  upsertHistory(it, ep.name, line.name);
  render(); window.scrollTo(0, 0);
}
function renderPlayer() {
  const p = state.player;
  if (!p) return h("div", { class: "empty-state" }, "没有正在播放的影片。");
  const it = p.item, ep = it.episodes[state.epIndex], lines = ep?.lines || [];
  const lineSelect = h("select", { id: "playerLineSelect", "aria-label": "播放线路" }, ...lines.map((l, i) => h("option", { value: i }, `${i + 1}. ${l.name}`)));
  lineSelect.value = String(state.lineIndex);
  lineSelect.addEventListener("change", () => { state.lineIndex = Number(lineSelect.value); state.player = { ...p, lineName: lines[state.lineIndex].name, url: lines[state.lineIndex].url }; upsertHistory(it, p.epName, state.player.lineName); render(); });
  const canPrev = state.epIndex > 0, canNext = state.epIndex + 1 < it.episodes.length;
  const subInput = h("input", { type: "file", accept: ".srt,.vtt,text/vtt,application/x-subrip", onchange: handleSubtitleFile });
  return h("section", { class: "view" },
    h("div", { class: "masthead" },
      h("div", {}, h("p", { class: "eyebrow" }, "NOW PLAYING"), h("h1", {}, it.title), h("div", { class: "detail-meta" }, `${p.epName} · 线路 ${state.lineIndex + 1}/${lines.length}`)),
      h("button", { class: "btn", onclick: () => { state.view = "detail"; render(); } }, "← 详情"),
    ),
    h("div", { class: "player-wrap" },
      h("video", { id: "video", controls: true, playsinline: true, "webkit-playsinline": "", preload: "metadata", poster: posterSrc(it.poster), "aria-label": `${it.title} ${p.epName}` }),
      h("div", { class: "player-status", id: "playerStatus" }, "正在连接线路…"),
      h("div", { class: "player-controls" },
        h("button", { class: "btn", disabled: !canPrev, onclick: () => startPlaying(state.epIndex - 1, 0) }, "上一集"),
        h("button", { class: "btn", disabled: !canNext, onclick: () => startPlaying(state.epIndex + 1, 0) }, "下一集"),
        lineSelect,
      ),
      h("div", { class: "player-controls", style: { paddingTop: 0 } },
        h("label", { class: "btn file-label" }, "导入 SRT / VTT 字幕", subInput),
        h("button", { class: "btn ghost", id: "removeSubBtn", onclick: removeSubtitle }, "关闭字幕"),
      ),
    ),
    h("div", { class: "notice", style: { marginTop: "15px" } }, "如果视频无法开始，可能是该线路并非 HLS/MP4，或存在防盗链/地区限制；可以换线路或换片源。字幕以浏览器原生字幕轨呈现，进入系统全屏后同样可用。"),
  );
}
function setPlayerStatus(text) { const n = document.getElementById("playerStatus"); if (n) n.textContent = text; }
function subtitleStorageKey() {
  const p = state.player; return p ? "ls.pwa.sub." + progressKey(p.item, p.epName) : "";
}
function applySubtitleTrack(vttText) {
  const v = document.getElementById("video");
  if (!v) return false;
  const old = v.querySelector("track"); if (old) old.remove();
  if (!vttText) return false;
  const blob = new Blob([vttText], { type: "text/vtt" });
  const url = URL.createObjectURL(blob);
  const tr = document.createElement("track");
  tr.kind = "subtitles"; tr.label = "本地字幕"; tr.srclang = "zh"; tr.default = true; tr.src = url;
  v.append(tr);
  try { v.textTracks[0].mode = "showing"; } catch {}
  setTimeout(() => { try { if (v.textTracks[0]) v.textTracks[0].mode = "showing"; } catch {} }, 150);
  if (state.player.subUrl) URL.revokeObjectURL(state.player.subUrl);
  state.player.subUrl = url;
  return true;
}
function removeSubtitle() {
  const v = document.getElementById("video");
  if (v) { const tr = v.querySelector("track"); if (tr) tr.remove(); }
  try { localStorage.removeItem(subtitleStorageKey()); } catch {}
  if (state.player?.subUrl) { URL.revokeObjectURL(state.player.subUrl); state.player.subUrl = null; }
  toast("已关闭字幕");
}
function mountPlayer() {
  if (playerCleanup) { try { playerCleanup(); } catch {} playerCleanup = null; }
  const p = state.player, v = document.getElementById("video"), it = p.item, ep = it.episodes[state.epIndex];
  if (!v) return;
  v.src = p.url;
  setPlayerStatus("正在连接线路…");
  const saveNow = () => { if (Number.isFinite(v.currentTime) && v.currentTime > 0) saveProgress(it, p.epName, v.currentTime, v.duration); };
  let lastSave = 0;
  const onMeta = () => {
    const saved = progressFor(it, p.epName);
    if (saved && saved.seconds > 3 && saved.seconds < v.duration - 5) {
      try { v.currentTime = saved.seconds; setPlayerStatus(`已恢复到 ${fmtClock(saved.seconds)} / ${fmtClock(v.duration)}`); }
      catch { setPlayerStatus("字幕/进度恢复失败，将从开头播放"); }
    } else setPlayerStatus(`线路已就绪 · ${fmtClock(v.duration)}`);
  };
  const onTime = () => { if (Date.now() - lastSave > 4000) { lastSave = Date.now(); saveNow(); } };
  const onError = () => {
    const code = v.error ? v.error.code : 0;
    const msg = code === 4 ? "浏览器不支持这种视频格式或线路。" : code === 2 ? "视频网络中断或线路拒绝访问。" : code === 3 ? "视频解码失败。" : "线路加载失败。";
    setPlayerStatus("播放失败：" + msg + " 可以试试切换线路或返回换片源。");
  };
  const onPlaying = () => setPlayerStatus("正在播放 · " + p.epName);
  const onPaused = () => { saveNow(); setPlayerStatus("已暂停 · 播放进度已保存"); };
  const onEnded = () => { saveNow(); setPlayerStatus("播放结束"); };
  const onHide = () => saveNow();
  v.addEventListener("loadedmetadata", onMeta);
  v.addEventListener("timeupdate", onTime);
  v.addEventListener("error", onError);
  v.addEventListener("playing", onPlaying);
  v.addEventListener("pause", onPaused);
  v.addEventListener("ended", onEnded);
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);
  playerCleanup = () => {
    saveNow();
    v.removeEventListener("loadedmetadata", onMeta); v.removeEventListener("timeupdate", onTime);
    v.removeEventListener("error", onError); v.removeEventListener("playing", onPlaying);
    v.removeEventListener("pause", onPaused); v.removeEventListener("ended", onEnded);
    document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide);
    v.removeAttribute("src"); v.load();
  };
  const started = v.play();
  if (started && typeof started.catch === "function") started.catch(() => setPlayerStatus("线路已加载，点视频上的播放按钮开始播放。"));
  const savedVtt = (() => { try { return localStorage.getItem(subtitleStorageKey()); } catch { return null; } })();
  if (savedVtt) applySubtitleTrack(savedVtt);
}
function handleSubtitleFile(ev) {
  const f = ev.target.files?.[0]; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { toast("字幕文件不能超过 2 MB"); return; }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result || "");
      const vtt = toVtt(text, f.name);
      if (!vtt) throw new Error("没有识别到字幕时间轴");
      applySubtitleTrack(vtt);
      try { localStorage.setItem(subtitleStorageKey(), vtt); } catch { toast("字幕已加载，但本地存储空间不足，下次需重新导入"); }
      toast("字幕已加载：" + f.name);
    } catch (e) { toast("字幕解析失败：" + e.message); }
  };
  reader.readAsText(f, "utf-8");
}

/* --------------------------- SRT / VTT parser --------------------------- */
function srtTimeToVtt(t) { return t.trim().replace(/,/g, "."); }
function normalizeCueText(lines) {
  return lines.map((l) => l.replace(/<[^>]+>/g, "").trim()).join("\n");
}
function toVtt(text, filename = "") {
  text = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!text) return "";
  const isWebVtt = /^WEBVTT(?:\s|$)/i.test(text);
  const blocks = text.split(/\n{2,}/);
  const cues = [];
  for (const rawBlock of blocks) {
    const block = rawBlock.trim(); if (!block) continue;
    if (/^WEBVTT/i.test(block) || /^NOTE(?:\s|$)/i.test(block) || /^STYLE(?:\s|$)/i.test(block)) continue;
    let lines = block.split("\n");
    let timing = lines.findIndex((l) => /-->/.test(l));
    if (timing < 0) continue;
    const orig = lines[timing].trim();
    const parts = orig.split(/\s+-->\s+/);
    if (parts.length < 2) continue;
    const start = srtTimeToVtt(parts[0]);
    const end = srtTimeToVtt(parts[1]).split(/\s+/)[0];
    const settings = parts[1].split(/\s+/).slice(1).join(" ");
    if (!/^\d{2}:\d{2}:\d{2}\.\d{3}$/.test(start) || !/^\d{2}:\d{2}:\d{2}\.\d{3}$/.test(end)) continue;
    const textLines = lines.slice(timing + 1).filter((l) => l.trim());
    if (!textLines.length) continue;
    cues.push(`${start} --> ${end}${settings ? " " + settings : ""}\n${normalizeCueText(textLines)}`);
  }
  return cues.length ? "WEBVTT\n\n" + cues.join("\n\n") + "\n" : "";
}
window.__lightscreenTest = { toVtt, norm, fmtClock };

/* --------------------------- mine --------------------------- */
function renderMine() {
  const head = h("div", { class: "masthead" }, h("div", {}, h("p", { class: "eyebrow" }, "LIBRARY"), h("h1", {}, "我的")));
  const stats = h("div", { class: "stat-grid" },
    h("div", { class: "stat" }, h("b", {}, String(store.favorites.length)), h("span", {}, "收藏")),
    h("div", { class: "stat" }, h("b", {}, String(store.history.length)), h("span", {}, "观看历史")),
    h("div", { class: "stat" }, h("b", {}, String(enabledSources().length)), h("span", {}, "已启用片源")),
  );
  const actions = h("div", { class: "row", style: { marginBottom: "22px" } },
    h("button", { class: "btn accent", onclick: () => openSources("mine") }, "片源管理"),
    h("button", { class: "btn", onclick: () => go("home") }, "去热榜"),
    h("button", { class: "btn", onclick: () => go("search") }, "去搜索"),
  );
  const favSec = h("section", {}, h("h2", {}, "我的收藏"), store.favorites.length ? h("div", { class: "grid" },
    ...store.favorites.map((it) => h("button", { class: "poster-card", onclick: () => openDetail(it, "mine") },
      posterImg(it), h("span", { class: "card-title" }, it.title), h("span", { class: "card-meta" }, it.sourceName || it.category || "")
    ))
  ) : h("div", { class: "empty-state" }, "还没有收藏。打开影片详情后可以点“收藏”。"));
  const histSec = h("section", { style: { marginTop: "25px" } }, h("h2", {}, "观看历史"),
    store.history.length ? h("div", {}, ...store.history.slice(0, 20).map((it) => {
      const pr = store.progress[progressKey(it, it.episodeName)];
      return h("button", { class: "history-row", onclick: () => openDetail({ ...it, episodes: [] }, "mine") },
        h("div", { class: "t" }, it.title, h("div", { class: "m" }, `${it.episodeName || "正片"} · ${it.sourceName || ""}${pr ? " · " + fmtClock(pr.seconds) : ""}`)),
        h("span", { class: "small muted" }, "继续 →"),
      );
    })) : h("div", { class: "empty-state" }, "还没有观看记录。"),
  );
  const install = h("div", { class: "notice", style: { marginTop: "25px" } },
    h("strong", {}, "安装到 iPad 主屏幕："), "在 Safari 打开本页 → 分享按钮 → “添加到主屏幕”。添加后从桌面“轻幕”图标进入，就是独立全屏的 PWA，不再需要电脑签名。",
    h("br"), "注意：PWA 与 iOS App 的收藏/进度不互通；这是浏览器原生存储。",
  );
  return h("section", { class: "view" }, head, stats, actions, favSec, histSec, install);
}

/* --------------------------- sources --------------------------- */
function renderSources() {
  const enabledCount = enabledSources().length;
  const list = h("div", { class: "source-scroll" });
  for (const s of sources) {
    const cb = h("input", { type: "checkbox", "aria-label": `启用 ${s.name}`, checked: s.enabled, onchange: (e) => { s.enabled = e.target.checked; saveSourcePrefs(); updateCount(); } });
    list.append(h("label", { class: "source-row" }, cb,
      h("div", {}, h("div", { class: "name" }, s.name), h("div", { class: "url" }, s.url)),
    ));
  }
  const countNode = h("div", { class: "statusline" }, `已启用 ${enabledCount} / ${sources.length} 个片源。启用的片源会参与搜索；数量越多速度越慢。`);
  function updateCount() { const c = enabledSources().length; countNode.textContent = `已启用 ${c} / ${sources.length} 个片源。启用的片源会参与搜索；数量越多速度越慢。`; }
  const setAll = (v) => { for (const s of sources) s.enabled = v; saveSourcePrefs(); render(); };
  const reset = () => { for (const s of sources) s.enabled = !!s.enabledDefault; saveSourcePrefs(); render(); };
  return h("section", { class: "view" },
    h("div", { class: "masthead" },
      h("div", {}, h("p", { class: "eyebrow" }, "SOURCES"), h("h1", {}, "片源管理"), h("div", { class: "muted small" }, "内置片源来自 Android 1.3.4，共 " + sources.length + " 个。")),
      h("button", { class: "btn", onclick: () => { state.view = state.sourcesReturn || "home"; if (state.view === "home") ensureRank(); else render(); } }, "← 返回"),
    ),
    h("div", { class: "row", style: { marginBottom: "12px" } },
      h("button", { class: "btn", onclick: () => setAll(true) }, "全选"),
      h("button", { class: "btn", onclick: () => setAll(false) }, "全部关闭"),
      h("button", { class: "btn ghost", onclick: reset }, "恢复默认"),
    ),
    countNode,
    list,
    h("div", { class: "notice", style: { marginTop: "14px" } }, "PWA 版暂不支持添加自定义片源：浏览器跨域限制下，自定义地址必须经过后端代理白名单。片源内容由第三方站点提供，轻幕不存储视频；仅启用你有权访问的接口。"),
  );
}

/* --------------------------- routes --------------------------- */
function renderView() {
  if (state.view === "home") return renderHome();
  if (state.view === "search") return renderSearch();
  if (state.view === "detail") return renderDetail();
  if (state.view === "player") return renderPlayer();
  if (state.view === "mine") return renderMine();
  if (state.view === "sources") return renderSources();
  return h("div", { class: "empty-state" }, "页面不存在");
}

/* --------------------------- boot --------------------------- */
async function boot() {
  const raw = await (await fetch("./sources.json", { cache: "no-store" })).json();
  const saved = safeParse(localStorage.getItem(SRC_KEY), null);
  sources = raw.map((s) => ({ ...s, enabled: saved && typeof saved[s.id] === "boolean" ? saved[s.id] : !!s.enabledDefault }));
  state.ready = true;
  render();
  if (state.view === "home") loadRank(false);
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("./sw.js", { scope: "./" }); } catch (e) { console.warn("service worker", e); }
  }
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (ev) => { if (ev.data === "sw-ready") updateSearchBadge(); });
}
boot().catch((e) => {
  const root = document.getElementById("app");
  if (root) root.replaceChildren(h("div", { class: "boot" }, "轻幕启动失败：" + (e.message || e)));
});
