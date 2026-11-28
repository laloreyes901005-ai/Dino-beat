const isSC = (h) => h === "soundcloud.com" || h.endsWith(".soundcloud.com");

// Resuelve la URL de audio. El token solo se envía a hosts de soundcloud.com.
// Si llega a un CDN externo (URL firmada), devuelve { redirect }; si el audio
// se sirve desde la propia API, devuelve { response } para reenviarlo.
export async function resolveStream(sc, id, range) {
  let url = `https://api.soundcloud.com/tracks/${id}/stream`;
  try {
    const s = await sc(`https://api.soundcloud.com/tracks/${id}/streams`);
    if (s.ok) {
      const j = await s.json();
      if (j?.http_mp3_128_url) url = j.http_mp3_128_url;
    }
  } catch { /* se usa /stream */ }

  const headers = { Accept: "*/*", ...(range && { Range: range }) };
  for (let hop = 0; hop < 5; hop++) {
    const u = new URL(url);
    if (u.protocol !== "https:") throw new Error("URL de audio insegura.");
    if (!isSC(u.hostname)) return { redirect: u.href };
    const r = await sc(u.href, { headers, redirect: "manual" });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get("location");
      if (!loc) break;
      url = new URL(loc, u).href;
      continue;
    }
    return { response: r };
  }
  throw new Error("No se obtuvo la URL de audio.");
}
