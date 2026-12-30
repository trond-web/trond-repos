// Klient for push-tjenesten til EQ Timing (SignalR med JSON-protokoll over WebSocket). Gir passeringer og
// skivedata i det øyeblikket de skjer. Faller forbindelsen ut, kobles den opp igjen; serveren poller uansett.
import { unzipSync } from "node:zlib";
const HUB = process.env.EQ_HUB || "https://livehub.eqtiming.com/signalr"; // EQ_HUB brukes bare av testene
const SKILLE = "\x1e";

export function pakkUt(data) {
  if (typeof data !== "string") return data;
  const hode = data.trimStart()[0];
  const json = hode === "{" || hode === "[" ? data : unzipSync(Buffer.from(data, "base64")).toString("utf8");
  return JSON.parse(json);
}

export class Hub {
  #ws = null; #abo = new Map(); #forsok = 0; #timer = null; #puls = null; #kobler = false; #sist = 0;
  tilkoblet = false;

  abonner(type, nokkel, prefiks, fn) {
    const id = [type, nokkel, prefiks].join("|");
    this.#abo.set(id, fn);
    if (this.tilkoblet) this.#send("Subscribe", id);
    else this.#koble();
    return () => {
      this.#abo.delete(id);
      if (this.tilkoblet) this.#send("UnSubscribe", id);
      if (this.#abo.size === 0) { clearTimeout(this.#timer); this.#timer = null; this.#ws?.close(); }
    };
  }
  #send(metode, id) {
    try { this.#ws.send(JSON.stringify({ type: 1, target: metode, arguments: id.split("|") }) + SKILLE); } catch {}
  }
  #prov() {
    if (this.#timer || this.#abo.size === 0) return;
    this.#timer = setTimeout(() => { this.#timer = null; this.#koble(); }, Math.min(30_000, 500 * 2 ** this.#forsok++));
    this.#timer.unref?.();
  }
  async #koble() {
    if (this.#ws || this.#kobler || this.#abo.size === 0) return;
    this.#kobler = true;
    try {
      const valg = { method: "POST", signal: AbortSignal.timeout(15_000) };
      const a = await (await fetch(`${HUB}/negotiate?negotiateVersion=1`, valg)).json();
      if (new URL(a.url).protocol !== "https:") throw new Error("Uventet adresse fra huben");
      const b = await (await fetch(a.url.replace("/client/?", "/client/negotiate?"), { ...valg, headers: { Authorization: `Bearer ${a.accessToken}` } })).json();
      const ws = new WebSocket(`${a.url.replace(/^https/, "wss")}&id=${encodeURIComponent(b.connectionToken ?? b.connectionId)}&access_token=${encodeURIComponent(a.accessToken)}`);
      this.#ws = ws;
      let rest = "";
      ws.onopen = () => ws.send(`{"protocol":"json","version":1}${SKILLE}`);
      ws.onmessage = (m) => {
        this.#sist = Date.now();
        const deler = (rest + m.data).split(SKILLE);
        rest = deler.pop();
        for (const d of deler) if (d) this.#melding(JSON.parse(d));
      };
      ws.onerror = () => {};
      ws.onclose = () => { if (this.#ws === ws) this.#brudd(); };
    } catch (feil) {
      console.warn("Hub:", feil.message);
      this.#ws = null;
      this.#prov();
    } finally {
      this.#kobler = false;
    }
  }
  #brudd() {
    clearInterval(this.#puls);
    const ws = this.#ws;
    this.#ws = null;
    this.tilkoblet = false;
    try { ws?.close(); } catch {}
    this.#prov();
  }
  #melding(m) {
    if (m.type === undefined && !m.error) { // svar på håndtrykket
      this.tilkoblet = true;
      this.#forsok = 0;
      for (const id of this.#abo.keys()) this.#send("Subscribe", id);
      this.#puls = setInterval(() => {
        // EQ sender livstegn hvert 15. sekund. Blir det stille, er linja død selv om den ser åpen ut
        if (Date.now() - this.#sist > 40_000) return this.#brudd();
        try { this.#ws?.send(`{"type":6}${SKILLE}`); } catch {}
      }, 10_000);
      this.#puls.unref?.();
    } else if (m.type === 1 && m.target === "DataReceived") {
      const [data, type, nokkel, prefiks] = m.arguments;
      const fn = this.#abo.get([type, nokkel, prefiks ?? ""].join("|"));
      if (fn) try { fn(pakkUt(data)); } catch (feil) { console.warn("Hub-data:", feil.message); }
    } else if (m.type === 7 || m.error) this.#ws?.close();
  }
}
