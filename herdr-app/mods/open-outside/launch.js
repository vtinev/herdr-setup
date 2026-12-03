// Finds the clicked file on its own machine, then opens it in an editor or its normal app.
import { appHome, exec, hc, notify, settings, shared, setShared, spaces, window } from "herdr";
import { assertPath, distroOf, editorArgs, isImage, opensInViewer, psArgs, psQuote } from "./paths.js";

const CHOICE = "open-outside.editor";
export const EDITORS = [{ id: "vscode", name: "VS Code" }, { id: "zed", name: "Zed" }];
export const preferred = () => (EDITORS.some((e) => e.id === shared(CHOICE)) ? shared(CHOICE) : "vscode");
export const prefer = (id) => setShared(CHOICE, id);

// window() is null until Herdr's window is ready; Herdr's own folder tells the system too.
export const platform = () => window()?.platform ?? (/^[a-z]:|^\\\\/i.test(appHome()) ? "windows" : appHome().startsWith("/Users/") ? "macos" : "linux");
const isWindows = () => platform() === "windows";
// In Herdr's WSL mode "this computer" is the distro.
const isPosix = (machine) => Boolean(machine) || !isWindows() || Boolean(settings().wsl);

const ok = (r, what) => {
  if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().split(/\r?\n/)[0] || what);
  return r;
};

const powershell = (script) => exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
  `[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); $ErrorActionPreference = 'Stop'; $q = [string][char]34; try { ${script} } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }`], { timeout: 20000 });

// A relative path is tried in the terminal's folder, then in its Git project. An agent may mean
// another project, so last come the folders up to two levels down and the open spaces ("$@"):
// opened only when they agree on one file.
const FIND = `
p=$1 cwd=$2; shift 2
case $p in "~") p=$HOME;; "~/"*) p=$HOME/\${p#"~/"};; esac
[ -n "$cwd" ] && cd "$cwd" 2>/dev/null
top=$(git rev-parse --show-toplevel 2>/dev/null)
found=
for c in "$p" "$top/$p"; do [ -e "$c" ] && { found=$c; break; }; done
if [ -z "$found" ]; then
  case $p in /*|.|..|./*|../*) ;; *)
    first= many=
    set -- "$@" ./* ./*/*
    for d in "$@"; do
      [ -e "$d/$p" ] || continue
      r=$(realpath "$d/$p" 2>/dev/null) || continue
      [ -z "$first" ] && first=$r
      [ "$r" = "$first" ] || many=1
    done
    [ -z "$many" ] || { echo "Found in more than one project: $p" >&2; exit 1; }
    found=$first;;
  esac
fi
[ -n "$found" ] || { echo "Not found: $p" >&2; exit 1; }
if [ -d "$found" ]; then kind=d; abs=$(cd "$found" && pwd); base=$abs
else kind=f; base=$(cd "$(dirname "$found")" && pwd) || exit 1; abs=\${base%/}/$(basename "$found"); fi
real=$(realpath "$abs" 2>/dev/null || printf %s "$abs")
printf '%s\\n%s\\n%s\\n' "$kind" "$abs" "$real"
(cd "$base" && git rev-parse --show-toplevel 2>/dev/null) || echo
id -un
cat /proc/sys/kernel/random/boot_id 2>/dev/null || echo
command -v wslpath >/dev/null 2>&1 && { wslpath -w /; wslpath -w "$real"; }
exit 0`;

