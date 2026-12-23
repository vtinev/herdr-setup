import { Navigation } from "./keyboard.js";
// Plan Quotas: the dashboard tab, or with props { role: "side" } the small sidebar box (side.js).
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, window, checking, props } from "herdr";
import { collectPlanQuotas, renderQuotasGrid, targetQuotaMachine, forecastsOn, setForecasts } from "./quotas.js";
import { renderSide, setSidebar, sidebarOn, syncLayouts } from "./side.js";

// A reading this recent, made by the other view, is reused instead of asking the agents again.
const REUSE = 55;

function agoLabel(tsSec) {
  if (!tsSec) return "";
  const s = Math.max(0, Math.round(Date.now() / 1000 - tsSec));
  if (s < 5) return "Updated just now";
  if (s < 60) return `Updated ${s}s ago`;
  return `Updated ${Math.floor(s / 60)}m ago`;
}

export default class PlanQuotasView extends View {
  init(_props, cx) {
    this.state = { loading: false, data: null, machine: null, error: null };
    this.wasVisible = true;
    this.side = props()?.role === "side";
    if (!this.side) this.nav = new Navigation(cx,"Plan Quotas","Arrows Move · Enter Activate · Page Up/Down Scroll",{page:true});
    if (checking()) return;
    // The tab puts the box into layouts installed since it last ran; the box only ever takes itself out.
    if (!this.side || !sidebarOn()) cx.spawn(async () => syncLayouts(sidebarOn()));
    this.refresh(cx, REUSE);
    cx.timer.every(60000, cx => {
      if (window()?.visible === false) {
        this.wasVisible = false;
        return;
      }
      this.refresh(cx, REUSE);
    });
  }

  refresh(cx, maxAge = 0) {
    if (this.state.loading) return;
    this.state = { ...this.state, loading: true, error: null };
    cx.spawn(async cx => {
      try {
        const res = await collectPlanQuotas(maxAge);
        this.state = { loading: false, data: res.data, machine: res.machine, error: null };
      } catch (e) {
        this.state = { ...this.state, loading: false, error: String(e?.message ?? e) };
      }
      cx.notify();
    });
    cx.notify();
  }

  render(cx) {
    if (!checking() && window()?.visible !== false && !this.wasVisible) {
      this.wasVisible = true;
      this.refresh(cx, REUSE);
    }
    const t = theme();
    if (this.side) return renderSide(this.state, t);
    this.nav.begin();
    const fcOn = forecastsOn();
    const sideOn = sidebarOn();
    const toggle = (id, on, label, tip, action) => h_flex().id(id).h(28).px(10).gap(6).items_center().rounded(6).cursor_pointer()
      .bg(t.surface).border_1().border_color(on ? t.accent : t.border).text_size(12).text_color(on ? t.foreground : t.dim)
      .hover(s => s.bg(t.hover)).tooltip(tip).when(true,el=>this.nav.control(el,id,action,{index:0}))
      .child(div().size(7).rounded(4).bg(on ? t.accent : t.raised))
      .child(label);
    const mach = this.state.machine ?? targetQuotaMachine() ?? "local";
    const updated = agoLabel(this.state.data?.ts);

    const root = v_flex()
      .id("plan-quotas-root").when(true,el=>this.nav.bind(el)).track_scroll(this.nav.scroll)
      .size_full()
      .bg(t.background)
      .text_color(t.foreground)
      .overflow_y_scrollbar()
      .p(18)
      .gap(14)
      .child(
        h_flex().w_full().items_center().justify_between().gap(10)
          .child(
            h_flex().items_center().gap(10)
              .child(
                h_flex().size(30).flex_none().rounded(8).bg(t.raised).border_1().border_color(t.border).items_center().justify_center()
                  .child(svg("mods/plan-quotas/quotas.svg").size(16).text_color(t.accent))
              )
              .child(
                v_flex().gap(1)
                  .child(div().text_size(14.5).font_semibold().text_color(t.foreground).child("Plan Quotas & Token Usage"))
                  .child(div().text_size(11).text_color(t.dim).child(`Your agents on ${mach}`))
              )
          )
          .child(
            h_flex().items_center().gap(8)
              .when(Boolean(updated), el => el.child(div().text_size(11).text_color(t.dim).child(updated)))
              .child(toggle("quotas-forecast", fcOn, "Forecast",
                fcOn ? "Hide where each limit is heading" : "Show where each limit is heading at your current pace",
                () => setForecasts(!fcOn)))
              .child(toggle("quotas-sidebar", sideOn, "Sidebar",
                sideOn ? "Remove the small box from the sidebar of your layouts" : "Add a small box with the tightest limits to the sidebar of your layouts (not Herdr's built-in ones)",
                (_e, cx) => cx.spawn(async () => setSidebar(!sideOn))))
              .child(
                h_flex().id("quotas-refresh").h(28).px(10).gap(6).items_center().rounded(6).cursor_pointer()
                  .bg(t.surface).border_1().border_color(t.border).text_size(12).text_color(t.foreground)
                  .hover(s => s.bg(t.hover).border_color(t.accent))
                  .when(true,el=>this.nav.control(el,"refresh",(_e,ctx)=>this.refresh(ctx),{index:0}))
                  .when(this.state.loading, el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).text_color(t.accent).spin(900)))
                  .child(this.state.loading ? "Refreshing…" : "Refresh")
              )
          )
      )
      .children(renderQuotasGrid(this.state, t).map((el,i)=>{
        const id="quota-row-"+i;
        this.nav.add(id,null,{index:i+1});
        return this.nav.mark(el,id);
      }));
    this.nav.finish("refresh");
    return root;
  }
}
