// Catppuccin Frappe Night file & folder icon resolver for Herdr's Files panel.
// Uses the official Catppuccin Frappe pastel palette tuned for dark night surfaces.

export const FRAPPE = {
  rosewater: "#f2d5cf",
  flamingo: "#eebebe",
  pink: "#f4b8e4",
  mauve: "#ca9ee6",
  red: "#e78284",
  maroon: "#ea999c",
  peach: "#ef9f76",
  yellow: "#e5c890",
  green: "#a6d189",
  teal: "#81c8be",
  sky: "#99d1db",
  sapphire: "#85c1dc",
  blue: "#8caaee",
  lavender: "#babbf1",
  subtext1: "#b5bfe2",
  subtext0: "#a5adce",
  overlay1: "#838ba7",
  overlay0: "#737994",
};

const FOLDER_COLORS = {
  src: FRAPPE.blue,
  source: FRAPPE.blue,
  app: FRAPPE.blue,
  apps: FRAPPE.blue,
  lib: FRAPPE.blue,
  libs: FRAPPE.blue,
  packages: FRAPPE.blue,
  components: FRAPPE.sapphire,
  ui: FRAPPE.sapphire,
  views: FRAPPE.sapphire,
  pages: FRAPPE.sapphire,
  routes: FRAPPE.sapphire,
  hooks: FRAPPE.teal,
  utils: FRAPPE.teal,
  helpers: FRAPPE.teal,
  scripts: FRAPPE.teal,
  bin: FRAPPE.teal,
  test: FRAPPE.green,
  tests: FRAPPE.green,
  __tests__: FRAPPE.green,
  spec: FRAPPE.green,
  e2e: FRAPPE.green,
  docs: FRAPPE.sky,
  doc: FRAPPE.sky,
  assets: FRAPPE.pink,
  images: FRAPPE.pink,
  img: FRAPPE.pink,
  icons: FRAPPE.pink,
  public: FRAPPE.pink,
  static: FRAPPE.pink,
  styles: FRAPPE.mauve,
  css: FRAPPE.mauve,
  themes: FRAPPE.peach,
  config: FRAPPE.mauve,
  ".config": FRAPPE.mauve,
  ".github": FRAPPE.mauve,
  ".vscode": FRAPPE.blue,
  ".claude": FRAPPE.peach,
  ".gemini": FRAPPE.sapphire,
  mods: FRAPPE.lavender,
  plugins: FRAPPE.lavender,
  layouts: FRAPPE.lavender,
  docker: FRAPPE.blue,
  infra: FRAPPE.maroon,
  terraform: FRAPPE.mauve,
  db: FRAPPE.teal,
  database: FRAPPE.teal,
  migrations: FRAPPE.teal,
  node_modules: FRAPPE.overlay0,
  dist: FRAPPE.overlay0,
  build: FRAPPE.overlay0,
  out: FRAPPE.overlay0,
  target: FRAPPE.overlay0,
  ".next": FRAPPE.overlay0,
  ".cache": FRAPPE.overlay0,
  coverage: FRAPPE.overlay0,
  vendor: FRAPPE.overlay0,
};

const EXACT_FILES = {
  "package.json": ["package", FRAPPE.green],
  "package-lock.json": ["lock", FRAPPE.overlay1],
  "pnpm-lock.yaml": ["lock", FRAPPE.overlay1],
  "yarn.lock": ["lock", FRAPPE.overlay1],
  "bun.lockb": ["lock", FRAPPE.overlay1],
  "bun.lock": ["lock", FRAPPE.overlay1],
  "cargo.toml": ["package", FRAPPE.peach],
  "cargo.lock": ["lock", FRAPPE.overlay1],
  "pyproject.toml": ["package", FRAPPE.sapphire],
  "poetry.lock": ["lock", FRAPPE.overlay1],
  "uv.lock": ["lock", FRAPPE.overlay1],
  "go.mod": ["package", FRAPPE.sky],
  "go.sum": ["lock", FRAPPE.overlay1],
  "makefile": ["package", FRAPPE.peach],
  "cmakelists.txt": ["package", FRAPPE.red],
  "dockerfile": ["docker", FRAPPE.blue],
  "docker-compose.yml": ["docker", FRAPPE.blue],
  "docker-compose.yaml": ["docker", FRAPPE.blue],
  "compose.yml": ["docker", FRAPPE.blue],
  "compose.yaml": ["docker", FRAPPE.blue],
  ".dockerignore": ["docker", FRAPPE.overlay1],
  ".gitignore": ["git", FRAPPE.red],
  ".gitattributes": ["git", FRAPPE.red],
  ".gitmodules": ["git", FRAPPE.red],
  ".editorconfig": ["config", FRAPPE.mauve],
  ".prettierrc": ["config", FRAPPE.pink],
  ".eslintrc": ["config", FRAPPE.mauve],
  "tsconfig.json": ["config", FRAPPE.blue],
  "jsconfig.json": ["config", FRAPPE.yellow],
  "license": ["document", FRAPPE.yellow],
  "license.md": ["document", FRAPPE.yellow],
  "license.txt": ["document", FRAPPE.yellow],
  "readme.md": ["markdown", FRAPPE.sky],
  "agents.md": ["markdown", FRAPPE.peach],
  "claude.md": ["markdown", FRAPPE.peach],
  "changelog.md": ["markdown", FRAPPE.lavender],
};

