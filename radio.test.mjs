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
const rows = [
  { stationuuid: "a1", name: "Radio Uno", url_resolved: "https://s.test/uno.mp3", favicon: "http://x/i.png", country: "Argentina", tags: "rock,pop,x" },
  { stationuuid: "a2", name: "Radio Dos", url_resolved: "http://inseguro.test/dos", country: "Argentina", tags: "" },
  { stationuuid: "a3", name: "radio uno", url_resolved: "https://s.test/dup.mp3" },
  { stationuuid: "a4", name: "Radio <b>Cuatro", url_resolved: "https://s.test/cuatro", favicon: "https://x/i.png" }
];
const calls = [];
const store = {};
const ctx = {
  window: { API_BASE: "" },
  document: { querySelector: q, querySelectorAll: () => [] },
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
  navigator: {}, setTimeout, clearTimeout, console, URLSearchParams,
  fetch: async (u) => {
    calls.push(String(u));
    if (String(u).includes("de1.")) return { ok: false, status: 503, json: async () => ({}) }; // cae al siguiente servidor
    return { ok: true, status: 200, json: async () => rows };
  }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8"), ctx);
await sleep(80);

assert.ok(calls.some((u) => u.includes("nl1.")), "usa servidor alterno si el primero falla");
assert.ok(calls.every((u) => u.includes("radio-browser.info")), "modo radio no llama a ningún servidor propio");
assert.ok(q("#sh0").innerHTML.includes('class="card"'), "inicio carga estantes de radios");
assert.ok(!q("#sh0").innerHTML.includes("inseguro"), "descarta emisoras http");
assert.equal((q("#sh0").innerHTML.match(/class="card"/g) || []).length, 2, "descarta duplicados por nombre");
assert.ok(q("#sh0").innerHTML.includes("Radio &lt;b&gt;Cuatro"), "HTML escapado");

q("#q").ev.input({ target: { value: "uno" } });
await sleep(600);
assert.ok(q("#results").innerHTML.includes('class="track'), "búsqueda dibuja emisoras");
q("#results").onclick({ target: { closest: (s) => (s === ".track" ? { dataset: { i: "0" } } : null) } });
assert.equal(q("#audio").src, "https://s.test/uno.mp3", "reproduce la URL de la emisora directamente");
assert.equal(q("#pTitle").textContent, "Radio Uno");
q("#audio").ontimeupdate();
assert.equal(q("#dur").textContent, "EN VIVO");
console.log("radio.test OK");
