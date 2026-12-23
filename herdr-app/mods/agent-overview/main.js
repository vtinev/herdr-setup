import { Navigation } from "./keyboard.js";
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, appHome, checking, exec, focused, panes, run, settings, shared, spaces, terminals, theme, window } from "herdr";
import { gridMove, buildForest, columns, descendants, filterRoots } from "./model.js";

const labels = {working:"Working", blocked:"Needs you", done:"Done", idle:"Idle", unknown:"Unconfirmed"};
const glyph = (key,n,color) => svg("mods/workspace-chrome/"+key+".svg").size(n).flex_none().text_color(color);
const text = (value,n,color) => div().text_size(n).text_color(color).child(value);
const dot = (color,n=7) => div().size(n).rounded(n).flex_none().bg(color);
const tint = (color,alpha) => /^#[0-9a-f]{6}$/i.test(color) ? color+alpha : color;
function elapsed(at,now) {
  if (!at) return "";
  const s = Math.max(0,Math.floor((now-at)/1000));
  return s<60 ? s+"s" : s<3600 ? Math.floor(s/60)+"m" :
    s<86400 ? Math.floor(s/3600)+"h "+Math.floor(s/60)%60+"m" : Math.floor(s/86400)+"d";
}
function focus(n) {
  if (n.pane) run("pane.focus",{pane:n.pane});
  else if (n.address) run("terminal.peek",{terminal:n.address});
  else if (n.owner) focus(n.owner);
}
function badge(t,n) {
  const color = t[n.status] || t.muted;
  return h_flex().flex_none().gap(5).items_center().rounded(6).px(8).py(4).bg(tint(color,"19"))
    .child(n.status==="working" ? glyph("spinner",12,color).spin(950) : dot(color,6))
    .child(text(labels[n.status] || "Unknown",11,color).font_medium());
}
function logo(t,n) {
  const same = n.project.toLowerCase()===n.spaceName?.toLowerCase();
  const avatar = same && shared("space.avatars")?.[n.space];
  const mark = shared("space.colors")?.[n.space] || "ansi4";
  const fill = mark.startsWith("#") ? mark : ({ansi6:"#22a99a",ansi3:"#e3814f",ansi4:"#5b8def",ansi5:"#8b7cf6",ansi2:"#3fae6a",ansi1:"#d9649a"})[mark] || t.accent;
  return h_flex().size(34).rounded(9).flex_none().items_center().justify_center().overflow_hidden()
    .bg(avatar?.path ? t.raised : fill)
    .child(avatar?.path ? image(avatar.path).w(27).h(27) : text(avatar?.glyph || [...n.project][0].toUpperCase(),18,"#ffffff").font_bold());
}
function activityStrip(t,n,now) {
  const bins = Array(30).fill(0);
  for (const e of n.activity) {
    const i=29-Math.floor((now-e.at)/60000);
    if (i>=0 && i<30) bins[i]++;
  }
  return h_flex().items_center().gap(3).h(16).id("strip-"+n.id)
    .tooltip("Reported events by minute over the last 30 minutes. Older events may be missing from the local log sample.")
    .children(bins.map(count=>div().flex_1().rounded(2).h(count?Math.min(16,5+count*2):3)
      .bg(count?tint(t.accent,count>2?"ff":"a0"):t.input)));
}

