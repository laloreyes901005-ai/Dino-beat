const API = (window.API_BASE || "").replace(/\/$/, "");
const $ = (s) => document.querySelector(s);
const audio = $("#audio");
const PH = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#243328"/></svg>');
// Sin servidor configurado (API_BASE vacío) la app funciona como radio en vivo con Radio Browser (público, sin claves).
const RADIO = !API;
const RADIO_HOSTS = ["https://de1.api.radio-browser.info", "https://nl1.api.radio-browser.info", "https://at1.api.radio-browser.info"];
const GENRES = RADIO
  ? [["Argentina", { countrycode: "AR" }], ["Rock", { tag: "rock", countrycode: "AR" }], ["Cumbia", { tag: "cumbia" }], ["Pop", { tag: "pop" }], ["Chill", { tag: "chillout" }], ["Noticias", { tag: "news", countrycode: "AR" }]]
  : [["Para vos", "cumbia"], ["Rock nacional", "rock nacional"], ["Chill", "lo-fi"], ["Éxitos", "pop latino"], ["Urbano", "trap argentino"]];

let queue = [], idx = -1, results = [];
let shuffle = false, repeat = false, errors = 0, seeking = false, searchId = 0;
let likes = [];
try { likes = JSON.parse(localStorage.getItem("dino_likes") || "[]"); } catch { likes = []; }
if (!Array.isArray(likes)) likes = [];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const art = (t) => (t.artwork || "").replace("-large", "-t300x300") || PH;
const fmt = (s) => (isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00");
const isLiked = (id) => likes.some((t) => t.id === id);

function toast(m) {
  const t = $("#toast");
  t.textContent = m;
  t.classList.remove("hidden");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.add("hidden"), 2800);
}

async function api(path) {
  const r = await fetch(API + path);
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error || "Error de conexión");
  if (!d || typeof d !== "object") throw new Error("Respuesta inválida del servidor. Revisá la URL del servidor.");
  if ("tracks" in d && !Array.isArray(d.tracks)) throw new Error("Respuesta inválida del servidor.");
  return d;
}

const isHttps = (u) => /^https:\/\//i.test(u || "");
function mapStation(s) {
  const url = s.url_resolved || s.url || "";
  return {
    id: s.stationuuid, title: (s.name || "Radio sin nombre").trim(),
    artist: [s.country, (s.tags || "").split(",").slice(0, 2).join(", ")].filter(Boolean).join(" · ") || "Radio en vivo",
    artwork: isHttps(s.favicon) ? s.favicon : null, duration: 0, url
  };
}
// busca emisoras: params = texto o { tag, countrycode }; prueba varios servidores y descarta las no-HTTPS
async function radioSearch(params) {
  const p = new URLSearchParams(typeof params === "string" ? { name: params } : params);
  p.set("limit", "30"); p.set("hidebroken", "true"); p.set("order", "clickcount"); p.set("reverse", "true");
  let lastErr;
  for (const host of RADIO_HOSTS) {
    try {
      const r = await fetch(`${host}/json/stations/search?${p}`);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const rows = await r.json();
      if (!Array.isArray(rows)) throw new Error("Respuesta inválida");
      const seen = new Set();
      return rows.map(mapStation).filter((t) => t.id && isHttps(t.url) && !seen.has(t.title.toLowerCase()) && seen.add(t.title.toLowerCase()));
    } catch (e) { lastErr = e; }
  }
  throw new Error("No se pudo conectar con el directorio de radios. " + (lastErr?.message || ""));
}
const find = async (q) => (RADIO ? { tracks: await radioSearch(q) } : api("/api/search?q=" + encodeURIComponent(q)));

function renderList(el, list) {
  const cur = queue[idx]?.id;
  el.innerHTML = list.map((t, i) => `<div class="track${t.id === cur ? " now" : ""}" data-i="${i}">
    <img src="${esc(art(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src=PH">
    <div class="meta"><strong>${esc(t.title)}</strong><span>${esc(t.artist)}${RADIO ? "" : " · " + fmt(t.duration / 1000)}</span></div>
    <button class="heart${isLiked(t.id) ? " on" : ""}" data-like="${i}" aria-label="Me gusta">${isLiked(t.id) ? "♥" : "♡"}</button></div>`).join("");
  el.onclick = (e) => {
    const like = e.target.closest("[data-like]");
    if (like) return toggleLike(list[Number(like.dataset.like)]);
    const row = e.target.closest(".track");
    if (row) play(list, Number(row.dataset.i));
  };
}

function renderShelf(el, list) {
  el.innerHTML = list.map((t, i) => `<div class="card" data-i="${i}"><img src="${esc(art(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src=PH"><strong>${esc(t.title)}</strong><span>${esc(t.artist)}</span></div>`).join("");
  el.onclick = (e) => {
    const c = e.target.closest(".card");
    if (c) play(list, Number(c.dataset.i));
  };
}

// vuelve a dibujar las listas visibles (corazones y pista actual)
function repaint() {
  renderList($("#results"), results);
  renderList($("#likes"), likes);
  const t = queue[idx], on = !!t && isLiked(t.id);
  $("#pLike").classList.toggle("on", on);
  $("#pLike").textContent = on ? "♥" : "♡";
  $("#libmsg").textContent = likes.length ? "" : (RADIO ? "Todavía no marcaste radios. Tocá el ♡." : "Todavía no marcaste canciones. Tocá el ♡.");
}

