// Phosphor glow: soft halos drawn with blurred one-color SVGs that take the theme's colors.
// On only when the active layout has a switch named "phosphor_glow" turned on (Amber Phosphor
// does), so this mod looks normal in any other layout. This file is the same in every mod that glows.
import { div, svg } from "gpui-kit";
import { layoutOptions } from "herdr";

export const glowing = () => layoutOptions()?.phosphor_glow === true;

/** A dot of `size` px in `color`, with a halo around it when the glow is on. */
export function dot(mod, color, size) {
  const core = div().size(size).rounded(size / 2).bg(color);
  if (!glowing()) return core;
  const h = size * 4;
  return div().relative().size(size).flex_none()
    .child(svg(`mods/${mod}/glow-dot.svg`).absolute().size(h).left(-(h - size) / 2).top(-(h - size) / 2).text_color(color))
    .child(core.absolute().left(0).top(0));
}

/**
 * A glowing line along one edge of a relative parent: "bottom" (horizontal, as wide as the parent)
 * or "left" (vertical; give the parent's height in px, since an image keeps its own shape otherwise).
 */
export function edge(mod, color, side, height = 44) {
  if (side === "left") return svg(`mods/${mod}/glow-vbar.svg`).absolute().left(-height * 0.2 + 1).top(0).w(height * 0.4).h(height).text_color(color);
  return svg(`mods/${mod}/glow-hbar.svg`).absolute().left(0).right(0).bottom(-11).h(24).w_full().text_color(color);
}

/** A soft bloom behind something w x h px, placed first in its relative parent. */
export const bloom = (mod, color, w, h) => svg(`mods/${mod}/glow-blob.svg`).absolute().left(-w / 4).top(-h / 2).w(w * 1.5).h(h * 2).opacity(0.45).text_color(color);
