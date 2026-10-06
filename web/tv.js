// PNN on Fire TV (2026-10-05, the Amazon Appstore hackathon; firetv/ is the app): the station full screen with its own
// sound (the stream's layout, app.js `?tv`), and a menu for the remote. The D-pad moves, OK picks, Back closes (the app
// asks `pnnTv.back()` first, and leaves only when nothing was open), Menu opens it, Play/Pause mutes.
//   Guide: what's on now and the rest of the lineup. Scores: ESPN's, as the station has them. Ask PNN: a QR code to the question form; the desk answers on air.
//   Clip: the segment on air as a clip, with a QR code to it. Radio: the screen dims and the station keeps playing.
import { STATION_TZ, showAt } from "./shared/shows.js";
import { CAST } from "./shared/cast.js";
import { positionInSegment } from "./shared/timing.js";

const ITEMS = [
  { id: "guide", label: "Guide" },
  { id: "scores", label: "Scores" },
  { id: "ask", label: "Ask PNN" },
  { id: "clip", label: "Clip" },
  { id: "radio", label: "Radio" },
  { id: "sound", label: "Sound" },
];
const HIDE_MENU_MS = 12_000; // the menu tucks itself away when nobody touches the remote
const SITE = "https://pnn.watch";

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const clock = (t) => new Date(t).toLocaleTimeString("en-US", { timeZone: STATION_TZ, hour: "numeric", minute: "2-digit" });

// A QR code as an SVG (qrcode-generator, MIT, public/vendor/qrcode.js: loaded the first time one's needed)
let qrLib = null;
function loadQr() {
  qrLib ??= new Promise((done, fail) => {
    if (window.qrcode) return done(window.qrcode);
    const s = document.createElement("script");
    s.src = "vendor/qrcode.js";
    s.onload = () => done(window.qrcode);
    s.onerror = fail;
    document.head.append(s);
  });
  return qrLib;
}
async function qrSvg(text) {
  const qrcode = await loadQr();
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}

/**
 * The upcoming lineup from `now`: each show change in the next `hours` (the short shows inside the news shows
 * included), as [{ show, at }].
 */
export function lineupFrom(now, hours = 10) {
  const out = [];
  let last = null;
  for (let t = now; t < now + hours * 3_600_000; t += 60_000) {
    const s = showAt(t);
    if (s.id !== last) {
      out.push({ show: s, at: out.length ? t : now });
      last = s.id;
    }
  }
  return out;
}

