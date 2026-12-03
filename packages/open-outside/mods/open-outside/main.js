// The small menu: open the project in VS Code, Zed or the file manager. The last choice is on top.
// Given props { file, on } it opens that file and closes, so other mods can use it.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { checking, closeOverlay, focused, panes, props, spaces, theme, window } from "herdr";
import { EDITORS, failed, openPath, openProject, prefer, preferred } from "./launch.js";

const folderName = () => ({ windows: "File Explorer", macos: "Finder" }[window()?.platform] ?? "File manager");

// The folder and machine of a pane (the focused one unless given).
function target() {
  const id = props()?.pane ?? focused()?.pane;
  const pane = panes().find((p) => p.pane === id);
  const active = spaces().find((s) => s.active);
  if (!pane?.terminal || !pane.cwd) return { folder: active?.folder ?? null, machine: active?.machine ?? null };
  // A terminal on another machine is named "machine/t7".
  return { folder: pane.cwd, machine: pane.terminal.includes("/") ? pane.terminal.split("/")[0] : active?.machine ?? null };
}

export default class OpenOutside extends View {
  init(_props, cx) {
    this.at = 0;
    this.busy = null;
    this.handle = cx.focus_handle();
    this.target = target();
    const first = preferred();
    this.rows = [...EDITORS].sort((a, b) => (b.id === first) - (a.id === first)).concat({ id: "folder", name: folderName() });
    if (checking()) return;
    const { file, on } = props() ?? {};
    if (file) this.go(cx, file, () => openPath(file, { machine: on ?? null }));
    else this.handle.focus();
  }

  // Stays open until the program has started: closing would stop the work.
  go(cx, label, work) {
    if (this.busy) return;
    this.busy = label;
    cx.notify();
    cx.spawn(async () => {
      try { await work(); } catch (e) { failed(e); }
      if (props()?.overlay) closeOverlay(props().overlay);
    });
  }

  pick(cx, row) {
    const { folder, machine } = this.target;
    if (!row || !folder) return;
    this.go(cx, row.name, async () => {
      await openProject(folder, machine, row.id);
      if (row.id !== "folder") prefer(row.id);
    });
  }

  key(e, cx) {
    if (e.modifiers.control || e.modifiers.platform || e.modifiers.alt) return;
    const n = this.rows.length;
    if (e.key === "down") this.at = (this.at + 1) % n;
    else if (e.key === "up") this.at = (this.at + n - 1) % n;
    else if (e.key === "enter") this.pick(cx, this.rows[this.at]);
    else if (/^[1-9]$/.test(e.key)) this.pick(cx, this.rows[Number(e.key) - 1]);
    else return;
    cx.notify();
  }

  render() {
    const t = theme();
    const box = v_flex().id("open-outside").size_full().p(6).gap(2).bg(t.popover).text_color(t.foreground).text_size(13).track_focus(this.handle);
    if (this.busy) {
      return box.child(h_flex().px(10).h(32).gap(8).items_center().text_color(t.dim)
        .child(svg("mods/open-outside/open.svg").size(12).flex_none().text_color(t.accent))
        .child(div().min_w(0).truncate().child(`Opening ${this.busy}…`)));
    }
    return box.on_key_down((e, cx) => this.key(e, cx))
      .child(v_flex().px(10).pt(6).pb(6).child(div().text_size(11).text_color(t.dim).child("Open project in"))
        .child(div().truncate().text_size(11).text_color(t.muted).child(this.target.folder ?? "No folder here")))
      .children(this.rows.map((r, i) => h_flex().id(`open-${r.id}`).h(32).px(10).gap(9).items_center().rounded(6).cursor_pointer()
        .when(i === this.at, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => this.pick(cx, r))
        .child(svg("mods/open-outside/open.svg").size(13).text_color(i === this.at ? t.accent : t.dim))
        .child(div().flex_1().child(r.name))
        .child(div().text_size(11).text_color(t.dim).child(String(i + 1)))));
  }
}
