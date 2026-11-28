import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { resolveStream } from "./stream.js";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ID = process.env.SOUNDCLOUD_CLIENT_ID;
const SECRET = process.env.SOUNDCLOUD_CLIENT_SECRET;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// CORS: el APK corre en https://localhost y llama a este servidor
app.use((req, res, next) => {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Range"
  });
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.static(path.join(__dirname, "public")));

let token = null, tokenExp = 0, tokenPromise = null;
async function fetchToken() {
  const r = await fetch("https://secure.soundcloud.com/oauth/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${ID}:${SECRET}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json"
    },
    body: new URLSearchParams({ grant_type: "client_credentials" })
  });
  if (!r.ok) throw new Error(`Token SoundCloud: HTTP ${r.status}`);
  const d = await r.json();
  token = d.access_token;
  tokenExp = Date.now() + (d.expires_in || 3600) * 1000;
  return token;
}
function getToken(force = false) {
  if (!ID || !SECRET) return Promise.reject(new Error("Faltan las credenciales de SoundCloud."));
  if (!force && token && Date.now() < tokenExp - 60000) return Promise.resolve(token);
  // una sola petición de token aunque lleguen varias búsquedas a la vez
  tokenPromise ??= fetchToken().finally(() => { tokenPromise = null; });
  return tokenPromise;
}

// fetch autenticado; si el token venció (401) lo renueva y reintenta una vez
async function sc(url, opts = {}) {
  const call = (t) => fetch(url, {
    ...opts,
    headers: { Accept: "application/json", ...opts.headers, Authorization: `OAuth ${t}` }
  });
  let r = await call(await getToken());
  if (r.status === 401) { token = null; r = await call(await getToken(true)); }
  return r;
}

const cache = new Map();
const mapTrack = (t) => ({
  id: t.id,
  title: t.title || "Sin título",
  artist: t.user?.username || "Artista desconocido",
  artwork: t.artwork_url || t.user?.avatar_url || null,
  duration: t.duration || 0
});

app.get("/api/status", (_q, res) =>
  res.json({ app: "Dino Music", configured: Boolean(ID && SECRET) }));

app.get("/api/search", async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 150);
  if (!q) return res.status(400).json({ error: "Escribí una canción o artista." });
  const hit = cache.get(q);
  if (hit && Date.now() - hit.t < 300000) return res.json({ tracks: hit.tracks });
  try {
    const params = new URLSearchParams({ q, limit: "25", access: "playable" });
    const r = await sc(`https://api.soundcloud.com/tracks?${params}`);
    if (r.status === 429) return res.status(429).json({ error: "Límite de SoundCloud alcanzado." });
    if (!r.ok) throw new Error(`SoundCloud HTTP ${r.status}`);
    const data = await r.json();
    const list = Array.isArray(data) ? data : data.collection || [];
    const tracks = list.map((i) => mapTrack(i.track || i)).filter((x) => x.id);
    if (cache.size > 200) cache.clear();
    cache.set(q, { t: Date.now(), tracks });
    res.json({ tracks });
  } catch (e) {
    console.error("Search:", e.message);
    res.status(502).json({ error: e.message });
  }
});

app.get("/api/stream/:id", async (req, res) => {
  const id = req.params.id;
  if (!/^\d+$/.test(id)) return res.status(400).json({ error: "ID inválido." });
  try {
    const out = await resolveStream(sc, id, req.headers.range);
    if (out.redirect) return res.redirect(302, out.redirect);
    const r = out.response;
    if (r.status === 429) return res.status(429).json({ error: "Límite de streaming alcanzado." });
    if (!r.ok || !r.body) return res.status(r.status >= 400 ? r.status : 502).json({ error: "Pista no disponible para streaming." });
    res.status(r.status);
    for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const v = r.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    const body = Readable.fromWeb(r.body);
    res.on("close", () => body.destroy());
    body.on("error", () => res.end());
    body.pipe(res);
  } catch (e) {
    console.error("Stream:", e.message);
    if (!res.headersSent) res.status(502).json({ error: "No se pudo iniciar el streaming." });
  }
});

app.use("/api", (_q, res) => res.status(404).json({ error: "No encontrado." }));
app.get(/.*/, (_q, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`Dino Music en http://localhost:${PORT}`));
