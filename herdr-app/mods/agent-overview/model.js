export const columns = width => width >= 1120 ? 3 : width >= 740 ? 2 : 1;

export function descendants(node) {
  return [node, ...node.children.flatMap(descendants)];
}

export function filterRoots(roots, filter) {
  return filter === "all" ? roots : roots.filter(n => descendants(n).some(x => x.status === filter));
}

function simpleTitle(value) {
  return (value || "").replace(/^[\s⠁-⣿✳✻✶✽✢✦⏺●◐◑◒◓]+/u, "").split(" | ")[0].trim();
}

function project(cwd, space) {
  return cwd?.match(/(?:^|[\\/])projects[\\/]+([^\\/]+)/i)?.[1] || space?.trim() || "Workspace";
}

export function buildForest(agents, terminals, panes, events, now) {
  const byPane = new Map(panes.map(p => [p.pane,p]));
  const live = new Map(terminals.filter(t => t.state === "live").map(t => [t.address,t]));
  const nodes = new Map(), sessions = new Map(), roots = [], unlinked = [];
  function add(a) {
    const p = byPane.get(a.pane), cwd = p?.cwd || a.cwd;
    const title = simpleTitle(a.pane_name || a.name || a.title || a.template);
    const node = {id:a.address, pane:a.pane, address:a.address, space:a.space, spaceName:a.space_name,
      cwd, sessionTitle:simpleTitle(a.title), branch:p?.branch, project:project(cwd,a.space_name), program:a.program,
      title:title || a.program?.name || "Untitled session", since:a.since,
      status:a.status === "error" ? "blocked" : a.status || "idle", children:[], activity:[]};
    nodes.set(node.id,node);
    return node;
  }
  for (const a of agents) add(a);
  // Only include live terminal descendants of an agent. Never list unrelated shells.
  const children = new Map();
  for (const t of live.values()) {
    if (!children.has(t.parent)) children.set(t.parent,[]);
    children.get(t.parent).push(t);
  }
  for (const node of nodes.values()) {
    for (const child of children.get(node.id) || []) if (!nodes.has(child.address)) add(child);
  }
  function attach(child, parent) {
    for (let p = parent; p; p = p.owner) if (p === child) return false;
    child.owner = parent;
    parent.children.push(child);
    return true;
  }
  for (const node of nodes.values()) {
    const parent = nodes.get(live.get(node.id)?.parent);
    if (!parent || !attach(node,parent)) roots.push(node);
  }
  const unique = new Map(events.map(e => [e.id,e]));
  for (const e of unique.values()) {
    if (e.parentId) continue;
    let node = nodes.get(e.address);
    if (e.provider === "codex") {
      const matches = [...nodes.values()].filter(n => n.program?.key === "codex" &&
        n.cwd === e.cwd && n.sessionTitle === e.name && e.name && !n.id.includes("/"));
      if (matches.length === 1 && events.filter(x => !x.parentId && x.provider === "codex" &&
          x.cwd === e.cwd && x.name === e.name).length === 1) node = matches[0];
    }
    if (!node || (e.provider === "claude" && !node.program?.key?.includes("claude"))) continue;
    if (e.provider === "claude" && events.some(other=>other.id!==e.id && other.address===e.address)) continue;
    sessions.set(e.id,node);
    node.activity = e.activity || [];
    node.model = e.model;
  }
  const pending = [];
  for (const e of unique.values()) {
    if (!e.parentId || !e.at || now - e.at > (e.status === "done" ? 90000 : 2700000)) continue;
    const child = {id:e.id,title:e.title || "Subagent",status:e.status || "idle",model:e.model,
      activity:e.activity || [],children:[],since:null};
    sessions.set(e.id,child);
    pending.push([child,e.parentId]);
  }
  for (const [child,id] of pending) {
    const parent = sessions.get(id);
    if (!parent || !attach(child,parent)) unlinked.push(child);
  }
  return {roots,unlinked};
}

// A card occupies one grid cell. Traverse its expanded children vertically
// before entering the next row in the same column.
export function gridMove(rows, id, key, columns) {
  const pos = rows.findIndex(row=>row.id===id);
  if (pos<0) return rows[0]?.id;
  const cell = rows[pos].cell;
  const adjacent = rows[pos+(key==="up"?-1:1)];
  if ((key==="down" || key==="up") && adjacent?.cell===cell) return adjacent.id;
  const delta = {left:-1,right:1,up:-columns,down:columns}[key];
  if (!delta) return id;
  let target=cell+delta;
  if (key==="down" && Math.floor(target/columns)<=Math.floor(rows.at(-1).cell/columns)) {
    target=Math.min(target,rows.at(-1).cell);
  }
  const next=rows.filter(row=>row.cell===target);
  return (key==="up"?next.at(-1):next[0])?.id || id;
}