const EXT_ICONS = {
  // TypeScript & JavaScript
  ts: ["code", FRAPPE.blue],
  mts: ["code", FRAPPE.blue],
  cts: ["code", FRAPPE.blue],
  tsx: ["react", FRAPPE.sky],
  jsx: ["react", FRAPPE.sky],
  js: ["code", FRAPPE.yellow],
  mjs: ["code", FRAPPE.yellow],
  cjs: ["code", FRAPPE.yellow],

  // Systems & Backend
  rs: ["rust", FRAPPE.peach],
  py: ["python", FRAPPE.sapphire],
  pyi: ["python", FRAPPE.sapphire],
  ipynb: ["python", FRAPPE.peach],
  go: ["code", FRAPPE.sky],
  c: ["code", FRAPPE.blue],
  h: ["code", FRAPPE.mauve],
  cpp: ["code", FRAPPE.blue],
  cc: ["code", FRAPPE.blue],
  hpp: ["code", FRAPPE.mauve],
  cs: ["code", FRAPPE.green],
  java: ["code", FRAPPE.peach],
  kt: ["code", FRAPPE.mauve],
  kts: ["code", FRAPPE.mauve],
  swift: ["code", FRAPPE.peach],
  zig: ["code", FRAPPE.yellow],
  rb: ["code", FRAPPE.red],
  php: ["code", FRAPPE.lavender],
  lua: ["code", FRAPPE.blue],
  ex: ["code", FRAPPE.mauve],
  exs: ["code", FRAPPE.mauve],
  dart: ["code", FRAPPE.sky],

  // Web & Styling
  html: ["markup", FRAPPE.peach],
  htm: ["markup", FRAPPE.peach],
  xml: ["markup", FRAPPE.peach],
  vue: ["markup", FRAPPE.green],
  svelte: ["markup", FRAPPE.peach],
  astro: ["markup", FRAPPE.maroon],
  css: ["style", FRAPPE.blue],
  scss: ["style", FRAPPE.pink],
  sass: ["style", FRAPPE.pink],
  less: ["style", FRAPPE.lavender],

  // Data & Config
  json: ["braces", FRAPPE.yellow],
  jsonc: ["braces", FRAPPE.yellow],
  json5: ["braces", FRAPPE.yellow],
  yaml: ["config", FRAPPE.maroon],
  yml: ["config", FRAPPE.maroon],
  toml: ["config", FRAPPE.peach],
  ini: ["config", FRAPPE.subtext0],
  cfg: ["config", FRAPPE.subtext0],
  conf: ["config", FRAPPE.subtext0],
  env: ["lock", FRAPPE.yellow],
  lock: ["lock", FRAPPE.overlay1],

  // Shell & Scripts
  sh: ["terminal", FRAPPE.green],
  bash: ["terminal", FRAPPE.green],
  zsh: ["terminal", FRAPPE.green],
  fish: ["terminal", FRAPPE.green],
  ps1: ["terminal", FRAPPE.sapphire],
  psm1: ["terminal", FRAPPE.sapphire],
  bat: ["terminal", FRAPPE.green],
  cmd: ["terminal", FRAPPE.green],

  // Database
  sql: ["database", FRAPPE.teal],
  db: ["database", FRAPPE.teal],
  sqlite: ["database", FRAPPE.teal],
  sqlite3: ["database", FRAPPE.teal],
  prisma: ["database", FRAPPE.teal],

  // Docs & Text
  md: ["markdown", FRAPPE.lavender],
  mdx: ["markdown", FRAPPE.lavender],
  txt: ["document", FRAPPE.subtext0],
  pdf: ["document", FRAPPE.red],
  csv: ["document", FRAPPE.green],
  tsv: ["document", FRAPPE.green],
  log: ["document", FRAPPE.overlay1],

  // Media & Archives
  png: ["image", FRAPPE.pink],
  jpg: ["image", FRAPPE.pink],
  jpeg: ["image", FRAPPE.pink],
  webp: ["image", FRAPPE.pink],
  gif: ["image", FRAPPE.pink],
  ico: ["image", FRAPPE.pink],
  svg: ["image", FRAPPE.peach],
  zip: ["archive", FRAPPE.peach],
  tar: ["archive", FRAPPE.peach],
  gz: ["archive", FRAPPE.peach],
  tgz: ["archive", FRAPPE.peach],
  "7z": ["archive", FRAPPE.peach],
  rar: ["archive", FRAPPE.peach],
};

export function resolveFileIcon(name, isDir, isOpen) {
  const lower = name.toLowerCase();

  if (isDir) {
    return {
      path: `mods/files/icons/${isOpen ? "folder-open" : "folder-closed"}.svg`,
      color: FOLDER_COLORS[lower] ?? FRAPPE.lavender,
    };
  }

  if (EXACT_FILES[lower]) {
    const [icon, color] = EXACT_FILES[lower];
    return { path: `mods/files/icons/${icon}.svg`, color };
  }

  if (lower.startsWith(".env")) {
    return { path: "mods/files/icons/lock.svg", color: FRAPPE.yellow };
  }

  if (lower.startsWith("dockerfile")) {
    return { path: "mods/files/icons/docker.svg", color: FRAPPE.blue };
  }

  if (lower.endsWith(".d.ts")) {
    return { path: "mods/files/icons/code.svg", color: FRAPPE.sapphire };
  }

  if (/\.(test|spec)\.[^.]+$/.test(lower)) {
    return { path: "mods/files/icons/test.svg", color: FRAPPE.teal };
  }

  const dot = lower.lastIndexOf(".");
  const ext = dot > 0 ? lower.slice(dot + 1) : "";
  if (ext && EXT_ICONS[ext]) {
    const [icon, color] = EXT_ICONS[ext];
    return { path: `mods/files/icons/${icon}.svg`, color };
  }

  return { path: "mods/files/file.svg", color: FRAPPE.subtext0 };
}
