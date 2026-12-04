#!/bin/sh
# System Load's reader for Linux: every 2 seconds it writes what it sees to a JSON file.
# Stops by itself when Herdr closes, or after 9 minutes (the mod then starts a new one).
# usage: sampler.sh OUT_FILE
out="$1"; mkdir -p "$(dirname "$out")"
exec awk -v out="$out" -v every=2 -v keep=60 '
function num(s) { gsub(/[^0-9.]/, "", s); return s == "" ? "null" : s + 0 }
function push(k, v,   i) { n[k]++; h[k, n[k]] = v; if (n[k] > keep) { for (i = 1; i < n[k]; i++) h[k, i] = h[k, i + 1]; n[k]-- } }
function list(k,   i, s) { s = ""; for (i = 1; i <= n[k]; i++) s = s (i > 1 ? "," : "") h[k, i]; return "[" s "]" }
function esc(s) { gsub(/\\/, "\\\\", s); gsub(/"/, "\\\"", s); return s }
BEGIN {
  while ((getline l < "/proc/cpuinfo") > 0) {
    if (l ~ /^model name/ && name == "") { sub(/^[^:]*: */, "", l); name = l }
    if (l ~ /^processor/) threads++
    if (l ~ /^core id/) { sub(/^[^:]*: */, "", l); core[l] = 1 }
    if (l ~ /^cpu MHz/) { sub(/^[^:]*: */, "", l); mhzSum += l; mhzN++ }
  }
  close("/proc/cpuinfo"); for (c in core) cores++; if (!cores) cores = threads
  smi = (system("command -v nvidia-smi >/dev/null 2>&1") == 0)
  start = systime()
  for (;;) {
    if (systime() - start > 540) exit
    if (system("pgrep -x herdr-app >/dev/null 2>&1 || pgrep -x herdr >/dev/null 2>&1") != 0) exit
    per = ""; total = "null"
    while ((getline l < "/proc/stat") > 0) {
      if (l !~ /^cpu/) continue
      split(l, f, " "); id = f[1]; busy = f[2] + f[3] + f[4] + f[7] + f[8]; all = busy + f[5] + f[6]
      load = (id in pa && all > pa[id]) ? 100 * (busy - pb[id]) / (all - pa[id]) : 0
      pa[id] = all; pb[id] = busy; load = sprintf("%.1f", load)
      if (id == "cpu") total = load; else per = per (per == "" ? "" : ",") load
    }
    close("/proc/stat")
    mhzSum = 0; mhzN = 0
    while ((getline l < "/proc/cpuinfo") > 0) if (l ~ /^cpu MHz/) { sub(/^[^:]*: */, "", l); mhzSum += l; mhzN++ }
    close("/proc/cpuinfo")
    while ((getline l < "/proc/meminfo") > 0) {
      split(l, f, " ")
      if (f[1] == "MemTotal:") memT = f[2] * 1024; if (f[1] == "MemAvailable:") memA = f[2] * 1024
      if (f[1] == "Committed_AS:") com = f[2] * 1024; if (f[1] == "CommitLimit:") lim = f[2] * 1024
    }
    close("/proc/meminfo")
    used = memT - memA; ramPct = sprintf("%.1f", 100 * used / memT)
    gpu = "null"
    if (smi) {
      cmd = "nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw,power.limit --format=csv,noheader,nounits 2>/dev/null"
      if ((cmd | getline g) > 0) {
        split(g, f, /, */)
        gpu = sprintf("{\"name\":\"%s\",\"load\":%s,\"memUsed\":%s,\"memTotal\":%s,\"temp\":%s,\"power\":%s,\"powerLimit\":%s}", esc(f[1]), num(f[2]), num(f[3]) * 1048576, num(f[4]) * 1048576, num(f[5]), num(f[6]), num(f[7]))
        push("gpu", num(f[2]))
      }
      close(cmd)
    }
    if (pass++ > 0) push("cpu", total); push("ram", ramPct)
    tmp = out ".tmp"
    printf "{\"at\":%d000,\"every\":%d,\"cpu\":{\"name\":\"%s\",\"cores\":%d,\"threads\":%d,\"load\":%s,\"mhz\":%d,\"perCore\":[%s]},\"ram\":{\"used\":%d,\"total\":%d,\"committed\":%d,\"commitLimit\":%d},\"gpu\":%s,\"history\":{\"cpu\":%s,\"gpu\":%s,\"ram\":%s}}\n", systime(), every, esc(name), cores, threads, total, (mhzN ? mhzSum / mhzN : 0), per, used, memT, com, lim, gpu, list("cpu"), list("gpu"), list("ram") > tmp
    close(tmp); system("mv -f \"" tmp "\" \"" out "\""); system("sleep " every)
  }
}'
