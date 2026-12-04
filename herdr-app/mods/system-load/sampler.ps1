# System Load's reader for Windows: every 2 seconds it writes what it sees to a JSON file.
# Stops by itself when Herdr closes, or after 9 minutes (the mod then starts a new one).
param([string]$Out, [int]$Every = 2)
$ErrorActionPreference = "SilentlyContinue"
New-Item -ItemType Directory -Force (Split-Path $Out) | Out-Null
$tmp = "$Out.tmp"; $start = Get-Date; $keep = 60
$proc = Get-CimInstance Win32_Processor | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem
$ramTotal = [double]$os.TotalVisibleMemorySize * 1KB
$smi = (Get-Command nvidia-smi).Source
$gpuName = $null
if (-not $smi) { $gpuName = (Get-CimInstance Win32_VideoController | Where-Object { $_.Name -notmatch "Virtual|Basic|Remote|Mirror" } | Select-Object -First 1).Name }
$hist = @{ cpu = @(); gpu = @(); ram = @() }
function Push($k, $v) { $a = @($hist[$k]) + [math]::Round($v, 1); if ($a.Count -gt $keep) { $a = $a[($a.Count - $keep)..($a.Count - 1)] }; $hist[$k] = $a }
while ($true) {
  if (((Get-Date) - $start).TotalMinutes -gt 9) { break }
  if (-not (Get-Process herdr-app)) { break }
  $t = Get-Date
  $pi = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation
  $total = $pi | Where-Object Name -eq "_Total"
  $cores = @($pi | Where-Object { $_.Name -notmatch "_Total" } | Sort-Object { [int]($_.Name -split ",")[0] }, { [int]($_.Name -split ",")[1] } | ForEach-Object { [math]::Min(100, [double]$_.PercentProcessorUtility) })
  $cpu = [math]::Min(100, [double]$total.PercentProcessorUtility)
  $mhz = [double]$proc.MaxClockSpeed * [double]$total.PercentProcessorPerformance / 100
  $mem = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
  $ramUsed = $ramTotal - [double]$mem.AvailableBytes
  $gpu = $null
  if ($smi) {
    $f = (& $smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw,power.limit --format=csv,noheader,nounits | Select-Object -First 1) -split ",\s*"
    $num = { param($s) $d = 0.0; if ([double]::TryParse($s, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$d)) { $d } else { $null } }
    $gpu = [ordered]@{ name = $f[0]; load = (& $num $f[1]); memUsed = (& $num $f[2]) * 1MB; memTotal = (& $num $f[3]) * 1MB; temp = (& $num $f[4]); power = (& $num $f[5]); powerLimit = (& $num $f[6]) }
  } else {
    $eng = Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine | Where-Object Name -match "engtype_3D"
    $load = ($eng | Measure-Object UtilizationPercentage -Sum).Sum
    $vram = (Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory | Measure-Object DedicatedUsage -Maximum).Maximum
    if ($gpuName -or $eng) { $gpu = [ordered]@{ name = $gpuName; load = [math]::Min(100, [double]$load); memUsed = [double]$vram } }
  }
  Push cpu $cpu; Push ram (100 * $ramUsed / $ramTotal); if ($gpu) { Push gpu $gpu.load }
  $o = [ordered]@{
    at = [DateTimeOffset]::Now.ToUnixTimeMilliseconds(); every = $Every
    cpu = [ordered]@{ name = $proc.Name.Trim(); cores = $proc.NumberOfCores; threads = $proc.NumberOfLogicalProcessors; load = $cpu; mhz = [math]::Round($mhz); maxMhz = $proc.MaxClockSpeed; perCore = $cores }
    ram = [ordered]@{ used = $ramUsed; total = $ramTotal; committed = [double]$mem.CommittedBytes; commitLimit = [double]$mem.CommitLimit }
    gpu = $gpu; history = $hist
  }
  [IO.File]::WriteAllText($tmp, ($o | ConvertTo-Json -Depth 4 -Compress)); Move-Item -Force $tmp $Out
  $left = $Every * 1000 - ((Get-Date) - $t).TotalMilliseconds; if ($left -gt 0) { Start-Sleep -Milliseconds $left }
}
