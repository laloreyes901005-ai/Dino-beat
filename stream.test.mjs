import assert from "node:assert/strict";
import { resolveStream } from "../stream.js";
const R = (status, body = {}, h = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: (k) => h[k.toLowerCase()] ?? null }, json: async () => body });

// 1) /streams devuelve mp3 en CDN externo -> redirect directo
assert.deepEqual(
  await resolveStream(async (u) => { if (u.endsWith("/streams")) return R(200, { http_mp3_128_url: "https://cf-media.sndcdn.com/x.mp3?sig=1" }); throw new Error("x"); }, "5"),
  { redirect: "https://cf-media.sndcdn.com/x.mp3?sig=1" });

// 2) /streams falla -> /stream -> 302 a api (relativo) -> 200 audio
const seen = [];
const out = await resolveStream(async (u, o) => {
  seen.push([u, o?.headers?.Range]);
  if (u.endsWith("/streams")) return R(404);
  if (u === "https://api.soundcloud.com/tracks/5/stream") return R(302, {}, { location: "https://api.soundcloud.com/x" });
  if (u === "https://api.soundcloud.com/x") return R(302, {}, { location: "/y" });
  if (u === "https://api.soundcloud.com/y") return R(200);
  throw new Error("inesperado " + u);
}, "5", "bytes=0-");
assert.equal(out.response.status, 200);
assert.equal(seen.at(-1)[1], "bytes=0-"); // Range se propaga

// 3) /stream redirige a CDN externo
assert.deepEqual(
  await resolveStream(async (u) => u.endsWith("/streams") ? R(500) : R(302, {}, { location: "https://cf-media.sndcdn.com/a" }), "5"),
  { redirect: "https://cf-media.sndcdn.com/a" });

// 4) destino http inseguro -> error
await assert.rejects(resolveStream(async (u) => u.endsWith("/streams") ? R(500) : R(302, {}, { location: "http://evil.com/a" }), "5"), /insegura/);

// 5) 429 se devuelve para que el servidor lo informe
assert.equal((await resolveStream(async (u) => u.endsWith("/streams") ? R(500) : R(429), "5")).response.status, 429);

// 6) el token nunca va a hosts ajenos (dominio parecido)
assert.deepEqual(await resolveStream(async (u) => u.endsWith("/streams") ? R(200, { http_mp3_128_url: "https://evilsoundcloud.com/a" }) : (() => { throw new Error("no debe llamarse"); })(), "5"), { redirect: "https://evilsoundcloud.com/a" });

// 7) bucle de redirecciones -> error
await assert.rejects(resolveStream(async (u) => u.endsWith("/streams") ? R(500) : R(302, {}, { location: "https://api.soundcloud.com/loop" }), "5"), /No se obtuvo/);
console.log("stream.test OK (7 casos)");
