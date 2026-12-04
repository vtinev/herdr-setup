// Modified from Herdr's shipped `pane` mod under the Apache License 2.0:
// shortens WSL/remote POSIX home paths (`/home/<user>`, `/Users/<user>`) to `~`,
// takes on a full-screen program's color, shows a live git branch badge on each pane, adds a 1-click `↓ Bottom` pill when scrolled up,
// and an Open Outside button when that mod is installed.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { appHome, home, layout, openOverlay, panes, props, run, theme } from "herdr";
import { edge, glowing } from "./glow.js";
import * as fs from "fs/promises";

// Some themes already have see-through colors (#rrggbbaa); leave those as they are.
const fade = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);

function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter(child => !child.hidden);
    children = [visible.find(child => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  if (h && (cwd === h || cwd.startsWith(h + "/") || cwd.startsWith(h + "\\"))) {
    return cwd === h ? "~" : "~" + cwd.slice(h.length).replace(/\\/g, "/");
  }
  const posixHome = /^\/(?:home|Users)\/[^/]+(?=\/|$)/.exec(cwd);
  if (posixHome) return cwd.length === posixHome[0].length ? "~" : "~" + cwd.slice(posixHome[0].length);
  if (cwd === "/root") return "~";
  if (cwd.startsWith("/root/")) return "~" + cwd.slice(5);
  return cwd;
}

function programInk(theme, background) {
  const rgb = [1, 3, 5].map(i => parseInt(background.slice(i, i + 2), 16));
  const linear = channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const light = 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const black = (light + 0.05) / 0.05;
  const white = 1.05 / (light + 0.05);
  const ink = black >= white ? 0 : 255;
  const mix = weight => "#" + rgb.map(channel =>
    Math.round(channel + (ink - channel) * weight).toString(16).padStart(2, "0")
  ).join("");
  const foreground = mix(1);
  return {
    ...theme, raised: mix(0.12), border: mix(0.2), foreground, muted: foreground, dim: mix(0.78), hover: mix(0.12),
    accent: foreground, working: foreground, blocked: foreground, done: foreground,
  };
}

export default class PanePlus extends View {
  init(_props, cx) {
    this.hovered = false;
    this.opener = false;
    cx.spawn(async (cx) => {
      this.opener = Boolean(await fs.exists(`${appHome().split("\\").join("/")}/mods/open-outside/main.js`).catch(() => false));
      cx.notify();
    });
  }

  me() {
    return panes().find((p) => p.pane === props()?.pane);
  }

  button(t, id, iconName, tip, command, args, act = () => run(command, args)) {
    return div()
      .id(id)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .tooltip(tip)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        act();
      })
      .child(svg(`mods/pane-plus/${iconName}.svg`).size(14));
  }

  render() {
    const p = this.me();
    if (!p) return div();
    // Set while a full-screen program fills the pane; Herdr paints it behind this header.
    const background = p.program_background;
    const t = background ? programInk(theme(), background) : theme();
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const pic = icon(p.program, 14, p.focused ? t.accent : t.dim);
    const st = p.status;
    const pane = p.pane;
    const bottom = paneFrame(layout())?.header?.position === "bottom";
    const scrolledUp = (p.scroll?.from_bottom ?? 0) > 0;

    return h_flex()
      .id(`pane-head-${pane}`)
      .size_full()
      .px(10)
      .gap(7)
      .items_center()
      .when(!background, el => el.bg(p.focused ? t.surface : t.background))
      .when(bottom, el => el.border_t(1))
      .when(!bottom, el => el.border_b(1))
      .when(p.focused && glowing(), el => el.relative().child(edge("pane-plus", t.accent, "bottom")))
      .border_color(t.border)
      .text_size(12)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(pic), (el) => el.child(pic))
      .child(div().flex_none().truncate().max_w(220).font_medium().text_color(p.focused ? t.foreground : t.muted).child(name))
      .when(Boolean(p.cwd), el => el.child(div().min_w(0).truncate().text_color(t.dim).child(folder(p.cwd))))
      .when(Boolean(p.branch), el =>
        el.child(
          h_flex().flex_none().h(18).px(6).gap(4).items_center().rounded(4).bg(t.raised).text_size(10.5).text_color(t.muted)
            .child(svg("mods/workspace-chrome/branch.svg").size(10).text_color(t.accent))
            .child(div().max_w(130).truncate().child(p.branch))
        )
      )
      .child(div().flex_1())
      .when(scrolledUp && Boolean(p.terminal), el =>
        el.child(
          div().id(`ph-bot-${pane}`).flex_none().px(6).h(18).flex().items_center().rounded(4).cursor_pointer()
            .bg(t.raised).border_1().border_color(t.border).text_size(10).text_color(t.accent)
            .hover(s => s.bg(t.hover))
            .tooltip("Scroll back to bottom")
            .on_click((_e, cx) => {
              cx.stop_propagation();
              run("terminal.scroll", { to: "bottom", terminal: p.terminal });
            })
            .child("↓ Live")
        )
      )
      .when(st === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
      .when(st === "blocked", el => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(fade(t.blocked, "26")).text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", el => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      .when(this.hovered, el => el
        .when(this.opener && Boolean(p.terminal), el => el.child(this.button(t, `ph-o-${pane}`, "open", "Open project in VS Code or Zed", null, null,
          () => openOverlay({ mod: "open-outside", kind: "popup", width: 300, height: 166, props: { pane } }))))
        .child(this.button(t, `ph-r-${pane}`, "split-right", "Split right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `ph-d-${pane}`, "split-down", "Split down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", p.zoomed ? "Unzoom pane" : "Zoom pane", "pane.zoom", { pane }))
        .child(this.button(t, `ph-x-${pane}`, "close", "Close pane", "pane.close", { pane })));
  }
}
