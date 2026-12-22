// Discovers a project's favicon (SVG/PNG/WebP/ICO) locally or on a remote/WSL
// machine and caches it under data/space-favicons/ so GPUI image() can draw it.
import { exec, appHome, window, settings } from "herdr";

const CANDIDATES = [
  "favicon.svg", "favicon.png", "favicon.webp",
  "public/favicon.svg", "public/favicon.png", "public/favicon.webp",
  "app/favicon.svg", "app/favicon.png", "app/icon.svg", "app/icon.png",
  "src/app/favicon.svg", "src/app/favicon.png", "src/app/icon.svg", "src/app/icon.png",
  "apps/web/app/icon.svg", "apps/web/app/icon.png", "apps/web/app/apple-icon.png",
  "apps/web/app/favicon.svg", "apps/web/app/favicon.png", "apps/web/public/favicon.svg", "apps/web/public/favicon.png",
  "apps/frontend/public/favicon.svg", "apps/frontend/public/favicon.png", "apps/client/public/favicon.svg", "apps/client/public/favicon.png",
  "packages/web/public/favicon.svg", "packages/web/public/favicon.png",
  "src/favicon.svg", "src/favicon.png",
  "assets/favicon.svg", "assets/favicon.png", "assets/icon.svg", "assets/icon.png",
  "static/favicon.svg", "static/favicon.png",
  "web/favicon.svg", "web/favicon.png",
  "client/public/favicon.svg", "client/public/favicon.png",
  "frontend/public/favicon.svg", "frontend/public/favicon.png",
  "public/icon.svg", "public/icon.png", "public/logo.svg", "public/logo.png",
  "favicon.ico", "public/favicon.ico", "app/favicon.ico", "src/app/favicon.ico",
  "apps/web/app/favicon.ico", "apps/web/public/favicon.ico",
  "static/favicon.ico", "assets/favicon.ico", "web/favicon.ico",
  "docs/brand/icon.svg",
];

function hashKey(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// In Herdr's WSL mode programs run inside the distro, but this folder is on Windows.
const TO_CACHE = 'case "$1" in [A-Za-z]:*) dir=$(wslpath -u "$1") || exit 1;; *) dir=$1;; esac; mkdir -p "$dir" || exit 1; ';

const cacheDir = () => `${appHome().split("\\").join("/")}/data/space-favicons`;

async function writeLocalBytes(dest, b64) {
  const dir = cacheDir();
  if (window()?.platform === "windows" && !settings().wsl) {
    const ps = `[IO.Directory]::CreateDirectory('${dir.replace(/'/g, "''")}') | Out-Null; [IO.File]::WriteAllBytes('${dest.replace(/'/g, "''")}', [Convert]::FromBase64String('${b64}'))`;
    const r = await exec("powershell", ["-NoProfile", "-Command", ps]);
    return r.code === 0;
  }
  const r = await exec("sh", ["-c", TO_CACHE + 'printf "%s" "$3" | base64 -d > "$dir/$2"', "fav", dir, dest.slice(dir.length + 1), b64]);
  return r.code === 0;
}

export async function resolveProjectFavicon(folder, on) {
  if (!folder) return null;
  const k = hashKey(`${on ?? "local"}:${folder}`);
  const dir = cacheDir();

  if (!on && window()?.platform === "windows" && !settings().wsl) {
    const list = CANDIDATES.map(c => `'${c}'`).join(",");
    const ps = `$root='${folder.replace(/'/g, "''")}'; $dir='${dir.replace(/'/g, "''")}'; [IO.Directory]::CreateDirectory($dir)|Out-Null; foreach($c in @(${list})){ $p=Join-Path $root $c; if(Test-Path -LiteralPath $p -PathType Leaf){ $ext=[IO.Path]::GetExtension($p).TrimStart('.').ToLower(); $out=Join-Path $dir ('${k}.'+$ext); [IO.File]::WriteAllBytes($out,[IO.File]::ReadAllBytes($p)); Write-Output $ext; break } }`;
    const r = await exec("powershell", ["-NoProfile", "-Command", ps]).catch(() => null);
    const ext = r?.code === 0 ? r.stdout.trim() : "";
    return ext ? `data/space-favicons/${k}.${ext}` : null;
  }

  const search = CANDIDATES.join(" ");
  if (!on && settings().wsl) {
    const copy = `${TO_CACHE}for c in ${search}; do if [ -f "$2/$c" ]; then ext=$(printf "%s" "\${c##*.}" | tr A-Z a-z); cp "$2/$c" "$dir/$3.$ext" && printf "%s" "$ext"; exit; fi; done`;
    const r = await exec("sh", ["-c", copy, "fav", dir, folder, k]).catch(() => null);
    const ext = r?.code === 0 ? r.stdout.trim() : "";
    return ext ? `data/space-favicons/${k}.${ext}` : null;
  }

  // POSIX / WSL / remote machine: locate first existing candidate under 512KB and base64 it.
  const sh = `for c in ${search}; do if [ -f "$1/$c" ]; then sz=$(wc -c < "$1/$c" 2>/dev/null || echo 999999); if [ "$sz" -gt 0 ] && [ "$sz" -le 524288 ]; then ext=\${c##*.}; printf "%s\\n" "$ext"; base64 < "$1/$c" | tr -d '\\r\\n'; exit 0; fi; fi; done`;
  const r = await exec("sh", ["-c", sh, "fav", folder], { on }).catch(() => null);
  if (!r || r.code !== 0 || !r.stdout.trim()) return null;
  const nl = r.stdout.indexOf("\n");
  if (nl < 0) return null;
  const ext = r.stdout.slice(0, nl).trim().toLowerCase();
  const b64 = r.stdout.slice(nl + 1).trim();
  if (!ext || !b64) return null;
  const dest = `${dir}/${k}.${ext}`;
  const ok = await writeLocalBytes(dest, b64);
  return ok ? `data/space-favicons/${k}.${ext}` : null;
}
