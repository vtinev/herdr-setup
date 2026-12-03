// Text and path rules only, nothing here runs a program. node can test this file.

// Opened by their normal app. Everything else opens in the editor, so a click never runs a program.
const IMAGES = new Set("png jpg jpeg gif webp bmp svg ico tif tiff avif heic heif".split(" "));
const MEDIA = new Set("pdf mp4 mkv webm mov avi m4v mp3 wav ogg flac m4a".split(" "));
const extension = (path) => /\.([a-z0-9]+)$/i.exec(path)?.[1].toLowerCase() ?? "";

export const isImage = (path) => IMAGES.has(extension(path));
export const opensInViewer = (path) => isImage(path) || MEDIA.has(extension(path));

/** The path that was clicked: no file://, and no :12:3 or #L12 that Herdr reported as a line. */
export function clickedPath(link) {
  if (link.path) return link.path;
  const raw = link.raw;
  if (/^file:/i.test(raw)) {
    const m = /^file:\/\/[^/?#]*(\/[^?#]*)/i.exec(raw);
    if (!m) throw new Error("This file link can't be read");
    const path = decodeURIComponent(m[1]);
    return /^\/[a-z]:\//i.test(path) ? path.slice(1) : path;
  }
  return link.line ? raw.replace(/(?:#L\d+(?:-L?\d+)?|:\d+(?::\d+|-\d+)?)\.?$/i, "") : raw;
}

const encode = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

export function assertPath(path) {
  if (!path || /[\u0000-\u001f\u007f"]/.test(path)) throw new Error("This path has characters that can't be opened safely");
  return path;
}

export function assertHost(target) {
  if (!/^[a-z0-9_][a-z0-9_.@:-]*$/i.test(target ?? "")) throw new Error("This machine's SSH address can't be used");
  return target;
}

const place = ({ line, column }) => (line > 0 ? `:${line}${column > 0 ? `:${column}` : ""}` : "");

// VS Code reads ssh-remote+<name>; an address with a user or port goes in as hex-encoded JSON.
function sshAuthority(target) {
  if (/^[a-z0-9._-]+$/.test(target)) return `ssh-remote+${target}`;
  const m = /^(?:([^@]+)@)?([^@:]+)(?::(\d+))?$/.exec(target);
  if (!m) throw new Error("This machine's SSH address can't be used");
  const spec = JSON.stringify({ hostName: m[2], ...(m[1] ? { user: m[1] } : {}), ...(m[3] ? { port: Number(m[3]) } : {}) });
  return "ssh-remote+" + Array.from(spec, (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
}

/**
 * The arguments that open `item` in an editor.
 * item: { path, dir, root, line, column, wsl: { distro, user } | null, ssh: string | null }
 */
export function editorArgs(editor, item) {
  const path = assertPath(item.path);
  if (editor === "vscode") {
    const authority = item.wsl ? `wsl+${encode(item.wsl.distro)}` : item.ssh ? sshAuthority(assertHost(item.ssh)) : null;
    if (!authority) return item.dir ? [path] : ["--goto", path + place(item)];
    const uri = `vscode-remote://${authority}${path.split("/").map(encode).join("/")}`;
    return item.dir ? ["--folder-uri", uri] : ["--goto", "--file-uri", uri + place({ line: item.line || 1, column: item.column || 1 })];
  }
  if (item.ssh) return [`ssh://${assertHost(item.ssh)}${path.split("/").map(encode).join("/")}${place(item)}`];
  // The project goes along, so the file opens in that project's window.
  const root = !item.dir && item.root ? [assertPath(item.root)] : [];
  return [...(item.wsl ? ["--wsl", `${item.wsl.user}@${item.wsl.distro}`] : []), ...root, path + place(item)];
}

/** The distro in \\wsl.localhost\Debian\… or \\wsl$\Debian\…, else null. */
export const distroOf = (unc) => /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)\\/i.exec(unc ?? "")?.[1] ?? null;

// PowerShell also ends a quoted text at the curly single quotes.
export const psQuote = (s) => `'${String(s).replace(/['\u2018\u2019\u201a\u201b]/g, "$&$&")}'`;

/** An expression for Start-Process -ArgumentList: every argument in double quotes. */
export const psArgs = (args) => args.map((a) => `($q + ${psQuote(assertPath(a).replace(/\\+$/, (s) => s + s))} + $q)`).join(" + ' ' + ");
