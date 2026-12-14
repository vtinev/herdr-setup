// System Load: CPU, GPU and RAM use with small live graphs, for the bottom bar.
// Placed as a block: { "mod": "system-load" }. A click opens the details above it (props { details: true }).
// A small helper (sampler.ps1 on Windows, sampler.sh on Linux) reads the numbers every 2 seconds
// and writes them to ~/.cache/herdr-system-load/now.json. Every copy of this mod reads that file.
// On Windows it always reads Windows, even when Herdr runs its terminals in WSL: the WSL VM's own
// numbers are not "this computer", and the figures should match Task Manager.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { appHome, checking, exec, home, openOverlay, props, readTextFile, settings, theme, window } from "herdr";

const WIDTH = 360;
const onWindows = () => window()?.platform === "windows";
// Older than this, the numbers are not shown: a helper that stopped must not leave old figures up.
const STALE_MS = 15000;
const join = (...parts) => parts.join(onWindows() ? "\\" : "/");
const nowFile = () => join(home(), ".cache", "herdr-system-load", "now.json");

async function read() {
  try {
    const text = await readTextFile(nowFile());
    return text ? JSON.parse(text.replace(/^﻿/, "")) : null;
  } catch {
    return null;
  }
}

// Starts the helper unless another copy's helper is already writing, and starts it again when it stops.
// Returns a message only when this system has no helper.
async function keepSampling(cx) {
  const dir = join(appHome(), "mods", "system-load");
  // window() is null until the window exists; deciding before then would give up for good.
  for (let i = 0; i < 60 && !window(); i++) await cx.sleep(500);
  if (!onWindows() && window()?.platform !== "linux") return "System load isn't available on this system yet";
  // With terminals in WSL, Herdr may start programs inside WSL, where only the full path reaches Windows PowerShell.
  const shells = ["powershell.exe", "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe"];
  for (;;) {
    const last = await read();
    if (last && Date.now() - last.at < 6000) { await cx.sleep(4000); continue; }
    // Every copy of the mod (one per window) gets here at once; a random pause lets one helper win.
    await cx.sleep(500 + Math.random() * 4000);
    const again = await read();
    if (again && Date.now() - again.at < 6000) continue;
    const started = Date.now();
    try {
      if (onWindows()) {
        const args = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden",
          "-File", join(dir, "sampler.ps1"), "-Out", nowFile()];
        for (const shell of shells) {
          const ran = await exec(shell, args, { timeout: 600000 }).catch(() => null);
          if (ran && Date.now() - started > 30000) break; // It ran for a while: it worked.
        }
      } else {
        await exec("sh", [join(dir, "sampler.sh"), nowFile()], { timeout: 600000 });
      }
    } catch {
      // It timed out or couldn't start. Waiting below, then trying again.
    }
    // A helper that quit at once (a broken system tool, say) is not started again right away.
    if (Date.now() - started < 30000) await cx.sleep(10000);
  }
}

const pct = (v) => (v == null ? "–" : `${Math.round(v)}%`);
const gb = (b) => (b == null ? "–" : `${(b / 1073741824).toFixed(1)} GB`);
// A busy part shows in warning colors so it stands out.
const tone = (v, t) => (v >= 90 ? t.ansi1 : v >= 70 ? t.ansi3 : t.accent);
const ramPct = (r) => (r?.total ? (100 * r.used) / r.total : null);

// A bar graph of the latest samples, newest on the right.
function graph(values, t, { bars, w, h, gap = 1 }) {
  const shown = (values ?? []).slice(-bars);
  const bw = (w - gap * (bars - 1)) / bars;
  return h_flex().w(w).h(h).gap(gap).items_end().flex_none()
    .children(Array.from({ length: bars }, (_, i) => {
      const v = shown[i - (bars - shown.length)];
      return div().w(bw).h(v == null ? 1 : Math.max(1, (h * Math.min(100, v)) / 100)).bg(v == null ? t.border : tone(v, t));
    }));
}

export default class SystemLoad extends View {
  init(_props, cx) {
    this.details = props()?.details === true;
    this.data = null;
    this.problem = null;
    if (checking()) return;
    if (!this.details) cx.spawn(async (cx) => { this.problem = await keepSampling(cx); cx.notify(); });
    const tick = async (cx) => {
      const d = await read();
      this.data = d && Date.now() - d.at < STALE_MS ? d : null;
      cx.notify();
    };
    cx.spawn(tick);
    cx.timer.every(2000, (cx) => { if (window()?.visible !== false) cx.spawn(tick); });
  }