async function find(path, cwd, machine) {
  assertPath(path);
  const projects = spaces().filter((s) => (s.machine ?? null) === (machine ?? null) && s.folder).map((s) => s.folder);
  if (isPosix(machine)) {
    const r = ok(await exec("sh", ["-c", FIND, "open", path, cwd ?? "", ...projects], { on: machine, timeout: 10000 }), "Not found");
    const [kind, abs, real, root, user, boot, distroRoot, win] = r.stdout.split("\n");
    return { path: abs, real, dir: kind === "d", root, user, boot, distro: distroOf(distroRoot), win: win || null };
  }
  // Windows paths, on this computer. Git Bash prints C:\ as /c/.
  const r = ok(await powershell(`
    $p = ${psQuote(path.replace(/^\/([a-z])\//i, "$1:/"))}; $c = ${psQuote(cwd ?? "")}
    if ($p -eq '~') { $p = $HOME } elseif ($p -match '^~[\\\\/]') { $p = Join-Path $HOME $p.Substring(2) }
    function Top($d) { while ($d -and -not (Test-Path -LiteralPath (Join-Path $d.FullName '.git'))) { $d = $d.Parent }; $d }
    $found = $null
    if ([IO.Path]::IsPathRooted($p)) { if (Test-Path -LiteralPath $p) { $found = $p } }
    else {
      $near = @()
      if ($c -and (Test-Path -LiteralPath $c -PathType Container)) {
        $near += $c
        $top = Top (Get-Item -LiteralPath $c -Force)
        if ($top) { $near += $top.FullName }
      }
      foreach ($d in $near) { $try = Join-Path $d $p; if (Test-Path -LiteralPath $try) { $found = $try; break } }
      if (-not $found -and $p -notmatch '^\\.{1,2}([\\\\/]|$)') {
        $more = @(${projects.map(psQuote).join(", ")})
        if ($near) {
          $one = @(Get-ChildItem -LiteralPath $near[0] -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
          $more += $one
          $more += @($one | ForEach-Object { Get-ChildItem -LiteralPath $_ -Directory -ErrorAction SilentlyContinue } | ForEach-Object { $_.FullName })
        }
        $hits = @($more | Where-Object { $_ } | ForEach-Object { Join-Path $_ $p } | Where-Object { Test-Path -LiteralPath $_ } | ForEach-Object { (Get-Item -LiteralPath $_ -Force).FullName } | Sort-Object -Unique)
        if ($hits.Count -gt 1) { throw ('Found in more than one project: ' + $p) }
        if ($hits.Count) { $found = $hits[0] }
      }
    }
    if (-not $found) { throw ('Not found: ' + $p) }
    $i = Get-Item -LiteralPath $found -Force
    if ($i.PSIsContainer) { 'd' } else { 'f' }
    $i.FullName
    $d = Top $(if ($i.PSIsContainer) { $i } else { $i.Directory })
    if ($d) { $d.FullName } else { '' }
    $t = @($i.Target)[0]
    if ($i.LinkType -eq 'SymbolicLink' -and $t) { if ([IO.Path]::IsPathRooted($t)) { $t } else { [IO.Path]::GetFullPath((Join-Path (Split-Path $i.FullName) $t)) } } else { $i.FullName }`), "Not found");
  const [kind, abs, root, real] = r.stdout.split(/\r?\n/);
  return { path: abs, real, dir: kind === "d", root, win: real };
}

const BOOT = "/proc/sys/kernel/random/boot_id";

// Where the file is, seen from this computer.
async function locate(path, cwd, machine) {
  const f = await find(path, cwd, machine);
  const item = { ...f, wsl: null, ssh: null };
  if (isWindows() && isPosix(machine) && f.distro) {
    // Another PC's WSL can have the same distro name, so the boot id must match this PC's WSL.
    const mine = !machine || (f.boot && (await exec("wsl.exe", ["-d", f.distro, "--exec", "cat", BOOT], { timeout: 10000 }).catch(() => null))?.stdout.trim() === f.boot);
    if (mine) {
      // /mnt/c/… is a Windows folder: open it as one.
      const onDrive = /^[a-z]:\\/i.test(f.win ?? "");
      return onDrive ? { ...item, path: f.win, root: "" } : { ...item, wsl: { distro: f.distro, user: f.user } };
    }
  }
  if (!machine) return item;
  const entry = JSON.parse(ok(await hc(["machine", "ls", "--json"]), "Can't read the machine list").stdout).machines?.find((m) => m.name === machine);
  if (!entry?.target || entry.via) throw new Error(`${machine} can't be reached over plain SSH`);
  return { ...item, win: null, ssh: entry.target };
}

// windows: the usual folders, then the PATH (a "code" there sits in a bin folder next to Code.exe).
const PROGRAMS = {
  vscode: {
    windows: ["$env:LOCALAPPDATA/Programs/Microsoft VS Code/Code.exe", "$env:ProgramFiles/Microsoft VS Code/Code.exe"],
    path: "Get-Command code.cmd, Code.exe -CommandType Application -ErrorAction SilentlyContinue | ForEach-Object { $_.Source; Join-Path (Split-Path (Split-Path $_.Source)) 'Code.exe' } | Where-Object { $_ -like '*.exe' }",
    cli: ["code", "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code", "~/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
      "/snap/bin/code", "/var/lib/flatpak/exports/bin/com.visualstudio.code", "~/.local/share/flatpak/exports/bin/com.visualstudio.code", "code-oss"],
  },
  zed: {
    windows: ["$env:LOCALAPPDATA/Programs/Zed/bin/Zed.exe", "$env:ProgramFiles/Zed/bin/Zed.exe"],
    path: "Get-Command zed.exe -CommandType Application -ErrorAction SilentlyContinue | ForEach-Object { $_.Source }",
    cli: ["zed", "zeditor", "zed-editor", "/Applications/Zed.app/Contents/MacOS/cli", "~/Applications/Zed.app/Contents/MacOS/cli", "~/.local/bin/zed",
      "/var/lib/flatpak/exports/bin/dev.zed.Zed", "~/.local/share/flatpak/exports/bin/dev.zed.Zed"],
  },
};