function toggleLike(t) {
  if (!t) return;
  likes = isLiked(t.id) ? likes.filter((x) => x.id !== t.id) : [t, ...likes];
  try { localStorage.setItem("dino_likes", JSON.stringify(likes)); } catch { toast("No se pudo guardar"); }
  repaint();
}

async function loadHome() {
  $("#home").innerHTML =
    `<div class="chips">${GENRES.map(([n], i) => `<button class="chip" data-g="${i}">${esc(n)}</button>`).join("")}</div>` +
    GENRES.map(([n], i) => `<h2 id="h${i}">${esc(n)}</h2><div class="shelf" id="sh${i}"></div>`).join("");
  $("#home").querySelector(".chips").onclick = (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    go("search");
    const g = GENRES[Number(c.dataset.g)];
    $("#q").value = typeof g[1] === "string" ? g[1] : g[0];
    doSearch(g[1]);
  };
  const settled = await Promise.allSettled(GENRES.map(([, q]) => find(q)));
  let warned = false;
  settled.forEach((s, i) => {
    if (s.status === "fulfilled" && s.value.tracks.length) return renderShelf($("#sh" + i), s.value.tracks);
    if (s.status === "rejected" && !warned) { warned = true; toast(s.reason.message); }
    $("#h" + i)?.remove();
    $("#sh" + i)?.remove();
  });
}

async function doSearch(q) {
  if (typeof q === "string") q = q.trim();
  if (!q) return;
  const mine = ++searchId;
  $("#msg").textContent = "Buscando…";
  try {
    const { tracks } = await find(q);
    if (mine !== searchId) return; // llegó una búsqueda más nueva
    results = tracks;
    $("#msg").textContent = tracks.length ? "" : "Sin resultados.";
    repaint();
  } catch (e) {
    if (mine === searchId) $("#msg").textContent = e.message;
  }
}
let debounce;
$("#q").addEventListener("input", (e) => {
  clearTimeout(debounce);
  debounce = setTimeout(() => doSearch(e.target.value), 450);
});
$("#q").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { clearTimeout(debounce); doSearch(e.target.value); }
});

function go(v) {
  document.querySelectorAll(".view").forEach((s) => s.classList.toggle("hidden", s.id !== v));
  document.querySelectorAll(".nav button").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
  if (v === "library") repaint();
  if (v === "search") $("#q").focus();
}
document.querySelectorAll(".nav button").forEach((b) => (b.onclick = () => go(b.dataset.view)));

function start() {
  const t = queue[idx];
  audio.src = RADIO ? t.url : `${API}/api/stream/${t.id}`;
  const p = audio.play();
  if (p?.catch) p.catch((e) => { if (e.name !== "AbortError") toast("No se pudo reproducir"); });
  $("#player").classList.remove("hidden");
  $("#pArt").src = art(t);
  $("#pTitle").textContent = t.title;
  $("#pArtist").textContent = t.artist;
  repaint();
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, artwork: [{ src: art(t) }] });
  }
}
function play(list, i) { queue = list; idx = i; errors = 0; start(); }

function next(auto) {
  if (!queue.length) return;
  if (auto && repeat) { audio.currentTime = 0; return audio.play(); }
  let n = idx + 1;
  if (shuffle && queue.length > 1) { do { n = Math.floor(Math.random() * queue.length); } while (n === idx); }
  if (n >= queue.length) { if (auto) return; n = 0; }
  idx = n;
  start();
}
function prev() {
  if (audio.currentTime > 3 || idx <= 0) audio.currentTime = 0;
  else { idx -= 1; start(); }
}

$("#play").onclick = () => (audio.paused ? audio.play() : audio.pause());
$("#next").onclick = () => next(false);
$("#prev").onclick = prev;
$("#shuffle").onclick = (e) => { shuffle = !shuffle; e.currentTarget.classList.toggle("on", shuffle); };
$("#repeat").onclick = (e) => { repeat = !repeat; e.currentTarget.classList.toggle("on", repeat); };
$("#pLike").onclick = () => toggleLike(queue[idx]);
$("#seek").oninput = () => { seeking = true; };
$("#seek").onchange = (e) => {
  if (isFinite(audio.duration)) audio.currentTime = (e.target.value / 1000) * audio.duration;
  seeking = false;
};

audio.onplay = () => ($("#play").textContent = "⏸");
audio.onpause = () => ($("#play").textContent = "▶");
audio.onplaying = () => { errors = 0; };
audio.onended = () => next(true);
audio.onerror = () => {
  errors += 1;
  if (errors >= 3) return toast(RADIO ? "Estas radios no responden. Probá otra." : "No se pudo reproducir. Revisá el servidor.");
  toast(RADIO ? "Esta radio no responde, paso a la siguiente" : "Pista no disponible, paso a la siguiente");
  setTimeout(() => next(true), 800);
};
audio.ontimeupdate = () => {
  $("#cur").textContent = fmt(audio.currentTime);
  $("#dur").textContent = RADIO ? "EN VIVO" : fmt(audio.duration);
  if (!seeking && isFinite(audio.duration) && audio.duration > 0) $("#seek").value = (audio.currentTime / audio.duration) * 1000;
};

if ("mediaSession" in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler("play", () => audio.play());
  ms.setActionHandler("pause", () => audio.pause());
  ms.setActionHandler("nexttrack", () => next(false));
  ms.setActionHandler("previoustrack", prev);
}

if (RADIO) {
  document.body?.classList?.add("radio");
  $("#q").placeholder = "¿Qué radio querés escuchar?";
  $("#libTitle").textContent = "Tus radios favoritas";
}
repaint();
loadHome();