  // The details open upward from the bar, lined up with its right edge. Herdr grows a popup
  // by the zoom, but not its position, so the position math uses the zoomed size.
  open(e) {
    const b = e.bounds;
    const height = this.data?.gpu ? 384 : 278;
    const zoom = Number(settings().zoom) || 1;
    const at = b ? { x: Math.max(8, b.x + b.width - WIDTH * zoom), y: Math.max(8, b.y - height * zoom - 6) } : "pointer";
    openOverlay({ mod: "system-load", kind: "popup", width: WIDTH, height, at, props: { details: true } });
  }

  render() {
    const t = theme();
    return this.details ? this.renderDetails(t) : this.renderBar(t);
  }

  renderBar(t) {
    const d = this.data;
    const bar = h_flex().id("system-load").size_full().px(8).gap(10).items_center().justify_end().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11).text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover)).tooltip("System load: click for details")
      .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); this.open(e); });
    if (!d) return bar.child(div().text_color(t.dim).child(this.problem ?? "Reading system load…"));
    const item = (label, v, hist) => h_flex().gap(4).flex_none().items_center()
      .child(div().text_color(t.dim).child(label))
      .child(graph(hist, t, { bars: 10, w: 24, h: 14 }))
      .child(div().w(26).text_right().text_color(v >= 90 ? t.ansi1 : t.foreground).child(pct(v)));
    return bar
      .child(item("CPU", d.cpu?.load, d.history?.cpu))
      .when(Boolean(d.gpu), (el) => el.child(item("GPU", d.gpu.load, d.history?.gpu)))
      .child(item("RAM", ramPct(d.ram), d.history?.ram));
  }

  renderDetails(t) {
    const d = this.data;
    const box = v_flex().id("system-load-details").size_full().p(12).gap(12).bg(t.popover).text_size(11.5).text_color(t.muted);
    if (!d) return box.child(div().text_color(t.dim).child("Reading system load…"));
    const minutes = Math.max(1, Math.round(((d.history?.cpu?.length ?? 0) * (d.every ?? 2)) / 60));
    const fact = ([k, val]) => h_flex().gap(4).child(div().text_color(t.dim).child(k)).child(div().text_color(t.foreground).child(val));
    const section = (title, name, v, hist, facts, extra) => v_flex().gap(5)
      .child(h_flex().gap(8).items_center()
        .child(div().font_semibold().text_size(12.5).text_color(t.foreground).child(title))
        .child(div().flex_1().min_w(0).truncate().text_color(t.dim).child(name ?? ""))
        .child(div().font_semibold().text_size(12.5).text_color(tone(v ?? 0, t)).child(pct(v))))
      .child(div().p(4).rounded(5).bg(t.chrome).child(graph(hist, t, { bars: 60, w: WIDTH - 32, h: 34 })))
      .child(h_flex().flex_wrap().gap_x(12).gap_y(2).children(facts.filter(([, val]) => val).map(fact)))
      .when(Boolean(extra), (el) => el.child(extra));
    const c = d.cpu ?? {}, g = d.gpu, r = d.ram ?? {};
    // One thin bar per CPU thread.
    const threads = (c.perCore ?? []).length
      ? h_flex().id("threads").h(22).gap(1).items_end().tooltip("Each thread").children(c.perCore.map((v) => div().flex_1().h(Math.max(2, (22 * Math.min(100, v)) / 100)).bg(tone(v, t))))
      : null;
    return box
      .child(h_flex().items_center()
        .child(div().flex_1().font_semibold().text_size(13).text_color(t.foreground).child("System load"))
        .child(div().text_color(t.dim).child(`This computer · last ${minutes} min`)))
      .child(section("CPU", c.name, c.load, d.history?.cpu, [
        ["Speed", c.mhz ? `${(c.mhz / 1000).toFixed(1)} GHz` : null], ["Cores", c.cores ? String(c.cores) : null], ["Threads", c.threads ? String(c.threads) : null],
      ], threads))
      .when(Boolean(g), (el) => el.child(section("GPU", g.name, g.load, d.history?.gpu, [
        ["Memory", g.memTotal ? `${gb(g.memUsed)} of ${gb(g.memTotal)}` : g.memUsed != null ? gb(g.memUsed) : null],
        ["Temp", g.temp != null ? `${Math.round(g.temp)}°C` : null],
        ["Power", g.power != null ? `${Math.round(g.power)}${g.powerLimit ? ` of ${Math.round(g.powerLimit)}` : ""} W` : null],
      ])))
      .child(section("RAM", null, ramPct(r), d.history?.ram, [
        ["Used", r.total ? `${gb(r.used)} of ${gb(r.total)}` : null], ["Committed", r.commitLimit ? `${gb(r.committed)} of ${gb(r.commitLimit)}` : null],
      ]));
  }
}
