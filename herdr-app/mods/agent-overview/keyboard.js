// Canonical source in tools/keyboard.js. Herdr limits imports to each mod directory.
import { checking, focused, nextCommand, notify, panes, run, shared, setShared, theme } from "herdr";
import { ScrollHandle } from "gpui-base";

export class Navigation {
  constructor(cx, name, help, options = {}) {
    this.name = name;
    this.help = help;
    this.options = options;
    this.handle = options.handle || cx.focus_handle();
    this.scroll = options.scroll || ScrollHandle.new();
    this.begin();
    if (checking()) return;
    if (options.page || options.popup) this.handle.focus();
    if (options.popup) return;
    cx.spawn(async ctx => {
      for (;;) {
        const cmd = await nextCommand();
        if (cmd === "focus" || cmd === "navigate") this.focus();
        else options.command?.(cmd, ctx);
        ctx.notify();
      }
    });
  }

  focus() {
    this.handle.focus();
    this.reveal();
  }

  begin() {
    this.rows = [];
  }

  add(id, action, options = {}) {
    this.rows.push({ id, action, index: this.rows.length, ...options });
  }

  finish(preferred) {
    if (!this.rows.some(r => r.id === this.id)) {
      this.id = this.rows.find(r => r.id === preferred)?.id ?? this.rows[0]?.id;
    }
    const index = this.rows.find(r => r.id === this.id)?.index;
    if (this.handle.is_focused() && (this.lastId !== this.id || this.lastIndex !== index)) this.reveal();
    this.lastId = this.id;
    this.lastIndex = index;
  }

  reveal() {
    const row = this.rows.find(r => r.id === this.id);
    if (row && row.index >= 0) (row.scroll || this.scroll).scroll_to_item(row.index);
  }

  select(id) {
    if (this.rows.some(r => r.id === id)) this.id = id;
    this.reveal();
  }

  mark(el, id) {
    return this.id === id && this.handle.is_focused()
      ? el.border_1().border_color(theme().accent) : el;
  }

  control(el, id, action, options) {
    this.add(id, ctx => action(null,ctx), options);
    return this.mark(el,id).on_click(action);
  }

  bind(root) {
    return root.track_focus(this.handle).on_key_down((e,cx) => this.key(e,cx));
  }

  key(e,cx) {
    const m = e.modifiers;
    if (m.control || m.platform || m.alt || this.options.typing?.()) return;
    const k = e.key, rows = this.rows, n = rows.length;
    const i = Math.max(0,rows.findIndex(r => r.id === this.id));
    const row = rows[i];
    if (k === "?" || (k === "/" && m.shift)) {
      notify({title: this.name, body: this.help + "   Esc · Back", timeout: 6500});
    } else if (this.options.key?.(k,row,cx,m)) {
      // The view handled its own key.
    } else if (k === "escape") {
      if (this.options.popup) return;
      const target = this.options.page && shared("keyboard.return");
      const available = panes(), here = focused();
      const pane = available.find(p => p.pane===target && p.terminal)?.pane ||
        (this.options.page && available.find(p => p.tab===here?.tab && p.terminal)?.pane) ||
        available.find(p => p.pane===here?.pane)?.pane || available.find(p=>p.tab===here?.tab)?.pane;
      if (this.options.page && pane===focused()?.pane) {
        run("tab.prev");
        cx.stop_propagation();
        return;
      }
      if (pane) {
        run("pane.focus", {pane});
        const mod = available.find(p=>p.pane===pane)?.mod;
        if (["memex","plan-quotas","agent-overview"].includes(mod)) run(mod+".navigate");
      }
      setShared("keyboard.region", null);
    } else if (!n) return;
    else if (k === "enter") row.action?.(cx);
    else if (k === "home" || k === "end") this.select(rows[k === "home" ? 0 : n-1].id);
    else if (["up","down","left","right","tab","pageup","pagedown"].includes(k)) {
      const step = k === "pageup" ? -8 : k === "pagedown" ? 8 :
        k === "up" || k === "left" || (k === "tab" && m.shift) ? -1 : 1;
      const at = Math.abs(step) > 1 ? Math.max(0,Math.min(n-1,i+step)) : (i+step+n)%n;
      this.select(rows[at].id);
    } else return;
    cx.stop_propagation();
    cx.notify();
  }
}