const MISSING = 3;
// The first program that exists, without waiting for it to close: a viewer or editor may stay open,
// and Herdr ends what runs too long. An error in the first moments is reported.
const START = `n=$1; shift; exe=
while [ "$n" -gt 0 ]; do
  p=$1; shift; n=$((n-1))
  case $p in "~/"*) p=$HOME/\${p#"~/"};; esac
  [ -z "$exe" ] && command -v "$p" >/dev/null 2>&1 && exe=$p
done
[ -n "$exe" ] || exit ${MISSING}
if command -v setsid >/dev/null 2>&1; then setsid "$exe" "$@" </dev/null >/dev/null 2>&1 &
else nohup "$exe" "$@" </dev/null >/dev/null 2>&1 & fi
pid=$!
for i in 1 2 3 4 5 6 7 8; do
  kill -0 "$pid" 2>/dev/null || { wait "$pid" && exit 0; echo "\${exe##*/} reported an error" >&2; exit 1; }
  sleep 0.2
done
exit 0`;
const start = (programs, args) => exec("sh", ["-c", START, "open", String(programs.length), ...programs, ...args], { timeout: 20000 });
const desktop = () => (platform() === "macos" ? "open" : "xdg-open");

async function startEditor(id, item) {
  const args = editorArgs(id, item), { windows, path, cli } = PROGRAMS[id];
  if (isWindows()) {
    const list = windows.map((w) => { const [root, ...rest] = w.split("/"); return `(Join-Path ${root} ${psQuote(rest.join("\\"))})`; }).join(", ");
    return powershell(`
      $exe = @(${list}) + @(${path}) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
      if (-not $exe) { exit ${MISSING} }
      Remove-Item Env:ELECTRON_RUN_AS_NODE, Env:VSCODE_IPC_HOOK_CLI -ErrorAction SilentlyContinue
      Start-Process -FilePath $exe${id === "zed" ? " -WindowStyle Hidden" : ""} -ArgumentList (${psArgs(args)})`);
  }
  return start(cli, args);
}

async function edit(item, id = null) {
  const first = id ?? preferred();
  let r = await startEditor(first, item);
  // Not asked for by name: use the other editor when this one isn't installed.
  if (r.code === MISSING && !id) r = await startEditor(EDITORS.find((e) => e.id !== first).id, item);
  if (r.code === MISSING) throw new Error(id ? `${EDITORS.find((e) => e.id === id).name} isn't installed` : "VS Code or Zed isn't installed");
  ok(r, "The editor didn't start");
}

// Photos asks about every file on the WSL share, so it gets a copy in the Windows temp folder. Read-only,
// so an edit can't be saved to the copy by mistake. A changed image gets a new copy; old ones go after a day.
const COPY = `
  $i = Get-Item -LiteralPath $f -Force
  $base = Join-Path $env:TEMP 'open-outside'
  $sha = [Security.Cryptography.SHA1]::Create()
  $key = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($f + '|' + $i.LastWriteTimeUtc.Ticks + '|' + $i.Length))).Replace('-', '')
  $dir = Join-Path $base $key
  if (Test-Path -LiteralPath $base) {
    Get-ChildItem -LiteralPath $base -Directory | Where-Object { $_.Name -match '^[0-9A-F]{40}$' -and $_.Name -ne $key -and $_.CreationTime -lt (Get-Date).AddDays(-1) } |
      Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  }
  $to = Join-Path $dir $i.Name
  if (-not (Test-Path -LiteralPath $to)) {
    [void][IO.Directory]::CreateDirectory($dir)
    $part = Join-Path $dir ([guid]::NewGuid().ToString())
    [IO.File]::Copy($f, $part)
    [IO.File]::Move($part, $to)
    [IO.File]::SetAttributes($to, 'ReadOnly')
  }
  $f = $to;`;

// The real file, so a link named photo.png can't start a program.
async function view(item) {
  if (isWindows()) {
    const copy = item.wsl && isImage(item.win) ? COPY : "";
    return ok(await powershell(`$f = ${psQuote(assertPath(item.win))}; ${copy} [void][Diagnostics.Process]::Start($f)`), "No app opens this file");
  }
  return ok(await start([desktop()], [item.real]), `${desktop()} isn't available`);
}

const viewable = (item) => !item.dir && !item.ssh && opensInViewer(isWindows() ? item.win ?? "" : item.real);

export async function openPath(path, { cwd = null, machine = null, line = 0, column = 0 } = {}) {
  const item = { ...await locate(path, cwd, machine), line, column };
  if (viewable(item)) await view(item); else await edit(item);
}

/** Opens the Git project around `folder` (or the folder itself). editor: an EDITORS id, or "folder". */
export async function openProject(folder, machine, editor) {
  let item = await locate(folder, null, machine);
  if (item.root && item.root !== item.path) item = await locate(item.root, null, machine);
  if (editor !== "folder") return edit(item, editor);
  if (item.ssh) throw new Error("Folders on SSH machines open in an editor only");
  if (isWindows()) return ok(await powershell(`Start-Process explorer.exe -ArgumentList (${psArgs([item.win])})`), "Explorer didn't open");
  return ok(await start([desktop()], [item.path]), `${desktop()} isn't available`);
}

export const failed = (e) => notify({ title: "Couldn't open it", body: String(e?.message ?? e), level: "error" });
