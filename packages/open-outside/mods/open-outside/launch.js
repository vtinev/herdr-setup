// Finds the clicked file on its own machine, then opens it in an editor or its normal app.
import { exec, hc, notify, settings, shared, setShared, spaces, window } from "herdr";
import { assertPath, distroOf, editorArgs, isImage, opensInViewer, psArgs, psQuote } from "./paths.js";

const CHOICE = "open-outside.editor";
export const EDITORS = [{ id: "vscode", name: "VS Code" }, { id: "zed", name: "Zed" }];
export const preferred = () => (EDITORS.some((e) => e.id === shared(CHOICE)) ? shared(CHOICE) : "vscode");
export const prefer = (id) => setShared(CHOICE, id);

const isWindows = () => window()?.platform === "windows";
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
  if (isPosix(machine)) {
    const projects = spaces().filter((s) => (s.machine ?? null) === (machine ?? null) && s.folder).map((s) => s.folder);
    const r = ok(await exec("sh", ["-c", FIND, "open", path, cwd ?? "", ...projects], { on: machine, timeout: 10000 }), "Not found");
    const [kind, abs, real, root, user, boot, distroRoot, win] = r.stdout.split("\n");
    return { path: abs, real, dir: kind === "d", root, user, boot, distro: distroOf(distroRoot), win: win || null };
  }
  // Windows paths, on this computer.
  const r = ok(await powershell(`
    $p = ${psQuote(path)}; $c = ${psQuote(cwd ?? "")}
    if ($p -match '^~[\\\\/]') { $p = Join-Path $HOME $p.Substring(2) }
    if (-not [IO.Path]::IsPathRooted($p)) { $p = Join-Path $c $p }
    if (-not (Test-Path -LiteralPath $p)) { throw ('Not found: ' + $p) }
    $i = Get-Item -LiteralPath $p -Force
    if ($i.PSIsContainer) { 'd' } else { 'f' }
    $i.FullName
    $d = if ($i.PSIsContainer) { $i } else { $i.Directory }
    while ($d -and -not (Test-Path -LiteralPath (Join-Path $d.FullName '.git'))) { $d = $d.Parent }
    if ($d) { $d.FullName } else { '' }`), "Not found");
  const [kind, abs, root] = r.stdout.split(/\r?\n/);
  return { path: abs, real: abs, dir: kind === "d", root: root ?? "", win: abs };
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

const PROGRAMS = {
  vscode: {
    windows: ["$env:LOCALAPPDATA/Programs/Microsoft VS Code/Code.exe", "$env:ProgramFiles/Microsoft VS Code/Code.exe"],
    cli: ["code", "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"],
  },
  zed: {
    windows: ["$env:LOCALAPPDATA/Programs/Zed/bin/Zed.exe", "$env:ProgramFiles/Zed/bin/Zed.exe"],
    cli: ["zed", "zeditor", "/Applications/Zed.app/Contents/MacOS/cli"],
  },
};

const MISSING = 3;
const RUN_FIRST = `n=$1; shift; exe=; while [ "$n" -gt 0 ]; do [ -z "$exe" ] && command -v "$1" >/dev/null 2>&1 && exe=$1; shift; n=$((n-1)); done
[ -n "$exe" ] || exit ${MISSING}
"$exe" "$@"`;

async function startEditor(id, item) {
  const args = editorArgs(id, item), { windows, cli } = PROGRAMS[id];
  if (isWindows()) {
    const list = windows.map((w) => { const [root, ...rest] = w.split("/"); return `(Join-Path ${root} ${psQuote(rest.join("\\"))})`; }).join(", ");
    return powershell(`
      $exe = @(${list}) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
      if (-not $exe) { exit ${MISSING} }
      Remove-Item Env:ELECTRON_RUN_AS_NODE, Env:VSCODE_IPC_HOOK_CLI -ErrorAction SilentlyContinue
      Start-Process -FilePath $exe${id === "zed" ? " -WindowStyle Hidden" : ""} -ArgumentList (${psArgs(args)})`);
  }
  return exec("sh", ["-c", RUN_FIRST, "open", String(cli.length), ...cli, ...args], { timeout: 20000 });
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
  return ok(await exec(window()?.platform === "macos" ? "open" : "xdg-open", [item.real]), "No app opens this file");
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
  return ok(await exec(window()?.platform === "macos" ? "open" : "xdg-open", [item.path]), "The folder didn't open");
}

export const failed = (e) => notify({ title: "Couldn't open it", body: String(e?.message ?? e), level: "error" });
