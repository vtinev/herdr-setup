// The sidebar's top bar, with Herdr's logo in the theme's colors: placed with
// { "mod": "project-logos", "props": { "part": "brand" } }. Same buttons as Herdr's own bar.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { layout, run, setShared, shared, window } from "herdr";
import { bloom, glowing } from "./glow.js";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// To the rail, or back to the width it had (as Herdr's own bar does).
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

const button = (t, id, icon, tip, action) => div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6)
  .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).tooltip(tip)
  .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
  .child(svg(`mods/workspace-chrome/${icon}.svg`).size(15));

// With the glow on: the ram as a glowing outline, drawn bigger so the halo has room.
const glowLogo = (t, size) => svg("mods/project-logos/herdr-ram-glow.svg").size(size * 1.75).flex_none().mx(-size * 0.375).text_color(t.accent);

// The logo: an accent tile with the ram in the sidebar's color, so it follows any theme.
export const logo = (t, size) => h_flex().size(size).flex_none().rounded(size / 4).bg(t.accent).items_center().justify_center()
  .child(svg("mods/project-logos/herdr-ram.svg").size(size).text_color(t.chrome));

export function renderBrand(t) {
  const collapsed = narrow();
  return h_flex().size_full().bg(t.chrome).pl(collapsed ? 6 : 14).pr(10).gap(4).items_center().text_size(13.5)
    .when(window()?.platform === "macos" && !window()?.fullscreen && !collapsed, el => el.pl(76))
    .when(!collapsed, el => el.child(h_flex().flex_1().gap(8).items_center()
      .child(glowing() ? glowLogo(t, 20) : logo(t, 20))
      .child(glowing()
        ? div().relative().child(bloom("project-logos", t.accent, 44, 18)).child(div().font_semibold().text_color(t.accent).child("Herdr"))
        : div().font_semibold().text_color(t.foreground).child("Herdr"))))
    .when(!collapsed, el => el.child(button(t, "search", "search", "Search", () => run("mod.open", { name: "picker" }))))
    .when(!(collapsed && window()?.platform === "macos"), el => el.child(button(t, "sidebar-toggle", "sidebar", "Fold the sidebar", toggleSidebar)));
}
