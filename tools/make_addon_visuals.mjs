// Draws the illustrated previews (sample data, not screenshots). Needs `npm i sharp`.
import { createRequire } from "module";
import { mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(process.env.SHARP_FROM || import.meta.url)("sharp");

const COMMON_DEFS = `
  <defs>
    <style>
      .ui { font-family: "Segoe UI", Ubuntu, -apple-system, BlinkMacSystemFont, sans-serif; }
      .mono { font-family: Consolas, "JetBrains Mono", "DejaVu Sans Mono", monospace; }
    </style>
    <filter id="shadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>
`;

// 1. MEMEX VISUAL (1200x700)
const memexSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700">
  ${COMMON_DEFS}
  <rect width="1200" height="700" rx="12" fill="#181613" stroke="#2e2923" stroke-width="2"/>

  <!-- Top Header (46px) -->
  <rect x="1" y="1" width="1198" height="46" rx="11" fill="#141210"/>
  <line x1="1" y1="47" x2="1199" y2="47" stroke="#2e2923" stroke-width="1"/>
  <circle cx="24" cy="24" r="7" fill="none" stroke="#e5a445" stroke-width="1.8"/>
  <text x="40" y="29" class="ui" font-size="14.5" font-weight="700" fill="#e8dfd0">Memex</text>

  <!-- Search Input -->
  <rect x="108" y="9" width="450" height="30" rx="7" fill="#181613" stroke="#e5a445" stroke-width="1.2"/>
  <text x="122" y="28.5" class="ui" font-size="12.2" fill="#e8dfd0">jwt refresh rotation</text>
  <rect x="248" y="16" width="1.5" height="15" fill="#f0b254"/>
  <rect x="524" y="14" width="24" height="19" rx="4" fill="#27231e"/>
  <text x="533" y="27" class="mono" font-size="10.5" fill="#a89c8a">/</text>

  <!-- Index & TUI Buttons -->
  <rect x="1038" y="11" width="68" height="26" rx="6" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="1050" y="28" class="ui" font-size="11.5" fill="#a89c8a">↻ Index</text>
  <rect x="1114" y="11" width="68" height="26" rx="6" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="1127" y="28" class="mono" font-size="11.5" fill="#e5a445">&gt;_ TUI</text>

  <!-- Left Rail (205px) -->
  <rect x="1" y="48" width="205" height="651" fill="#141210"/>
  <line x1="206" y1="48" x2="206" y2="699" stroke="#2e2923" stroke-width="1"/>
  <text x="18" y="72" class="ui" font-size="10.5" font-weight="700" letter-spacing="0.6" fill="#6f6659">AGENTS</text>

  <rect x="11" y="80" width="185" height="27" rx="6" fill="#352e25"/>
  <circle cx="24" cy="93.5" r="3.5" fill="#e5a445"/>
  <text x="38" y="98" class="ui" font-size="12" font-weight="600" fill="#e8dfd0">All</text>

  <text x="38" y="127" class="ui" font-size="12" fill="#a89c8a">Claude</text>
  <circle cx="24" cy="123" r="4.5" fill="#d99636"/>
  <text x="38" y="154" class="ui" font-size="12" fill="#a89c8a">Codex</text>
  <circle cx="24" cy="150" r="4.5" fill="#a6d189"/>
  <text x="38" y="181" class="ui" font-size="12" fill="#a89c8a">Antigravity</text>
  <circle cx="24" cy="177" r="4.5" fill="#8caaee"/>
  <text x="38" y="208" class="ui" font-size="12" fill="#a89c8a">Kimi</text>
  <circle cx="24" cy="204" r="4.5" fill="#ca9ee6"/>

  <text x="18" y="246" class="ui" font-size="10.5" font-weight="700" letter-spacing="0.6" fill="#6f6659">PROJECTS</text>
  <rect x="11" y="255" width="185" height="27" rx="6" fill="#352e25"/>
  <text x="21" y="273" class="ui" font-size="12" font-weight="600" fill="#e5a445">All projects</text>
  <text x="168" y="273" class="mono" font-size="10.5" fill="#a89c8a">142</text>

  <text x="21" y="302" class="ui" font-size="12" fill="#a89c8a">api-gateway</text>
  <rect x="165" y="290" width="24" height="16" rx="4" fill="#27231e"/>
  <text x="171" y="302" class="mono" font-size="10" fill="#6f6659">48</text>

  <text x="21" y="330" class="ui" font-size="12" fill="#a89c8a">herdr-setup</text>
  <rect x="165" y="318" width="24" height="16" rx="4" fill="#27231e"/>
  <text x="171" y="330" class="mono" font-size="10" fill="#6f6659">31</text>

  <text x="21" y="358" class="ui" font-size="12" fill="#a89c8a">web-dashboard</text>
  <rect x="165" y="346" width="24" height="16" rx="4" fill="#27231e"/>
  <text x="171" y="358" class="mono" font-size="10" fill="#6f6659">63</text>

  <!-- Middle Search Results List (330px) -->
  <rect x="207" y="48" width="330" height="651" fill="#1e1b17"/>
  <line x1="537" y1="48" x2="537" y2="699" stroke="#2e2923" stroke-width="1"/>
  <text x="220" y="71" class="ui" font-size="11.5" font-weight="600" fill="#a89c8a">Search Results (3)</text>
  <rect x="490" y="56" width="36" height="19" rx="4" fill="#27231e"/>
  <text x="496" y="69" class="ui" font-size="10.5" fill="#e5a445">Clear</text>
  <line x1="207" y1="84" x2="537" y2="84" stroke="#2e2923" stroke-width="1"/>

  <!-- Hit 1 (Selected) -->
  <rect x="215" y="92" width="314" height="82" rx="8" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <rect x="225" y="102" width="20" height="20" rx="5" fill="#27231e"/>
  <text x="231" y="116" class="ui" font-size="11" font-weight="700" fill="#e5a445">C</text>
  <rect x="252" y="104" width="76" height="17" rx="4" fill="#27231e"/>
  <text x="259" y="116" class="ui" font-size="10.5" fill="#e5a445">api-gateway</text>
  <text x="482" y="116" class="ui" font-size="10.5" fill="#a89c8a">18m ago</text>
  <text x="225" y="141" class="ui" font-size="12" font-weight="500" fill="#e8dfd0">Implement atomic JWT refresh rotation</text>
  <text x="225" y="160" class="ui" font-size="10.5" fill="#a89c8a">with replay detection and Redis grace…</text>

  <!-- Hit 2 -->
  <rect x="215" y="182" width="314" height="78" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <rect x="225" y="192" width="20" height="20" rx="5" fill="#27231e"/>
  <text x="230.5" y="206" class="ui" font-size="11" font-weight="700" fill="#8caaee">A</text>
  <rect x="252" y="194" width="76" height="17" rx="4" fill="#27231e"/>
  <text x="259" y="206" class="ui" font-size="10.5" fill="#e5a445">api-gateway</text>
  <text x="488" y="206" class="ui" font-size="10.5" fill="#6f6659">2d ago</text>
  <text x="225" y="231" class="ui" font-size="12" fill="#a89c8a">Audit OAuth2 token store race condition</text>
  <text x="225" y="248" class="ui" font-size="10" fill="#6f6659">34 records</text>

  <!-- Hit 3 -->
  <rect x="215" y="268" width="314" height="78" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <rect x="225" y="278" width="20" height="20" rx="5" fill="#27231e"/>
  <text x="230.5" y="292" class="ui" font-size="11" font-weight="700" fill="#a6d189">X</text>
  <rect x="252" y="280" width="92" height="17" rx="4" fill="#27231e"/>
  <text x="259" y="292" class="ui" font-size="10.5" fill="#e5a445">web-dashboard</text>
  <text x="488" y="292" class="ui" font-size="10.5" fill="#6f6659">5d ago</text>
  <text x="225" y="317" class="ui" font-size="12" fill="#a89c8a">Retry queued requests on 401 refresh</text>
  <text x="225" y="334" class="ui" font-size="10" fill="#6f6659">19 records</text>

  <!-- Right Reader Pane -->
  <rect x="538" y="48" width="661" height="44" fill="#1e1b17"/>
  <line x1="538" y1="92" x2="1199" y2="92" stroke="#2e2923" stroke-width="1"/>
  <text x="556" y="67" class="ui" font-size="13" font-weight="700" fill="#e8dfd0">api-gateway</text>
  <text x="556" y="82" class="mono" font-size="10.5" fill="#6f6659">~/Projects/api-gateway · claude</text>

  <rect x="932" y="57" width="72" height="26" rx="6" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="942" y="74" class="ui" font-size="11" fill="#a89c8a">Copy cmd</text>
  <rect x="1010" y="57" width="84" height="26" rx="6" fill="#d99636"/>
  <text x="1023" y="74" class="ui" font-size="11.5" font-weight="700" fill="#141210">▶ Resume</text>
  <rect x="1100" y="57" width="84" height="26" rx="6" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <text x="1111" y="74" class="ui" font-size="11" font-weight="600" fill="#e5a445">⇄ Open in ⌄</text>

  <!-- Transfer & Open In Strip -->
  <rect x="538" y="93" width="661" height="36" fill="#141210"/>
  <line x1="538" y1="129" x2="1199" y2="129" stroke="#2e2923" stroke-width="1"/>
  <text x="556" y="115" class="ui" font-size="11" fill="#6f6659">Transfer &amp; open session in:</text>
  <rect x="708" y="99" width="68" height="24" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="722" y="115" class="ui" font-size="11.5" fill="#e8dfd0">Claude</text>
  <rect x="784" y="99" width="66" height="24" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="798" y="115" class="ui" font-size="11.5" fill="#e8dfd0">Codex</text>
  <rect x="858" y="99" width="90" height="24" rx="5" fill="#27231e" stroke="#e5a445" stroke-width="1"/>
  <text x="872" y="115" class="ui" font-size="11.5" fill="#e8dfd0">Antigravity</text>
  <rect x="956" y="99" width="58" height="24" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="971" y="115" class="ui" font-size="11.5" fill="#e8dfd0">Kimi</text>

  <!-- Turn 1: YOU -->
  <rect x="554" y="146" width="628" height="84" rx="9" fill="#352e25" stroke="#e5a445" stroke-opacity="0.45" stroke-width="1"/>
  <text x="568" y="166" class="ui" font-size="10.5" font-weight="700" fill="#e5a445">YOU</text>
  <text x="1142" y="166" class="ui" font-size="10" fill="#a89c8a">Copy</text>
  <text x="568" y="190" class="ui" font-size="12.5" fill="#e8dfd0">Add refresh token family tracking so a replayed token revokes the active</text>
  <text x="568" y="210" class="ui" font-size="12.5" fill="#e8dfd0">session family while allowing a 5-second network retry grace window.</text>

  <!-- Turn 2: CLAUDE (Markdown formatted + code block + Expand button) -->
  <rect x="554" y="244" width="628" height="436" rx="9" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <text x="568" y="265" class="ui" font-size="10.5" font-weight="700" fill="#a89c8a">CLAUDE</text>
  <rect x="1044" y="252" width="88" height="18" rx="4" fill="#27231e"/>
  <text x="1051" y="265" class="ui" font-size="10" fill="#e5a445">Expand (6k chars)</text>
  <text x="1144" y="265" class="ui" font-size="10" fill="#6f6659">Copy</text>

  <text x="568" y="294" class="ui" font-size="13.5" font-weight="700" fill="#e8dfd0">Atomic Refresh Rotation Plan</text>
  <text x="568" y="318" class="ui" font-size="12.3" fill="#e8dfd0">• Store token family state in Redis under <tspan class="mono" fill="#f0c478">rt:family:{id}</tspan> with Lua CAS.</text>
  <text x="568" y="340" class="ui" font-size="12.3" fill="#e8dfd0">• Allow duplicate rotation within <tspan class="mono" fill="#f0c478">5000ms</tspan> to return the same child pair.</text>
  <text x="568" y="362" class="ui" font-size="12.3" fill="#e8dfd0">• Revoke entire family immediately if an older ancestor JTI arrives.</text>

  <!-- Rendered Markdown Code Block -->
  <rect x="568" y="380" width="600" height="218" rx="8" fill="#141210" stroke="#2e2923" stroke-width="1"/>
  <text x="584" y="406" class="mono" font-size="11.8" fill="#ca9ee6">export async function</text>
  <text x="738" y="406" class="mono" font-size="11.8" fill="#8caaee">rotateRefreshToken</text>
  <text x="868" y="406" class="mono" font-size="11.8" fill="#e8dfd0">(jti: string, familyId: string) {</text>
  <text x="584" y="428" class="mono" font-size="11.8" fill="#e8dfd0">  const state = await redis.evalsha(ROTATE_SHA, 1, </text>
  <text x="928" y="428" class="mono" font-size="11.8" fill="#a6d189">\`rt:family:\${familyId}\`</text>
  <text x="1096" y="428" class="mono" font-size="11.8" fill="#e8dfd0">, jti);</text>
  <text x="584" y="450" class="mono" font-size="11.8" fill="#ca9ee6">  if</text>
  <text x="606" y="450" class="mono" font-size="11.8" fill="#e8dfd0"> (state.status === </text>
  <text x="734" y="450" class="mono" font-size="11.8" fill="#a6d189">"REPLAY_DETECTED"</text>
  <text x="860" y="450" class="mono" font-size="11.8" fill="#e8dfd0">) {</text>
  <text x="584" y="472" class="mono" font-size="11.8" fill="#e8dfd0">    await revokeFamily(familyId);</text>
  <text x="584" y="494" class="mono" font-size="11.8" fill="#ca9ee6">    throw new</text>
  <text x="662" y="494" class="mono" font-size="11.8" fill="#e5b567"> TokenReplayError</text>
  <text x="780" y="494" class="mono" font-size="11.8" fill="#e8dfd0">(familyId);</text>
  <text x="584" y="516" class="mono" font-size="11.8" fill="#e8dfd0">  }</text>
  <text x="584" y="538" class="mono" font-size="11.8" fill="#ca9ee6">  return</text>
  <text x="636" y="538" class="mono" font-size="11.8" fill="#e8dfd0"> issueChildPair(familyId, state.generation + </text>
  <text x="954" y="538" class="mono" font-size="11.8" fill="#e5a445">1</text>
  <text x="964" y="538" class="mono" font-size="11.8" fill="#e8dfd0">);</text>
  <text x="584" y="560" class="mono" font-size="11.8" fill="#e8dfd0">}</text>

  <!-- Highlighted mouse selection demo -->
  <rect x="634" y="523" width="332" height="20" rx="3" fill="#e5a445" fill-opacity="0.22"/>
  <text x="568" y="630" class="ui" font-size="12" fill="#a6d189">✓ Selectable TextView.markdown · press / to search · 1-click session transfer</text>
</svg>`;

// 2. PLAN QUOTAS VISUAL (1200x640)
const quotasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640">
  ${COMMON_DEFS}
  <rect width="1200" height="640" rx="12" fill="#181613" stroke="#2e2923" stroke-width="2"/>

  <!-- Header -->
  <rect x="28" y="24" width="36" height="36" rx="9" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <circle cx="46" cy="42" r="8" fill="none" stroke="#e5a445" stroke-width="2"/>
  <line x1="46" y1="42" x2="52" y2="36" stroke="#e5a445" stroke-width="2" stroke-linecap="round"/>
  <text x="76" y="40" class="ui" font-size="16" font-weight="700" fill="#e8dfd0">Plan Quotas &amp; Token Usage</text>
  <text x="76" y="57" class="ui" font-size="12" fill="#6f6659">Claude Code · Codex · Antigravity · Kimi (wsl-debian)</text>

  <text x="980" y="46" class="ui" font-size="11.5" fill="#6f6659">Updated just now</text>
  <rect x="1088" y="28" width="84" height="30" rx="7" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <text x="1108" y="47" class="ui" font-size="12" font-weight="500" fill="#e8dfd0">Refresh</text>

  <!-- Row 1 Left: Claude Code -->
  <rect x="28" y="80" width="562" height="256" rx="11" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="46" y="98" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="55" y="117" class="ui" font-size="13.5" font-weight="700" fill="#e5a445">C</text>
  <text x="84" y="117" class="ui" font-size="14" font-weight="700" fill="#e8dfd0">Claude Code</text>
  <rect x="184" y="102" width="64" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="194" y="116" class="ui" font-size="11" fill="#e5a445">Max 5x</text>
  <rect x="520" y="102" width="52" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="529" y="116" class="ui" font-size="11" fill="#a89c8a">↗ Plan</text>

  <text x="46" y="152" class="ui" font-size="12" fill="#a89c8a">5-Hour Window</text>
  <text x="412" y="152" class="ui" font-size="11" fill="#6f6659">resets in 3h 18m</text>
  <text x="518" y="152" class="ui" font-size="12.5" font-weight="700" fill="#a6d189">78% left</text>
  <rect x="46" y="161" width="526" height="8" rx="4" fill="#27231e"/>
  <rect x="46" y="161" width="410" height="8" rx="4" fill="#a6d189"/>
  <text x="46" y="183" class="ui" font-size="10.5" fill="#6f6659">22% used</text>

  <text x="46" y="212" class="ui" font-size="12" fill="#a89c8a">7-Day Window</text>
  <text x="420" y="212" class="ui" font-size="11" fill="#6f6659">resets in 4d 9h</text>
  <text x="518" y="212" class="ui" font-size="12.5" font-weight="700" fill="#a6d189">64% left</text>
  <rect x="46" y="221" width="526" height="8" rx="4" fill="#27231e"/>
  <rect x="46" y="221" width="337" height="8" rx="4" fill="#a6d189"/>
  <text x="46" y="243" class="ui" font-size="10.5" fill="#6f6659">36% used</text>

  <text x="46" y="272" class="ui" font-size="12" fill="#a89c8a">7-Day Opus</text>
  <text x="420" y="272" class="ui" font-size="11" fill="#6f6659">resets in 4d 9h</text>
  <text x="518" y="272" class="ui" font-size="12.5" font-weight="700" fill="#e5a445">28% left</text>
  <rect x="46" y="281" width="526" height="8" rx="4" fill="#27231e"/>
  <rect x="46" y="281" width="147" height="8" rx="4" fill="#e5a445"/>
  <text x="46" y="318" class="ui" font-size="11" fill="#6f6659">Live OAuth endpoint · responsive percentage progress bars</text>

  <!-- Row 1 Right: Codex -->
  <rect x="610" y="80" width="562" height="256" rx="11" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="628" y="98" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="637" y="117" class="ui" font-size="13.5" font-weight="700" fill="#a6d189">X</text>
  <text x="666" y="117" class="ui" font-size="14" font-weight="700" fill="#e8dfd0">Codex</text>
  <rect x="724" y="102" width="46" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="735" y="116" class="ui" font-size="11" fill="#e5a445">Pro</text>
  <rect x="1102" y="102" width="52" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="1111" y="116" class="ui" font-size="11" fill="#a89c8a">↗ Plan</text>

  <text x="628" y="152" class="ui" font-size="12" fill="#a89c8a">5-Hour Window</text>
  <text x="994" y="152" class="ui" font-size="11" fill="#6f6659">resets in 4h 42m</text>
  <text x="1100" y="152" class="ui" font-size="12.5" font-weight="700" fill="#a6d189">88% left</text>
  <rect x="628" y="161" width="526" height="8" rx="4" fill="#27231e"/>
  <rect x="628" y="161" width="463" height="8" rx="4" fill="#a6d189"/>
  <text x="628" y="183" class="ui" font-size="10.5" fill="#6f6659">12% used</text>

  <text x="628" y="212" class="ui" font-size="12" fill="#a89c8a">7-Day Window</text>
  <text x="1002" y="212" class="ui" font-size="11" fill="#6f6659">resets in 2d 14h</text>
  <text x="1100" y="212" class="ui" font-size="12.5" font-weight="700" fill="#e78284">12% left</text>
  <rect x="628" y="221" width="526" height="8" rx="4" fill="#27231e"/>
  <rect x="628" y="221" width="63" height="8" rx="4" fill="#e78284"/>
  <text x="628" y="243" class="ui" font-size="10.5" fill="#6f6659">88% used</text>
  <text x="628" y="318" class="ui" font-size="11" fill="#6f6659">From latest Codex session (2m ago)</text>

  <!-- Row 2 Left: Antigravity -->
  <rect x="28" y="356" width="562" height="252" rx="11" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="46" y="374" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="55" y="393" class="ui" font-size="13.5" font-weight="700" fill="#8caaee">A</text>
  <text x="84" y="393" class="ui" font-size="14" font-weight="700" fill="#e8dfd0">Antigravity</text>
  <rect x="176" y="378" width="112" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="186" y="392" class="ui" font-size="11" fill="#e5a445">Gemini Carbon</text>
  <rect x="520" y="378" width="52" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="529" y="392" class="ui" font-size="11" fill="#a89c8a">↗ Plan</text>

  <rect x="46" y="420" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="60" y="442" class="ui" font-size="11" fill="#6f6659">24h Tokens</text>
  <text x="60" y="468" class="mono" font-size="17" font-weight="700" fill="#e8dfd0">418,920</text>

  <rect x="318" y="420" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="332" y="442" class="ui" font-size="11" fill="#6f6659">24h Cached</text>
  <text x="332" y="468" class="mono" font-size="17" font-weight="700" fill="#81c8be">312,400</text>

  <rect x="46" y="496" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="60" y="518" class="ui" font-size="11" fill="#6f6659">7d Tokens</text>
  <text x="60" y="544" class="mono" font-size="17" font-weight="700" fill="#e8dfd0">2,104,550</text>

  <rect x="318" y="496" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="332" y="518" class="ui" font-size="11" fill="#6f6659">Sessions</text>
  <text x="332" y="544" class="mono" font-size="17" font-weight="700" fill="#e8dfd0">24</text>
  <text x="46" y="588" class="ui" font-size="11" fill="#6f6659">Run /usage inside agy for live model quota % · local tokens shown</text>

  <!-- Row 2 Right: Kimi Code -->
  <rect x="610" y="356" width="562" height="252" rx="11" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="628" y="374" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="637" y="393" class="ui" font-size="13.5" font-weight="700" fill="#ca9ee6">K</text>
  <text x="666" y="393" class="ui" font-size="14" font-weight="700" fill="#e8dfd0">Kimi Code</text>
  <rect x="752" y="378" width="68" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="762" y="392" class="ui" font-size="11" fill="#e5a445">Local CLI</text>
  <rect x="1102" y="378" width="52" height="20" rx="5" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="1111" y="392" class="ui" font-size="11" fill="#a89c8a">↗ Plan</text>

  <rect x="628" y="420" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="642" y="442" class="ui" font-size="11" fill="#6f6659">7d Sessions</text>
  <text x="642" y="468" class="mono" font-size="17" font-weight="700" fill="#e8dfd0">9</text>

  <rect x="900" y="420" width="254" height="64" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="914" y="442" class="ui" font-size="11" fill="#6f6659">Total Sessions</text>
  <text x="914" y="468" class="mono" font-size="17" font-weight="700" fill="#e8dfd0">41</text>
  <text x="628" y="588" class="ui" font-size="11" fill="#6f6659">Open Kimi Console for live quota % · local sessions shown</text>
</svg>`;

// 3. AGENTS-PLUS VISUAL (1200x640): Expanded + Subagents + Collapsed Icon Rail
const agentsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640">
  ${COMMON_DEFS}
  <rect width="1200" height="640" rx="12" fill="#0f0e0c" stroke="#2e2923" stroke-width="2"/>

  <!-- Left Showcase: Expanded Project-Grouped Mode -->
  <text x="56" y="44" class="ui" font-size="13" font-weight="700" fill="#a89c8a">EXPANDED · GROUPED BY PROJECT + LIVE SUBAGENTS</text>
  <rect x="56" y="60" width="440" height="540" rx="12" fill="#141210" stroke="#2e2923" stroke-width="1.5"/>

  <text x="76" y="92" class="ui" font-size="13" font-weight="700" fill="#a89c8a">Agents</text>
  <rect x="132" y="77" width="84" height="20" rx="5" fill="#352e25"/>
  <text x="142" y="91" class="ui" font-size="11" font-weight="600" fill="#e5a445">3 subs active</text>

  <!-- Group 1: api-gateway -->
  <rect x="74" y="116" width="20" height="20" rx="5" fill="#1e2d2b"/>
  <circle cx="84" cy="126" r="5.5" fill="#22a99a"/>
  <text x="102" y="131" class="ui" font-size="12" font-weight="700" fill="#a89c8a">api-gateway</text>
  <rect x="184" y="118" width="20" height="16" rx="4" fill="#27231e"/>
  <text x="191" y="130" class="mono" font-size="10.5" fill="#6f6659">2</text>

  <!-- Agent 1 (Focused + 2 Claude Subagents) -->
  <rect x="72" y="146" width="408" height="54" rx="9" fill="#352e25" stroke="#e5a445" stroke-opacity="0.6" stroke-width="1.2"/>
  <rect x="84" y="160" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="93" y="179" class="ui" font-size="13" font-weight="700" fill="#e5a445">C</text>
  <circle cx="124" cy="166" r="3.5" fill="#22a99a"/>
  <text x="134" y="170" class="ui" font-size="13" font-weight="600" fill="#e8dfd0">Refactor OAuth2 token store</text>
  <text x="122" y="189" class="ui" font-size="11.5" fill="#6f6659">Claude Code</text>
  <rect x="200" y="177" width="52" height="16" rx="4" fill="#27231e"/>
  <text x="208" y="189" class="ui" font-size="10.5" font-weight="600" fill="#e5a445">▾ 2 subs</text>
  <circle cx="458" cy="165" r="5.5" fill="none" stroke="#e5a445" stroke-width="2" stroke-dasharray="22 8"/>
  <text x="448" y="190" class="mono" font-size="10.5" fill="#6f6659">6m</text>

  <!-- Subagent 1 -->
  <text x="92" y="226" class="mono" font-size="13" fill="#6f6659">├</text>
  <rect x="110" y="208" width="370" height="44" rx="8" fill="#181613" stroke="#e5a445" stroke-opacity="0.35" stroke-width="1"/>
  <text x="124" y="226" class="ui" font-size="12" font-weight="600" fill="#e8dfd0">Security Auditor</text>
  <rect x="392" y="214" width="52" height="16" rx="4" fill="#27231e"/>
  <text x="401" y="226" class="mono" font-size="10" fill="#e5a445">sonnet</text>
  <circle cx="462" cy="222" r="4.5" fill="none" stroke="#e5a445" stroke-width="1.8" stroke-dasharray="18 7"/>
  <text x="124" y="243" class="mono" font-size="10.8" fill="#e5a445">▸ Read: auth/refresh_rotation.rs</text>

  <!-- Subagent 2 -->
  <text x="92" y="276" class="mono" font-size="13" fill="#6f6659">└</text>
  <rect x="110" y="258" width="370" height="44" rx="8" fill="#181613" stroke="#2e2923" stroke-width="1"/>
  <text x="124" y="276" class="ui" font-size="12" font-weight="600" fill="#a89c8a">Migration Generator</text>
  <rect x="396" y="264" width="48" height="16" rx="4" fill="#27231e"/>
  <text x="405" y="276" class="mono" font-size="10" fill="#a89c8a">haiku</text>
  <circle cx="462" cy="272" r="4" fill="#a6d189"/>
  <text x="124" y="293" class="mono" font-size="10.8" fill="#6f6659">▸ Completed</text>

  <!-- Agent 2 (Blocked / Needs you) -->
  <rect x="72" y="312" width="408" height="54" rx="9" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="84" y="326" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="93" y="345" class="ui" font-size="13" font-weight="700" fill="#a6d189">X</text>
  <circle cx="124" cy="332" r="3.5" fill="#22a99a"/>
  <text x="134" y="336" class="ui" font-size="13" font-weight="600" fill="#e8dfd0">Approve Redis production migration?</text>
  <text x="122" y="355" class="ui" font-size="11.5" fill="#6f6659">Codex</text>
  <rect x="406" y="322" width="64" height="18" rx="5" fill="#e78284" fill-opacity="0.2"/>
  <text x="413" y="335" class="ui" font-size="10.5" font-weight="700" fill="#e78284">Needs you</text>
  <text x="448" y="355" class="mono" font-size="10.5" fill="#6f6659">1m</text>

  <!-- Group 2: web-dashboard (Antigravity + invoke_subagent) -->
  <rect x="74" y="388" width="20" height="20" rx="5" fill="#2b2333"/>
  <rect x="79" y="393" width="10" height="10" rx="2.5" fill="#8b7cf6"/>
  <text x="102" y="403" class="ui" font-size="12" font-weight="700" fill="#a89c8a">web-dashboard</text>
  <rect x="200" y="390" width="20" height="16" rx="4" fill="#27231e"/>
  <text x="207" y="402" class="mono" font-size="10.5" fill="#6f6659">1</text>

  <rect x="72" y="418" width="408" height="54" rx="9" fill="#1e1b17" stroke="#2e2923" stroke-width="1"/>
  <rect x="84" y="432" width="28" height="28" rx="7" fill="#27231e"/>
  <text x="93" y="451" class="ui" font-size="13" font-weight="700" fill="#8caaee">A</text>
  <circle cx="124" cy="438" r="3.5" fill="#8b7cf6"/>
  <text x="134" y="442" class="ui" font-size="13" font-weight="600" fill="#e8dfd0">Audit WCAG contrast &amp; responsiveness</text>
  <text x="122" y="461" class="ui" font-size="11.5" fill="#6f6659">Antigravity</text>
  <rect x="196" y="449" width="48" height="16" rx="4" fill="#27231e"/>
  <text x="204" y="461" class="ui" font-size="10.5" font-weight="600" fill="#e5a445">▾ 1 sub</text>

  <text x="92" y="498" class="mono" font-size="13" fill="#6f6659">└</text>
  <rect x="110" y="480" width="370" height="44" rx="8" fill="#181613" stroke="#e5a445" stroke-opacity="0.35" stroke-width="1"/>
  <text x="124" y="498" class="ui" font-size="12" font-weight="600" fill="#e8dfd0">UI Accessibility Verifier</text>
  <rect x="398" y="486" width="46" height="16" rx="4" fill="#27231e"/>
  <text x="408" y="498" class="mono" font-size="10" fill="#81c8be">flash</text>
  <text x="124" y="515" class="mono" font-size="10.8" fill="#e5a445">▸ Inspecting button contrast tokens</text>

  <!-- Right Showcase: Collapsed 44px Icon Rail + Sort Mode -->
  <text x="580" y="44" class="ui" font-size="13" font-weight="700" fill="#a89c8a">COLLAPSED 44PX ICON RAIL &amp; PRIORITY SORT</text>

  <!-- Collapsed Rail -->
  <rect x="580" y="60" width="60" height="320" rx="12" fill="#141210" stroke="#2e2923" stroke-width="1.5"/>
  <rect x="590" y="80" width="40" height="36" rx="8" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <text x="605" y="103" class="ui" font-size="13" font-weight="700" fill="#e5a445">C</text>
  <circle cx="624" cy="110" r="4.5" fill="#e5a445" stroke="#141210" stroke-width="1.5"/>

  <rect x="590" y="124" width="40" height="36" rx="8" fill="#1e1b17"/>
  <text x="605" y="147" class="ui" font-size="13" font-weight="700" fill="#a6d189">X</text>
  <circle cx="624" cy="154" r="4.5" fill="#e78284" stroke="#141210" stroke-width="1.5"/>

  <rect x="590" y="168" width="40" height="36" rx="8" fill="#1e1b17"/>
  <text x="605" y="191" class="ui" font-size="13" font-weight="700" fill="#8caaee">A</text>
  <circle cx="624" cy="198" r="4.5" fill="#e5a445" stroke="#141210" stroke-width="1.5"/>

  <text x="605" y="356" class="ui" font-size="15" fill="#a89c8a">»</text>

  <!-- Hover Tooltip off Rail -->
  <g filter="url(#shadow)">
    <rect x="652" y="124" width="386" height="36" rx="8" fill="#221f1a" stroke="#453d33" stroke-width="1"/>
    <text x="668" y="147" class="ui" font-size="12" fill="#e8dfd0">2. Approve Redis production migration? · api-gateway <tspan fill="#e78284">(blocked)</tspan></text>
  </g>

  <!-- Sort Popover -->
  <g filter="url(#shadow)">
    <rect x="652" y="200" width="240" height="114" rx="10" fill="#221f1a" stroke="#453d33" stroke-width="1"/>
    <text x="668" y="224" class="ui" font-size="11" font-weight="600" fill="#6f6659">Sort agents</text>
    <rect x="660" y="234" width="224" height="32" rx="7" fill="#221f1a"/>
    <text x="676" y="255" class="ui" font-size="12.8" fill="#e8dfd0">Priority (Needs you → Working)</text>
    <rect x="660" y="270" width="224" height="32" rx="7" fill="#352e25"/>
    <text x="676" y="291" class="ui" font-size="12.8" font-weight="600" fill="#e8dfd0">Grouped by project</text>
    <text x="862" y="291" class="ui" font-size="13" fill="#e5a445">✓</text>
  </g>

  <!-- Feature Callouts -->
  <rect x="580" y="404" width="560" height="196" rx="11" fill="#141210" stroke="#2e2923" stroke-width="1"/>
  <text x="604" y="436" class="ui" font-size="14" font-weight="700" fill="#e5a445">What agents-plus adds over stock Herdr</text>
  <text x="604" y="466" class="ui" font-size="12.5" fill="#e8dfd0">• Live subagent cards for Claude Code Task &amp; Antigravity invoke_subagent</text>
  <text x="604" y="492" class="ui" font-size="12.5" fill="#e8dfd0">• Model tier badges (opus, sonnet, haiku, pro, flash) + live tool actions</text>
  <text x="604" y="518" class="ui" font-size="12.5" fill="#e8dfd0">• Reuses discovered repo favicons from spaces-plus on project headers</text>
  <text x="604" y="544" class="ui" font-size="12.5" fill="#e8dfd0">• Collapsible 44px rail keeps real agent icons &amp; status badges</text>
  <text x="604" y="570" class="ui" font-size="12.5" fill="#e8dfd0">• Zero polling while Herdr window is minimized or inactive</text>
</svg>`;

// 4. SPACES-PLUS VISUAL (1200x580): Repo Favicons, Git Worktree Nesting, Collapsed Favicon Rail
const spacesSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="580" viewBox="0 0 1200 580">
  ${COMMON_DEFS}
  <rect width="1200" height="580" rx="12" fill="#0f0e0c" stroke="#2e2923" stroke-width="2"/>

  <text x="56" y="44" class="ui" font-size="13" font-weight="700" fill="#a89c8a">EXPANDED · AUTO-DISCOVERED REPO FAVICONS &amp; GIT WORKTREES</text>
  <rect x="56" y="60" width="440" height="476" rx="12" fill="#141210" stroke="#2e2923" stroke-width="1.5"/>

  <text x="76" y="90" class="ui" font-size="12.5" font-weight="600" fill="#6f6659">Spaces</text>
  <rect x="454" y="72" width="26" height="26" rx="6" fill="#1e1b17"/>
  <text x="462.5" y="90" class="ui" font-size="15" fill="#a89c8a">+</text>

  <!-- Machine Header: wsl-debian -->
  <text x="76" y="122" class="ui" font-size="11.5" font-weight="600" fill="#a89c8a">▣  wsl-debian</text>
  <circle cx="454" cy="118" r="3.5" fill="#a6d189"/>
  <text x="468" y="122" class="ui" font-size="11" fill="#6f6659">▾</text>

  <!-- Space 1 (Main repo with Favicon + 2 nested Git Worktrees) -->
  <rect x="68" y="134" width="416" height="34" rx="8" fill="#352e25"/>
  <rect x="78" y="141" width="20" height="20" rx="5" fill="#1e2d2b"/>
  <circle cx="88" cy="151" r="6" fill="#81c8be"/>
  <text x="108" y="156" class="ui" font-size="13" font-weight="600" fill="#e8dfd0">api-gateway</text>
  <text x="448" y="156" class="mono" font-size="11.5" fill="#a6d189">↑2</text>

  <!-- Nested Worktree 1 -->
  <text x="94" y="190" class="mono" font-size="12" fill="#6f6659">├─ ⎇</text>
  <text x="134" y="190" class="ui" font-size="12.5" fill="#e8dfd0">feat-oauth-rotation</text>
  <text x="380" y="190" class="mono" font-size="11.5" fill="#6f6659">feat/oauth</text>
  <text x="452" y="190" class="mono" font-size="11.5" fill="#a6d189">↑1</text>

  <!-- Nested Worktree 2 -->
  <text x="94" y="220" class="mono" font-size="12" fill="#6f6659">└─ ⎇</text>
  <text x="134" y="220" class="ui" font-size="12.5" fill="#a89c8a">fix-rate-limiter</text>
  <text x="382" y="220" class="mono" font-size="11.5" fill="#6f6659">fix/limiter</text>

  <!-- Space 2 (Favicon SVG) -->
  <rect x="68" y="238" width="416" height="34" rx="8" fill="#141210"/>
  <rect x="78" y="245" width="20" height="20" rx="5" fill="#27231e"/>
  <polygon points="88,248 95,261 81,261" fill="#e5a445"/>
  <text x="108" y="260" class="ui" font-size="13" fill="#e8dfd0">herdr-setup</text>

  <!-- Space 3 (Favicon PNG) -->
  <rect x="68" y="276" width="416" height="34" rx="8" fill="#141210"/>
  <rect x="78" y="283" width="20" height="20" rx="5" fill="#2b2333"/>
  <rect x="83" y="288" width="10" height="10" rx="2.5" fill="#ca9ee6"/>
  <text x="108" y="298" class="ui" font-size="13" fill="#e8dfd0">web-dashboard</text>
  <text x="394" y="298" class="mono" font-size="11.5" fill="#6f6659">staging</text>
  <text x="448" y="298" class="mono" font-size="11.5" fill="#e78284">↓1</text>

  <!-- Space 4 (Fallback letter avatar) -->
  <rect x="68" y="314" width="416" height="34" rx="8" fill="#141210"/>
  <rect x="78" y="321" width="20" height="20" rx="5" fill="#5b8def"/>
  <text x="84" y="335" class="ui" font-size="11" font-weight="700" fill="#ffffff">C</text>
  <text x="108" y="336" class="ui" font-size="13" fill="#e8dfd0">cli-bench</text>

  <!-- Collapsed Favicon Rail -->
  <text x="560" y="44" class="ui" font-size="13" font-weight="700" fill="#a89c8a">44PX FAVICON RAIL + AUTO-DISCOVERY</text>
  <rect x="560" y="60" width="60" height="280" rx="12" fill="#141210" stroke="#2e2923" stroke-width="1.5"/>

  <rect x="570" y="82" width="40" height="36" rx="8" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <circle cx="590" cy="100" r="6.5" fill="#81c8be"/>
  <circle cx="604" cy="112" r="4" fill="#e5a445" stroke="#141210" stroke-width="1.5"/>

  <rect x="570" y="126" width="40" height="36" rx="8" fill="#1e1b17"/>
  <polygon points="590,137 597,151 583,151" fill="#e5a445"/>
  <circle cx="604" cy="156" r="4" fill="#a6d189" stroke="#141210" stroke-width="1.5"/>

  <rect x="570" y="170" width="40" height="36" rx="8" fill="#1e1b17"/>
  <rect x="584" y="182" width="12" height="12" rx="3" fill="#ca9ee6"/>

  <rect x="570" y="214" width="40" height="36" rx="8" fill="#1e1b17"/>
  <rect x="580" y="222" width="20" height="20" rx="5" fill="#5b8def"/>
  <text x="586" y="236" class="ui" font-size="11" font-weight="700" fill="#ffffff">C</text>

  <!-- Tooltip -->
  <g filter="url(#shadow)">
    <rect x="632" y="82" width="256" height="36" rx="8" fill="#221f1a" stroke="#453d33" stroke-width="1"/>
    <text x="648" y="105" class="ui" font-size="12" fill="#e8dfd0">1. api-gateway <tspan class="mono" fill="#a89c8a">(main · ↑2)</tspan></text>
  </g>

  <!-- Discovery Card -->
  <rect x="560" y="362" width="584" height="174" rx="11" fill="#141210" stroke="#2e2923" stroke-width="1"/>
  <text x="584" y="394" class="ui" font-size="14" font-weight="700" fill="#e5a445">Zero-config Favicon Resolution (Local + WSL + SSH)</text>
  <text x="584" y="424" class="ui" font-size="12.3" fill="#e8dfd0">• Scans common web roots: <tspan class="mono" fill="#f0c478">public/</tspan>, <tspan class="mono" fill="#f0c478">app/</tspan>, <tspan class="mono" fill="#f0c478">src/app/</tspan>, <tspan class="mono" fill="#f0c478">apps/web/</tspan>, <tspan class="mono" fill="#f0c478">assets/</tspan></text>
  <text x="584" y="450" class="ui" font-size="12.3" fill="#e8dfd0">• Supports <tspan class="mono" fill="#81c8be">.svg</tspan>, <tspan class="mono" fill="#81c8be">.png</tspan>, <tspan class="mono" fill="#81c8be">.webp</tspan>, and <tspan class="mono" fill="#81c8be">.ico</tspan> across remote machines</text>
  <text x="584" y="476" class="ui" font-size="12.3" fill="#e8dfd0">• Caches locally in <tspan class="mono" fill="#a89c8a">data/space-favicons/</tspan> and shares icons with <tspan class="mono" fill="#e5a445">agents-plus</tspan></text>
  <text x="584" y="502" class="ui" font-size="12.3" fill="#e8dfd0">• Preserves favicons even when sidebar is collapsed to the 44px rail</text>
</svg>`;

// 5. PANE-PLUS + STATUS-PLUS + TOOLS-MENU VISUAL (1200x560)
const chromeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="560" viewBox="0 0 1200 560">
  ${COMMON_DEFS}
  <rect width="1200" height="560" rx="12" fill="#0f0e0c" stroke="#2e2923" stroke-width="2"/>

  <!-- 1. TABS-PLUS + TOOLS-MENU -->
  <text x="44" y="38" class="ui" font-size="12" font-weight="700" fill="#a89c8a">TABS-PLUS &amp; DYNAMIC TOOLS-MENU POPOVER</text>
  <rect x="44" y="50" width="1112" height="44" rx="9" fill="#141210" stroke="#2e2923" stroke-width="1"/>
  <rect x="54" y="57" width="170" height="30" rx="7" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="70" y="77" class="ui" font-size="12.5" font-weight="600" fill="#e8dfd0">Refactor OAuth2 store</text>
  <rect x="232" y="57" width="120" height="30" rx="7" fill="#141210"/>
  <text x="248" y="77" class="ui" font-size="12.5" fill="#a89c8a">Plan Quotas</text>
  <rect x="854" y="58" width="78" height="28" rx="6" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <text x="870" y="76" class="ui" font-size="12" font-weight="600" fill="#e8dfd0">Tools ▾</text>
  <text x="954" y="76" class="ui" font-size="12" fill="#a89c8a">Files</text>
  <text x="1008" y="76" class="ui" font-size="12" fill="#a89c8a">Changes</text>
  <text x="1088" y="76" class="ui" font-size="13" fill="#6f6659">─   □   ×</text>

  <!-- Tools Menu Popover -->
  <g filter="url(#shadow)">
    <rect x="760" y="98" width="244" height="180" rx="9" fill="#221f1a" stroke="#453d33" stroke-width="1"/>
    <text x="776" y="118" class="ui" font-size="10.8" font-weight="600" fill="#6f6659">Plugins &amp; Tools</text>
    <rect x="768" y="126" width="228" height="44" rx="7" fill="#221f1a"/>
    <text x="808" y="145" class="ui" font-size="12.5" font-weight="600" fill="#e8dfd0">Skillshare</text>
    <text x="808" y="160" class="ui" font-size="10.5" fill="#6f6659">Manage skills &amp; agents (auto-detected)</text>
    <circle cx="786" cy="148" r="5" fill="none" stroke="#a89c8a" stroke-width="1.5"/>

    <rect x="768" y="174" width="228" height="44" rx="7" fill="#2c2721"/>
    <text x="808" y="193" class="ui" font-size="12.5" font-weight="600" fill="#e8dfd0">Memex</text>
    <text x="808" y="208" class="ui" font-size="10.5" fill="#a89c8a">Search &amp; resume history</text>
    <circle cx="786" cy="196" r="5" fill="none" stroke="#e5a445" stroke-width="1.5"/>

    <rect x="768" y="222" width="228" height="44" rx="7" fill="#352e25"/>
    <text x="808" y="241" class="ui" font-size="12.5" font-weight="600" fill="#e8dfd0">Plan Quotas</text>
    <text x="808" y="256" class="ui" font-size="10.5" fill="#a89c8a">Live quotas &amp; token usage</text>
    <circle cx="786" cy="244" r="5" fill="none" stroke="#e5a445" stroke-width="1.5"/>
    <circle cx="982" cy="244" r="3.5" fill="#e5a445"/>
  </g>

  <!-- 2. PANE-PLUS -->
  <text x="44" y="224" class="ui" font-size="12" font-weight="700" fill="#a89c8a">PANE-PLUS HEADER (WSL ~ SHORTENING · GIT BRANCH PILL · ↓ LIVE JUMP)</text>
  <rect x="44" y="238" width="680" height="156" rx="10" fill="#181613" stroke="#e5a445" stroke-width="1.2"/>
  <rect x="45" y="239" width="678" height="32" rx="9" fill="#1e1b17"/>
  <line x1="44" y1="271" x2="724" y2="271" stroke="#2e2923" stroke-width="1"/>
  <circle cx="62" cy="255" r="5" fill="#e5a445"/>
  <text x="76" y="259" class="ui" font-size="12.2" font-weight="600" fill="#e8dfd0">Claude Code</text>
  <text x="160" y="259" class="mono" font-size="11.5" fill="#6f6659">~/Projects/api-gateway</text>
  <rect x="322" y="246" width="96" height="19" rx="4" fill="#27231e"/>
  <text x="332" y="259" class="mono" font-size="10.5" fill="#e5a445">⎇ feat/oauth</text>

  <!-- ↓ Live pill + hover split/zoom/close buttons -->
  <rect x="526" y="246" width="52" height="19" rx="4" fill="#27231e" stroke="#2e2923" stroke-width="1"/>
  <text x="535" y="259" class="ui" font-size="10.5" font-weight="600" fill="#e5a445">↓ Live</text>
  <text x="602" y="260" class="mono" font-size="12.5" fill="#a89c8a">[◫]  [⊟]  [⤢]  [×]</text>

  <text x="64" y="304" class="mono" font-size="12" fill="#a89c8a">… viewing scrollback 140 lines above live prompt …</text>
  <text x="64" y="330" class="mono" font-size="12" fill="#a6d189">+  await redis.evalsha(ROTATE_SHA, 1, familyKey, jti);</text>
  <text x="64" y="356" class="mono" font-size="12" fill="#e8dfd0">Click "↓ Live" in the pane header to jump straight back to bottom.</text>

  <!-- 3. STATUS-PLUS -->
  <text x="44" y="446" class="ui" font-size="12" font-weight="700" fill="#a89c8a">STATUS-PLUS BAR (LIVE BREAKDOWN · SUBAGENT BADGE · QUICK PILLS &amp; HOTKEYS)</text>
  <rect x="44" y="460" width="1112" height="34" rx="8" fill="#141210" stroke="#2e2923" stroke-width="1.2"/>
  <text x="64" y="481" class="ui" font-size="12" fill="#a89c8a">▣  wsl-debian     ⎇  feat/oauth</text>
  <circle cx="268" cy="477" r="3.5" fill="#e5a445"/>
  <text x="280" y="481" class="ui" font-size="12" fill="#a89c8a">4 agents</text>
  <text x="336" y="481" class="ui" font-size="12" fill="#e5a445">· 2 working</text>
  <rect x="408" y="468" width="48" height="18" rx="4" fill="#352e25"/>
  <text x="416" y="481" class="ui" font-size="10.5" font-weight="600" fill="#e5a445">3 subs</text>
  <text x="466" y="481" class="ui" font-size="12" fill="#a6d189">· 1 done</text>
  <text x="520" y="481" class="ui" font-size="12" font-weight="700" fill="#e78284">· 1 needs you</text>

  <!-- Quick Pills + Shortcut Hints -->
  <rect x="854" y="466" width="66" height="22" rx="5" fill="#27231e"/>
  <text x="869" y="481" class="ui" font-size="11" fill="#e8dfd0">Memex</text>
  <rect x="926" y="466" width="66" height="22" rx="5" fill="#352e25" stroke="#e5a445" stroke-width="1"/>
  <text x="940" y="481" class="ui" font-size="11" font-weight="600" fill="#e8dfd0">Quotas</text>
  <text x="1008" y="481" class="mono" font-size="11" fill="#6f6659">Ctrl+Shift+P  commands</text>

  <text x="44" y="524" class="mono" font-size="11.5" fill="#6f6659">Global shortcuts:  Ctrl+Shift+M → Focus/Open Memex   ·   Ctrl+Shift+U → Focus/Open Plan Quotas   ·   Ctrl+Shift+B → Toggle 44px Icon Rail</text>
</svg>`;

const jobs = [
  ["memex", memexSvg],
  ["plan-quotas", quotasSvg],
  ["agents-plus", agentsSvg],
  ["spaces-plus", spacesSvg],
  ["toolbar", chromeSvg],
  ["pane-plus", chromeSvg.replace('width="1200" height="560" viewBox="0 0 1200 560"', 'width="1440" height="428" viewBox="24 198 720 214"')],
];

for (const [name, content] of jobs) {
  mkdirSync(`${ROOT}/packages/${name}`, { recursive: true });
  const [x, y, w, h] = content.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
  const stamp = `<text x="${x + w - 14}" y="${y + h - 9}" text-anchor="end" class="ui" font-size="10" fill="#8a7f70">Illustration, sample data</text></svg>`;
  await sharp(Buffer.from(content.replace(/<\/svg>\s*$/, stamp)))
    .png({ compressionLevel: 9 })
    .toFile(`${ROOT}/packages/${name}/preview.png`);
  console.log(`Wrote packages/${name}/preview.png`);
}
