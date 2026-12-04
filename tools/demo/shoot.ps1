# Takes the preview screenshots from the demo profile made by build.py. Windows only.
# Herdr commands return before they finish here, so every step waits before the window is closed.
$exe = "$env:LOCALAPPDATA\Programs\herdr-app\herdr-app.exe"
$env:HERDR_APP_HOME = "$env:LOCALAPPDATA\Temp\herdr-demo"; $env:HERDR_TELEMETRY = "0"; $env:HERDR_APP_NO_SOUND = "1"
if (-not (Test-Path "$env:HERDR_APP_HOME\.demo")) { throw "Run build.py first" }
$out = "$env:LOCALAPPDATA\Temp\herdr-shots"; New-Item -ItemType Directory -Force $out | Out-Null
$before = @(Get-Process herdr-app -ErrorAction SilentlyContinue | ForEach-Object Id)
foreach ($c in @("full",1.0),@("memex",1.1),@("plan-quotas",1.3),@("agent-family",1.4),@("project-logos",1.4),@("pane-plus",1.5),@("open-outside",1.5),@("toolbar",1.5),@("system-load",1.5)) {
  $f = "$env:HERDR_APP_HOME\settings.json"; $j = Get-Content $f -Raw | ConvertFrom-Json; $j.zoom = $c[1]
  [IO.File]::WriteAllText($f, ($j | ConvertTo-Json))
  [IO.File]::WriteAllText("$env:HERDR_APP_HOME\shared.json", '{"layout":"demo-' + $c[0] + '","workspace.panels":[],"frame.welcomed":true}')
  $p = Start-Process $exe -PassThru; Start-Sleep 8
  & $exe shot "$out\$($c[0]).png"; Start-Sleep 3
  if (-not $p.HasExited -and $before -notcontains $p.Id) { Stop-Process -Id $p.Id -Force }
  Start-Sleep 1
}
