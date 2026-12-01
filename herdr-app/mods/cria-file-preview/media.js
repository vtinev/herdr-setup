// Pictures for image(), which reads only from the Herdr home: a local file is
// copied into data/cria-file-preview/, named by its path and modification time; a
// web image, once the person asked, is downloaded there (https only, 5 MB,
// 10 s, image types only). Each is measured: sips on macOS, `file` on Linux, WPF on
// Windows, the SVG's own width/height or viewBox.
import { exec, appHome, window } from "herdr";
import { extension } from "./kinds.js";
import { svgSize } from "./svg-size.js";
import { imageExtension } from "./mime.js";
import { programs, pictureSize } from "./programs.js";
import { readText } from "./viewers/text.js";

const DIR = () => `${appHome().split("\\").join("/")}/data/cria-file-preview`;
const here = () => programs(window()?.platform);

// A short, stable name for a path (FNV-1a).
export function key(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// Size in pixels of a cached picture, by its name in data/cria-file-preview/.
async function measure(name) {
  const file = `${DIR()}/${name}`;
  if (name.endsWith(".svg")) return svgSize(await readText(file));
  return pictureSize((await exec(...here().size(file))).stdout);
}

async function picture(name) {
  const size = await measure(name);
  if (!(size.width > 0 && size.height > 0)) throw new Error("This image format can't be shown");
  return { path: `data/cria-file-preview/${name}`, ...size };
}

/** Resolves { path (for image()), width, height } for a local or remote/WSL picture. */
export async function stageImage(file, on = null) {
  if (on) {
    const ext = extension(file) || "png";
    const k = key(`${on}:${file}`);
    const name = `${k}.${ext}`;
    const dest = `${DIR()}/${name}`;
    const r = await exec("sh", ["-c", 'base64 < "$1" | tr -d "\\r\\n"', "img", file], { on });
    if (r.code !== 0 || !r.stdout.trim()) throw new Error(r.stderr.trim() || "Cannot read remote image");
    const b64 = r.stdout.trim();
    if (window()?.platform === "windows") {
      const ps = `[IO.Directory]::CreateDirectory('${DIR().replace(/'/g, "''")}')|Out-Null; [IO.File]::WriteAllBytes('${dest.replace(/'/g, "''")}', [Convert]::FromBase64String('${b64}'))`;
      const w = await exec("powershell", ["-NoProfile", "-Command", ps]);
      if (w.code !== 0) throw new Error(w.stderr.trim() || "Cannot cache remote image");
    } else {
      const w = await exec("sh", ["-c", 'mkdir -p "$1" && printf "%s" "$3" | base64 -d > "$2"', "img", DIR(), dest, b64]);
      if (w.code !== 0) throw new Error(w.stderr.trim() || "Cannot cache remote image");
    }
    return picture(name);
  }
  const r = await exec(...here().stage(file, DIR(), key(file), extension(file)));
  if (r.code !== 0) throw new Error(r.stderr.trim() || "Cannot read this image");
  return picture(r.stdout.trim());
}

/** The same for a web image: downloaded, then kept only when it is an image. */
export async function fetchImage(url) {
  const k = key(url), r = await exec(...here().fetch(url, DIR(), k));
  if (r.code !== 0) throw new Error(r.stderr.trim() || "Download failed");
  const ext = imageExtension(r.stdout.trim()), tmp = `${DIR()}/${k}.download`;
  if (!ext) { await exec(...here().remove(tmp)); throw new Error(`Not an image (${r.stdout.trim()})`); }
  const kept = `${DIR()}/${k}.${ext}`;
  await exec(...here().move(tmp, kept));
  return picture(`${k}.${ext}`).catch(async (e) => { await exec(...here().remove(kept)); throw e; });
}

/** Drops cached pages and pictures older than two weeks. */
export function pruneCache() {
  return exec(...here().prune(DIR())).catch(() => null);
}