export default class Overview extends View {
  init(_props,cx) {
    this.nav=new Navigation(cx,"Agent Overview","Arrows Move · Tab Filters · Space Fold · Enter Open",{
      key:(key,row,ctx)=>{
        const filters=this.nav.rows.filter(r=>r.filter);
        const cards=this.nav.rows.filter(r=>!r.filter);
        if (key==="tab") {
          if (!row?.filter) this.lastCard=row?.id;
          const previous=cards.find(r=>r.id===this.lastCard);
          this.nav.select(row?.filter && cards.length ? (previous || cards[0]).id : "filter-"+this.filter);
        } else if (row?.filter && ["left","right","up","down"].includes(key)) {
          const i=filters.indexOf(row);
          this.nav.select(filters[(i+(["left","up"].includes(key)?-1:1)+filters.length)%filters.length].id);
        } else if (!row?.filter && ["left","right","up","down"].includes(key)) {
          this.nav.select(gridMove(cards,row?.id,key,columns(this.width)));
        } else if ((key==="space" || key===" ") && row?.parent) {
          this.toggle(row.parent);
          this.nav.select(row.parent);
        } else return false;
        return true;
      }, page:true
    });
    this.width=1200;
    this.filter="all";
    this.folded=new Set();
    this.events=[];
    if (checking()) return;
    // A hot reload may initialize this view while a different tab is focused.
    cx.timer.every(5000,ctx=>this.refresh(ctx));
  }
  toggle(id) {
    if (!this.folded.delete(id)) this.folded.add(id);
  }
  refresh(cx) {
    if (this.busy || !window()?.visible || focused()?.tab!==this.tab ||
        !panes().some(p=>p.tab===this.tab && p.mod==="agent-overview")) return;
    this.busy=true;
    cx.spawn(async ctx=>{
      try {
        let path=appHome().replace(/\\/g,"/")+"/mods/agent-overview/events.py";
        if (settings().wsl) path=path.replace(/^([A-Za-z]):/,(_,drive)=>"/mnt/"+drive.toLowerCase());
        const result=await exec("python3",["-B",path],{timeout:4000});
        if (result.code!==0) throw Error("reader");
        const data=JSON.parse(result.stdout);
        this.events=data.events;
        this.warning=data.unavailable.length ? data.unavailable.join(", ")+" unavailable" : "";
        this.updated=Date.now();
      } catch {
        this.events=[];
        this.warning="Local activity unavailable";
      } finally {
        this.busy=false;
        ctx.notify();
      }
    });
  }
  childRow(t,n,depth,now) {
    const last=n.activity[0];
    const title=n.title+(n.model?" · "+n.model:"");
    return h_flex().when(true,el=>this.nav.mark(el,n.id)).id("sub-"+n.id).pl(Math.min(36,depth*12)).py(6).gap(8).items_center().rounded(5)
      .when(Boolean(n.address || n.owner),el=>el.cursor_pointer().hover(s=>s.bg(t.hover)).on_click(()=>focus(n)))
      .child(text("└",12,t.dim))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(text(title,12,t.foreground).truncate().id("sub-title-"+n.id).tooltip(title))
        .when(Boolean(last),el=>el.child(text(last.title+" · "+elapsed(last.at,now)+" ago",11,t.muted).truncate())))
      .child(badge(t,n));
  }
  tree(t,n,now,depth=0) {
    return n.children.flatMap(child=>[this.childRow(t,child,depth,now),...this.tree(t,child,now,depth+1)]);
  }
  card(t,n,now) {
    const program=n.program || {};
    const all=descendants(n), count=all.length-1, closed=this.folded.has(n.id);
    const attention=all.some(a=>a.status==="blocked");
    const update=n.activity.find(a=>a.kind==="update");
    const action=n.activity.find(a=>a.kind==="tool");
    const meta=[program.name || "Agent",n.model,n.branch].filter(Boolean).join("  ·  ");
    const tile=v_flex().id("go-"+n.id).min_w(0).gap(13).cursor_pointer().on_click(()=>focus(n))
      .child(h_flex().items_center().gap(10)
        .child(logo(t,n))
        .child(v_flex().flex_1().min_w(0).gap(3)
          .child(text(n.project,14,t.foreground).font_semibold().truncate())
          .child(h_flex().gap(5).items_center()
            .when(Boolean(program.icon),el=>el.child(program.tint?svg(program.icon).size(12).text_color(t.muted):image(program.icon).w(12).h(12)))
            .child(text(meta,11,t.muted).flex_1().min_w(0).truncate().id("meta-"+n.id).tooltip(meta))))
        .child(badge(t,n)))
      .child(text(n.title,16,t.foreground).font_semibold().truncate().id("title-"+n.id).tooltip(n.title))
      .child(v_flex().gap(7).bg(t.canvas).rounded(8).p(11)
        .child(h_flex().items_center().gap(6)
          .child(glyph("file-text",12,t.muted)).child(text("Latest update",11,t.muted).font_medium())
          .child(div().flex_1())
          .when(Boolean(update),el=>el.child(text(elapsed(update.at,now)+" ago",11,t.muted))))
        .child(div().h(55).overflow_hidden().id("update-"+n.id)
          .tooltip(update?.title || "No visible progress message in the current sample")
          .child(text(update?.title || "No recent progress message",13,update?t.foreground:t.muted).whitespace_normal().line_height("18px")))
        .child(h_flex().gap(7).items_center().border_t(1).border_color(t.border).pt(9)
          .child(glyph("terminal",13,t.muted))
          .child(text(action?.title || "No recent tool activity",12,t.muted).truncate().min_w(0).flex_1()
            .id("tool-"+n.id).tooltip(action?.title || "No tool activity reported"))
          .when(Boolean(action),el=>el.child(text(elapsed(action.at,now)+" ago",11,t.muted).flex_none()))))
      .child(v_flex().gap(5).child(activityStrip(t,n,now))
        .child(h_flex().justify_between().items_center()
          .child(text("Last 30 min",10.5,t.muted))
          .child(text(n.since?(labels[n.status] || "Status")+" for "+elapsed(n.since,now):"",10.5,t.muted))));
    return v_flex().min_w(0).flex_1().bg(t.surface).border_1().border_color(attention?t.blocked:t.border)
      .when(true,el=>this.nav.mark(el,n.id)).rounded(13).p(16).gap(12).id("card-"+n.id).hover(s=>s.border_color(attention?t.blocked:t.accent))
      .child(tile)
      .when(count>0,el=>el.child(v_flex().border_t(1).border_color(t.border).pt(9).gap(3)
        .child(h_flex().id("fold-"+n.id).gap(6).items_center().cursor_pointer()
          .on_click((_,cx)=>{ this.toggle(n.id); cx.notify(); })
          .child(glyph(closed?"chevron-right":"chevron-down",11,t.muted))
          .child(text(count+" subagent"+(count===1?"":"s"),12,t.muted).font_semibold())
          .when(all.slice(1).some(x=>x.status==="blocked"),r=>r.child(text("Needs you",11,t.blocked))))
        .children(closed?[]:this.tree(t,n,now))));
  }
  render() {
    const t=theme(), now=Date.now(), cols=columns(this.width);
    const stale=this.updated && now-this.updated>15000;
    const {roots,unlinked}=buildForest(agents(),terminals(),panes(),stale?[]:this.events,now);
    const all=[...roots,...unlinked].flatMap(descendants);
    const filtered=filterRoots(roots,this.filter), other=filterRoots(unlinked,this.filter);
    const keys=["all","blocked","working","done","idle"];
    this.nav.begin();
    for (const key of keys) this.nav.add("filter-"+key,()=>{this.filter=key;},{index:-1,filter:true});
    for (const [cell,n] of filtered.entries()) {
      for (const item of this.folded.has(n.id)?[n]:descendants(n)) {
        this.nav.add(item.id,()=>focus(item),{index:Math.floor(cell/cols),cell,parent:n.children.length?n.id:null});
      }
    }
    const detached=other.flatMap(descendants);
    for (const [i,n] of detached.entries()) {
      this.nav.add(n.id,()=>focus(n),{index:Math.ceil(filtered.length/cols)+1+i,cell:filtered.length+i});
    }
    this.nav.finish(filtered[0]?.id || detached[0]?.id || "filter-"+this.filter);
    const rows=[];
    for (let i=0;i<filtered.length;i+=cols) {
      const row=h_flex().items_start().gap(14).flex_none().w_full();
      for (let j=0;j<cols;j++) row.child(filtered[i+j]?this.card(t,filtered[i+j],now):div().flex_1());
      rows.push(row);
    }
    const pad=this.width<600?12:24;
    const filters=h_flex().gap(7).items_center().flex_none();
    for (const key of keys) {
      const count=key==="all"?all.length:all.filter(n=>n.status===key).length;
      const active=this.filter===key;
      filters.child(h_flex().when(true,el=>this.nav.mark(el,"filter-"+key)).id("filter-"+key).items_center().flex_none().h(30).px(10).gap(6).rounded(7)
        .bg(active?t.selected:t.surface).cursor_pointer().hover(s=>s.bg(t.hover))
        .on_click((_,cx)=>{this.filter=key;cx.notify();})
        .when(key!=="all",el=>el.child(dot(t[key])))
        .when(this.width>=520 || active || key==="all",el=>el.child(text(labels[key] || "All",12,active?t.foreground:t.muted)))
        .child(text(String(count),12,active?t.accent:t.foreground).font_semibold()).tooltip(labels[key] || "All agents and subagents"));
    }
    return v_flex().id("overview").when(true,el=>this.nav.bind(el)).size_full().min_w(0).min_h(0).bg(t.canvas).text_color(t.foreground)
      .on_size_change((size,cx)=>{
        this.width=size.width/(settings().zoom || 1);
        if (!checking() && size.width>0 && !this.tab) {
          this.tab=focused()?.tab;
          this.nav.focus();
          this.refresh(cx);
        }
        cx.notify();
      })
      .child(v_flex().flex_none().px(pad).py(19).gap(16)
        .child(h_flex().items_center().gap(10)
          .child(glyph("layers",21,t.accent))
          .child(text("Agent Overview",21,t.foreground).font_semibold())
          .when(this.width>850,el=>el.child(text("Arrows  Move     Tab  Filters     Enter  Open     ?  Help",11,t.muted)))
          .child(div().flex_1())
          .when(this.width>620,el=>el.child(dot(this.warning||stale?t.blocked:t.done))
            .child(text(this.warning || (stale?"Refreshing activity":this.updated?"Live · updated "+elapsed(this.updated,now)+" ago":"Connecting"),12,t.muted))))
        .child(h_flex().items_center().gap(8).child(filters).child(div().flex_1())
          .when(this.width>740,el=>el.child(text(roots.length+" agents   /   "+(all.length-roots.length)+" subagents",12,t.muted)))))
      .child(v_flex().id("cards-"+this.filter).track_scroll(this.nav.scroll).flex_1().min_h(0).overflow_y_scrollbar().gap(14).px(pad).pb(24)
        .children(rows)
        .when(other.length>0,el=>el.child(text("Unlinked subagents",14,t.foreground).font_semibold())
          .children(other.flatMap(n=>[this.childRow(t,n,0,now),...this.tree(t,n,now)])))
        .when(!rows.length&&!other.length,el=>el.child(text(all.length?"No agents match this filter.":"No agents are connected.",14,t.muted).py(32))));
  }
}
