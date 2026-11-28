import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const els = new Map();
const q = (s) => { if (!els.has(s)) els.set(s, mk(s)); return els.get(s); };
function mk(sel) {
  const set = new Set();
  return {
    sel, innerHTML: "", textContent: "", value: "", src: "", dataset: {}, style: {}, ev: {},
    classList: { toggle(c, f) { (f === undefined ? !set.has(c) : f) ? set.add(c) : set.delete(c); }, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) },
    querySelector: q, addEventListener(e, fn) { this.ev[e] = fn; }, focus() {}, remove() {},
    paused: true, currentTime: 0, duration: NaN,
    play() { this.paused = false; this.onplay?.(); return Promise.resolve(); },
    pause() { this.paused = true; this.onpause?.(); }
  };
}
const tracks = [1, 2].map((id) => ({ id, title: "T" + id, artist: "A<b>", artwork: null, duration: 65000 }));
const store = {};
const ctx = {
  window: { API_BASE: "https://srv.test" },
  document: { querySelector: q, querySelectorAll: () => [] },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
  navigator: {}, setTimeout, clearTimeout, console,
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ tracks }) })
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8"), ctx);
await sleep(50);

assert.ok(q("#sh0").innerHTML.includes('class="card"'), "inicio carga estantes");
q("#q").ev.input({ target: { value: "hola" } });
await sleep(600);
assert.ok(q("#results").innerHTML.includes('class="track'), "búsqueda dibuja resultados");
assert.ok(q("#results").innerHTML.includes("A&lt;b&gt;"), "HTML escapado");

const row = (like) => ({ target: { closest: (s) => (s === "[data-like]" ? (like ? { dataset: { like: "0" } } : null) : s === ".track" ? { dataset: { i: "0" } } : null) } });
q("#results").onclick(row(false));
assert.equal(q("#audio").src, "https://srv.test/api/stream/1", "reproduce vía servidor");
assert.equal(q("#play").textContent, "⏸");
assert.ok(q("#results").innerHTML.includes('track now'), "marca pista actual");

q("#results").onclick(row(true));
assert.ok(store.dino_likes.includes('"id":1'), "guarda me gusta");
assert.ok(q("#results").innerHTML.includes("heart on"), "corazón se actualiza");
assert.equal(q("#pLike").textContent, "♥");
q("#pLike").onclick();
assert.equal(store.dino_likes, "[]", "quita me gusta");

q("#next").onclick();
assert.equal(q("#audio").src, "https://srv.test/api/stream/2", "siguiente");
q("#prev").onclick();
assert.equal(q("#audio").src, "https://srv.test/api/stream/1", "anterior vuelve a la pista 1 (<3s)");
q("#audio").currentTime = 10;
q("#prev").onclick();
assert.equal(q("#audio").currentTime, 0, "anterior reinicia si pasaron >3s");
q("#next").onclick();

q("#audio").onerror();
await sleep(900);
q("#audio").onerror(); q("#audio").onerror();
assert.ok(q("#toast").textContent.includes("No se pudo"), "corta tras 3 errores");
// respuesta sin JSON válido (p. ej. URL de servidor mal configurada) -> mensaje, sin romper
ctx.fetch = async () => ({ ok: true, status: 200, json: async () => { throw new Error("no json"); } });
q("#q").value = "x";
q("#q").ev.keydown({ key: "Enter", target: { value: "x" } });
await sleep(50);
assert.ok(q("#msg").textContent.includes("Respuesta inválida"), "respuesta inválida muestra mensaje");
console.log("ui.test OK");
