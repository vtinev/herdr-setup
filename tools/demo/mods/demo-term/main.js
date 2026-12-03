// Sample terminal text shown under the real pane header.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props } from "herdr";
const TEXT = {
  pt1: [["muted", "$ npm test rotation"], ["", ""], ["foreground", "RUN  auth/rotation.test.ts"], ["ansi2", "✓ issues a child pair on first use"], ["ansi2", "✓ reuses the pair inside the grace window"], ["ansi2", "✓ revokes the family on replay"], ["ansi1", "✗ clears expired families"], ["dim", "  expected 0 keys, found 1"], ["", ""], ["foreground", "Tests  1 failed, 3 passed"], ["accent", "Fixing the cleanup job now…"]],
  pt2: [["muted", "Migration 014_token_families"], ["", ""], ["ansi2", "+ add key rt:family:{id}"], ["ansi2", "+ add 30 day expiry"], ["ansi1", "- drop key rt:legacy:*"], ["", ""], ["foreground", "This deletes 1,204 old keys."], ["accent", "Run it on production? [y/N]"]],
  pt3: [["muted", "Contrast report"], ["", ""], ["ansi2", "✓ body text       7.4 : 1"], ["ansi2", "✓ button label    5.1 : 1"], ["ansi3", "! hint text       4.2 : 1"], ["", ""], ["foreground", "Changed 1 color in theme/colors.css"], ["ansi2", "Done."]],
  oo1: [["foreground", "I fixed the retry loop and added a test:"], ["", ""], ["link", "src/queue/retry.ts:48:12"], ["link", "tests/retry.test.ts:17"], ["", ""], ["foreground", "Here is how the dashboard looks now:"], ["", ""], ["link", "docs/images/dashboard-after.png"], ["", ""], ["foreground", "And the report you asked for:"], ["", ""], ["link", "reports/load-test.pdf"]],
  oo2: [["foreground", "The failing check is here:"], ["", ""], ["link", "api/limits/window.go:112"], ["", ""], ["foreground", "Screenshot of the error:"], ["link", "/tmp/shots/limit-error.png"]],
};
export default class DemoTerm extends View {
  render() { const t = theme();
    return v_flex().size_full().bg(t.background).p(14).gap(3).font_family("Consolas").text_size(13)
      .children((TEXT[props()?.which] ?? TEXT.pt1).map(([c, s]) => h_flex().h(19).text_color(c === "link" ? t.accent : t[c] ?? t.foreground).when(c === "link", el => el.underline()).child(s))); }
}