export function initTv({ screen, stationNow, currentSegment, clipTarget, voice }) {
  const root = el("div", "tv-ui");
  const hint = el("div", "tv-hint", "Press OK for the menu");
  const menu = el("div", "tv-menu");
  menu.hidden = true;
  const panel = el("div", "tv-panel");
  panel.hidden = true;
  const radio = el("div", "tv-radio");
  radio.hidden = true;
  const buttons = ITEMS.map((it) => {
    const b = el("div", "tv-item", it.label);
    b.dataset.id = it.id;
    menu.append(b);
    return b;
  });
  // The first time: a welcome card with the remote's buttons (then just the hint)
  const welcome = el("div", "tv-welcome");
  let firstTime = false;
  try {
    firstTime = !localStorage.getItem("pnnTvWelcomed");
    localStorage.setItem("pnnTvWelcomed", "1");
  } catch {}
  welcome.hidden = !firstTime;
  welcome.append(
    el("h2", "", "Welcome to PNN"),
    el("p", "", "A comedy news channel, live around the clock: real headlines, a made-up newsroom."),
    el("p", "tv-keys", "OK: the menu · Back: close it · Play/Pause: sound on or off"),
    el("p", "tv-small", "Press any button to start watching"),
  );
  root.append(hint, menu, panel, radio, welcome);
  screen.append(root);
  if (firstTime) hint.classList.add("gone");
  setTimeout(() => (welcome.hidden = true), 15000);
  setTimeout(() => hint.classList.add("gone"), 8000);

  let focus = 0;
  let hideTimer = null;
  let openId = null;
  const soundLabel = () => (voice.muted ? "Sound: off" : "Sound: on");
  const paint = () => {
    buttons.forEach((b, i) => b.classList.toggle("focus", i === focus));
    buttons[ITEMS.findIndex((it) => it.id === "sound")].textContent = soundLabel();
  };
  const bump = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!openId) closeMenu();
    }, HIDE_MENU_MS);
  };
  const openMenu = () => {
    hint.classList.add("gone");
    menu.hidden = false;
    paint();
    bump();
  };
  const closeMenu = () => {
    menu.hidden = true;
    clearTimeout(hideTimer);
  };
  const closePanel = () => {
    panel.hidden = true;
    panel.replaceChildren();
    openId = null;
    clipRun = null;
  };

  // --- The panels -------------------------------------------------------------------------------------------------
  function showGuide() {
    const now = stationNow();
    const seg = currentSegment(now);
    const list = lineupFrom(now);
    panel.replaceChildren(
      el("h2", "", "On PNN"),
      el("p", "tv-now", `Now: ${list[0]?.show.name ?? "PNN"}`),
      ...(seg?.title ? [el("p", "tv-seg", seg.title)] : []),
      ...list.slice(1, 7).map(({ show, at }) => {
        const row = el("p", "tv-row");
        row.append(el("b", "", clock(at)), document.createTextNode(` ${show.name}`));
        return row;
      }),
    );
  }
  // The scores (ESPN's, as the station has them: GET /api/scores)
  async function showScores() {
    panel.replaceChildren(el("h2", "", "Scores"), el("p", "tv-status", "Getting the scores..."));
    let data = null;
    try {
      data = await fetch("/api/scores").then((r) => r.json());
    } catch {}
    if (openId !== "scores") return;
    const games = (data?.games ?? []).slice(0, 6);
    const later = (data?.later ?? []).slice(0, 2);
    const league = (l) => String(l ?? "").replace(/ preseason$/i, " pre");
    const rows = games.map((g) => {
      const row = el("p", "tv-row");
      row.append(el("b", "", league(g.league)), document.createTextNode(` ${g.away?.abbr ?? ""} ${g.away?.score ?? ""}, ${g.home?.abbr ?? ""} ${g.home?.score ?? ""} · ${g.final ? "Final" : g.status}`));
      return row;
    });
    const next = later.map((g) => {
      const row = el("p", "tv-row");
      row.append(el("b", "", league(g.league)), document.createTextNode(` ${g.away?.abbr ?? ""} at ${g.home?.abbr ?? ""} · ${clock(g.at)}${g.tv?.length ? ` · ${g.tv[0]}` : ""}`));
      return row;
    });
    panel.replaceChildren(
      el("h2", "", "Scores"),
      ...(rows.length ? rows : [el("p", "", "No games in the last day.")]),
      ...(next.length ? [el("p", "tv-seg", "Later today"), ...next] : []),
      el("p", "tv-small", "From ESPN's scoreboard"),
    );
  }
  async function showAsk() {
    const url = `${SITE}/#talk`;
    panel.replaceChildren(el("h2", "", "Ask PNN"), el("p", "", "Scan with your phone, send the desk a question, and watch for the answer on air."), el("div", "tv-qr"), el("p", "tv-small", "pnn.watch, Talk to the desk"));
    try {
      panel.querySelector(".tv-qr").innerHTML = await qrSvg(url);
    } catch {
      panel.querySelector(".tv-qr").textContent = "pnn.watch";
    }
  }
  let clipRun = null;
  async function showClip() {
    const seg = clipTarget();
    panel.replaceChildren(el("h2", "", "Clip"), el("p", "tv-status", seg ? "Making your clip of this segment..." : "Nothing to clip yet."));
    if (!seg) return;
    const run = (clipRun = {});
    const status = (t) => clipRun === run && (panel.querySelector(".tv-status").textContent = t);
    try {
      let res = await fetch("/api/clip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ segment: seg.id }) }).then((r) => r.json());
      const until = Date.now() + 4 * 60_000;
      while (["queued", "rendering"].includes(res.status) && Date.now() < until && clipRun === run) {
        status(res.status === "queued" && res.position > 1 ? `In line (${res.position})...` : "Making your clip of this segment...");
        await new Promise((r) => setTimeout(r, 3000));
        res = await fetch(`/api/clip?segment=${encodeURIComponent(seg.id)}`).then((r) => r.json());
      }
      if (clipRun !== run) return;
      if (res.status !== "ready") throw new Error(res.error ?? "That didn't work. Try again in a minute.");
      const url = new URL(res.url, SITE).href;
      status(`${seg.title ?? "PNN"}: scan to watch it or share it from your phone.`);
      const box = el("div", "tv-qr");
      box.innerHTML = await qrSvg(url);
      panel.append(box);
    } catch (err) {
      status(String(err.message).length < 70 ? err.message : "That didn't work. Try again in a minute.");
    }
  }
  // Radio: the screen dims, the station keeps talking; the now-playing line follows who's on
  let radioTick = null;
  function startRadio() {
    closeMenu();
    closePanel();
    radio.hidden = false;
    radio.replaceChildren(el("h2", "", "PNN Radio"), el("p", "tv-radio-show"), el("p", "tv-radio-who"), el("p", "tv-small", "Press any button to come back"));
    const tick = () => {
      const now = stationNow();
      const seg = currentSegment(now);
      radio.querySelector(".tv-radio-show").textContent = `${showAt(now).name}${seg?.title ? ` · ${seg.title}` : ""}`;
      // who's talking right now (the line on air), and the station's time
      const pos = seg?.lines?.length ? positionInSegment(seg, now - seg.startAt) : null;
      const who = pos ? CAST[seg.lines[pos.index]?.speaker]?.name : null;
      radio.querySelector(".tv-radio-who").textContent = who ? `${who} · ${clock(now)}` : clock(now);
    };
    tick();
    radioTick = setInterval(tick, 1000);
  }
  const stopRadio = () => {
    radio.hidden = true;
    clearInterval(radioTick);
  };

  function pick(id) {
    bump();
    if (id === "sound") {
      voice.enable?.();
      voice.setMuted(!voice.muted);
      paint();
      return;
    }
    if (id === "radio") return startRadio();
    if (openId === id) return closePanel();
    openId = id;
    panel.hidden = false;
    if (id === "guide") showGuide();
    if (id === "scores") showScores();
    if (id === "ask") showAsk();
    if (id === "clip") showClip();
  }

  /** Back: closes what's open, innermost first; false when nothing was (the app then leaves). */
  function back() {
    if (!welcome.hidden) return (welcome.hidden = true), true;
    if (!radio.hidden) return stopRadio(), true;
    if (!panel.hidden) return closePanel(), true;
    if (!menu.hidden) return closeMenu(), true;
    return false;
  }

  document.addEventListener("keydown", (e) => {
    if (!welcome.hidden) {
      welcome.hidden = true;
      e.preventDefault();
      return;
    }
    if (!radio.hidden) {
      stopRadio();
      e.preventDefault();
      return;
    }
    const key = e.key;
    if (key === "MediaPlayPause" || key === "MediaPlay" || key === "MediaPause") return pick("sound");
    if (key === "ContextMenu" || key === "Menu") return menu.hidden ? openMenu() : closeMenu();
    if (key === "Escape" || key === "GoBack" || key === "BrowserBack") {
      if (back()) e.preventDefault();
      return;
    }
    if (menu.hidden) {
      if (["Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) (openMenu(), e.preventDefault());
      return;
    }
    if (key === "ArrowLeft") focus = (focus + ITEMS.length - 1) % ITEMS.length;
    else if (key === "ArrowRight") focus = (focus + 1) % ITEMS.length;
    else if (key === "ArrowDown") return back(), e.preventDefault();
    else if (key === "Enter" || key === " ") pick(ITEMS[focus].id);
    else return;
    e.preventDefault();
    paint();
    bump();
  });

  window.pnnTv = { back, menu: () => (menu.hidden ? openMenu() : closeMenu()), playPause: () => pick("sound") };
  return { back };
}

