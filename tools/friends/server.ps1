# Serves "game files" on this PC only (http://localhost:@PORT@) for Rogue Duelist TCG. Started by Start Rogue Duelist.cmd.
# It also installs updates (tools/update_files.py, user 2026-12-20: "only Download differences Files" ... "make IT Auto
# restart in PC"): the game asks it to compare this folder's update-files.json with a release's file list, it fetches
# only the changed files' bytes from the release zip on GitHub, checks each one's SHA-256, swaps them in and starts
# itself again, and the game reloads. Nothing is changed until every file has arrived and checked out.
param([int]$Port = @PORT@)
$root = $PSScriptRoot
$Host.UI.RawUI.WindowTitle = 'Rogue Duelist - close this window to stop the game'
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8';
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.wasm'='application/wasm'; '.zip'='application/zip';
  '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.gif'='image/gif'; '.svg'='image/svg+xml';
  '.ico'='image/x-icon'; '.mp3'='audio/mpeg'; '.m4a'='audio/mp4'; '.ogg'='audio/ogg'; '.wav'='audio/wav'; '.mp4'='video/mp4';
  '.webm'='video/webm'; '.ttf'='font/ttf'; '.otf'='font/otf'; '.woff'='font/woff'; '.woff2'='font/woff2'; '.txt'='text/plain; charset=utf-8';
  '.webmanifest'='application/manifest+json'; '.lua'='text/plain; charset=utf-8'; '.py'='text/plain; charset=utf-8'; '.data'='application/octet-stream' }

# The updater: shared by this loop (plan) and the download runspace (start).
$updater = {
  Add-Type -AssemblyName System.Web.Extensions
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $releases = 'https://github.com/@REPO@/releases/download/'
  function Read-Json([string]$text) { $j = New-Object Web.Script.Serialization.JavaScriptSerializer; $j.MaxJsonLength = [int]::MaxValue; $j.DeserializeObject($text) }
  function Get-Hex([byte[]]$bytes) { $s = [Security.Cryptography.SHA256]::Create(); try { ([BitConverter]::ToString($s.ComputeHash($bytes))).Replace('-', '').ToLower() } finally { $s.Dispose() } }
  function Test-SafePath([string]$p) {
    if (-not $p -or $p.StartsWith('/') -or $p.Contains('\') -or $p.Contains(':')) { return $false }
    foreach ($part in $p.Split('/')) { if ($part -eq '' -or $part -eq '.' -or $part -eq '..') { return $false } }
    $true
  }
  function Get-Bytes([string]$url, [long]$first, [long]$last, [long]$total, $sync) {
    if (-not $url.StartsWith($releases)) { throw 'Unexpected download address.' }
    $req = [Net.HttpWebRequest]::Create($url); $req.UserAgent = 'Rogue-Duelist-Updater'; $req.Timeout = 60000; $req.ReadWriteTimeout = 60000
    if ($first -ge 0) { $req.AddRange($first, $last) }
    $resp = $req.GetResponse()
    try {
      if ($first -ge 0 -and ([int]$resp.StatusCode -ne 206 -or $resp.Headers['Content-Range'] -ne "bytes $first-$last/$total")) { throw 'GitHub did not send the requested part of the update.' }
      $in = $resp.GetResponseStream(); $ms = New-Object IO.MemoryStream; $buf = New-Object byte[] 262144
      while (($n = $in.Read($buf, 0, $buf.Length)) -gt 0) { $ms.Write($buf, 0, $n); if ($sync) { $sync.done += $n } }
      , $ms.ToArray()
    } finally { $resp.Close() }
  }
  # Compares the installed list with the release list at $listUrl; the plan goes into $sync.
  function New-Plan([string]$listUrl, [string]$archiveUrl, [string]$folder, [string]$root, $sync) {
    if (-not $archiveUrl.StartsWith($releases)) { throw 'Unexpected download address.' }
    $gz = Get-Bytes $listUrl -1 -1 0 $null
    $z = New-Object IO.Compression.GZipStream((New-Object IO.MemoryStream(, $gz)), [IO.Compression.CompressionMode]::Decompress)
    $r = New-Object IO.StreamReader($z, [Text.Encoding]::UTF8); $remote = Read-Json $r.ReadToEnd(); $r.Close()
    if ($remote['format'] -ne 1 -or -not $remote['archive']) { throw 'This update needs the full download.' }
    $local = (Read-Json ([IO.File]::ReadAllText((Join-Path $root 'update-files.json'), [Text.Encoding]::UTF8)))['files']
    $need = New-Object Collections.ArrayList; $removed = New-Object Collections.ArrayList
    foreach ($p in $remote['files'].Keys) {
      if (-not (Test-SafePath $p)) { throw 'The update lists an unsafe file name.' }
      $v = $remote['files'][$p]; $have = if ($local.ContainsKey($p)) { $local[$p] } else { $null }
      $same = $have -and [long]$have[0] -eq [long]$v[0] -and $have[1] -eq $v[1]
      if ($same) { $f = [IO.Path]::Combine($folder, $p); $same = [IO.File]::Exists($f) -and (New-Object IO.FileInfo($f)).Length -eq [long]$v[0] }
      if (-not $same) { [void]$need.Add(@($p, [long]$v[0], [string]$v[1], [long]$v[2], [long]$v[3], [int]$v[4])) }
    }
    foreach ($p in $local.Keys) { if (-not $remote['files'].ContainsKey($p) -and (Test-SafePath $p)) { [void]$removed.Add($p) } }
    # Neighbouring files in the zip come in one request (gaps under 256 KB, at most 32 MB a request).
    $sorted = @($need | Sort-Object { $_[3] }); $groups = New-Object Collections.ArrayList; $g = $null
    foreach ($e in $sorted) {
      $end = $e[3] + $e[4] - 1
      if ($g -and $e[3] - $g.last -le 262144 -and $end - $g.first -lt 33554432) { $g.last = [Math]::Max($g.last, $end); [void]$g.items.Add($e) }
      else { $g = @{ first = $e[3]; last = $end; items = (New-Object Collections.ArrayList) }; [void]$g.items.Add($e); [void]$groups.Add($g) }
    }
    $total = [long]0; foreach ($x in $groups) { $total += $x.last - $x.first + 1 }
    $files = @{}; foreach ($p in $remote['files'].Keys) { $files[$p] = @($remote['files'][$p][0], $remote['files'][$p][1]) }
    $sync.plan = @{ list = $listUrl; archive = $archiveUrl; size = [long]$remote['archive']['size']; version = [string]$remote['version']; groups = $groups; need = $need; removed = $removed; files = $files }
    @{ version = [string]$remote['version']; files = $need.Count; removed = $removed.Count; bytes = $total }
  }
  # Fetches and checks every changed file into .update\new; then asks the server loop to swap them in and restart.
  function Get-Update([string]$folder, $sync) {
    $plan = $sync.plan; $stage = Join-Path $folder '.update'; $new = Join-Path $stage 'new'
    if ([IO.Directory]::Exists($stage)) { [IO.Directory]::Delete($stage, $true) }
    [void][IO.Directory]::CreateDirectory($new)
    $sync.total = [long]0; foreach ($x in $plan.groups) { $sync.total += $x.last - $x.first + 1 }; $sync.done = [long]0; $sync.state = 'downloading'
    foreach ($g in $plan.groups) {
      $data = Get-Bytes $plan.archive $g.first $g.last $plan.size $sync
      foreach ($e in $g.items) {
        $at = [int]($e[3] - $g.first)
        if ($e[5] -eq 0) { $bytes = New-Object byte[] $e[4]; [Array]::Copy($data, $at, $bytes, 0, $e[4]) }
        else {
          $ds = New-Object IO.Compression.DeflateStream((New-Object IO.MemoryStream($data, $at, [int]$e[4])), [IO.Compression.CompressionMode]::Decompress)
          $out = New-Object IO.MemoryStream; $ds.CopyTo($out); $ds.Close(); $bytes = $out.ToArray()
        }
        if ($bytes.Length -ne $e[1] -or (Get-Hex $bytes) -ne $e[2]) { throw "A downloaded file is damaged ($($e[0])). Please try again." }
        $target = Join-Path $new ($e[0].Replace('/', '\')); [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
        [IO.File]::WriteAllBytes($target, $bytes)
      }
    }
    $sync.state = 'restarting'; $sync.apply = $true
  }
}
. $updater

# Swaps the checked files in (old ones kept in .update\old until all are in place, put back on any failure), writes
# the new update-files.json last and removes .update.
function Install-Update($sync) {
  $plan = $sync.plan; $folder = Split-Path $root -Parent; $stage = Join-Path $folder '.update'
  $new = Join-Path $stage 'new'; $old = Join-Path $stage 'old'; $moved = New-Object Collections.ArrayList; $placed = New-Object Collections.ArrayList
  function Move-Retry($from, $to) {
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($to))
    for ($i = 0; ; $i++) { try { [IO.File]::Move($from, $to); return } catch { if ($i -ge 20) { throw }; Start-Sleep -Milliseconds 250 } }
  }
  try {
    foreach ($p in @($plan.need | ForEach-Object { $_[0] }) + @($plan.removed)) {
      $f = Join-Path $folder ($p.Replace('/', '\'))
      if ([IO.File]::Exists($f)) { Move-Retry $f (Join-Path $old ($p.Replace('/', '\'))); [void]$moved.Add($p) }
    }
    foreach ($e in $plan.need) { $p = $e[0].Replace('/', '\'); Move-Retry (Join-Path $new $p) (Join-Path $folder $p); [void]$placed.Add($p) }
    $doc = @{ format = 1; version = $plan.version; files = $plan.files }
    $j = New-Object Web.Script.Serialization.JavaScriptSerializer; $j.MaxJsonLength = [int]::MaxValue
    $list = Join-Path $root 'update-files.json'; [IO.File]::WriteAllText("$list.new", $j.Serialize($doc), (New-Object Text.UTF8Encoding($false)))
    if ([IO.File]::Exists($list)) { [IO.File]::Delete($list) }; [IO.File]::Move("$list.new", $list)
    try { [IO.Directory]::Delete($stage, $true) } catch { }
  } catch {
    Write-Host "The update could not be installed: $($_.Exception.Message). The previous version is kept."
    foreach ($p in $placed) { try { [IO.File]::Delete((Join-Path $folder $p)) } catch { } }
    foreach ($p in $moved) { $q = $p.Replace('/', '\'); try { Move-Retry (Join-Path $old $q) (Join-Path $folder $q) } catch { } }
  }
}

function Send-Json($res, $obj, [int]$code = 200) {
  $j = New-Object Web.Script.Serialization.JavaScriptSerializer
  $bytes = [Text.Encoding]::UTF8.GetBytes($j.Serialize($obj))
  $res.StatusCode = $code; $res.ContentType = 'application/json; charset=utf-8'; $res.AddHeader('Cache-Control', 'no-store')
  $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length)
}
function Test-Writable {
  $folder = Split-Path $root -Parent
  if (-not $releases.Contains('/') -or $releases.Contains('@')) { return $false }
  try { $probe = Join-Path $folder ('.update-probe-' + [Guid]::NewGuid()); [IO.File]::WriteAllText($probe, ''); [IO.File]::Delete($probe); $true } catch { $false }
}

$sync = [hashtable]::Synchronized(@{ state = 'idle'; done = [long]0; total = [long]0; error = ''; apply = $false; plan = $null })
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
# After an update the old server may still be letting go of the port.
for ($i = 0; ; $i++) { try { $listener.Start(); break } catch { if ($i -ge 40) { Write-Host "The game could not start on port $Port. Is it already running?"; Start-Sleep 5; exit 1 }; Start-Sleep -Milliseconds 250; $listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add("http://localhost:$Port/") } }
Write-Host "Rogue Duelist TCG is running on http://localhost:$Port/"
Write-Host "Keep this window open while you play. Close it to stop the game."
while ($listener.IsListening -and -not $sync.apply) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
    if ($path.StartsWith('__update/')) {
      # Only the game's own page: a custom header that other sites cannot send without a CORS answer this server never gives.
      if ($req.Headers['X-Rogue-Update'] -ne '1' -or $req.Url.Host -ne 'localhost') { Send-Json $res @{ error = 'Forbidden' } 403 }
      elseif ($path -eq '__update/info') { Send-Json $res @{ ok = $true; writable = (Test-Writable); state = $sync.state } }
      elseif ($path -eq '__update/status') { Send-Json $res @{ state = $sync.state; done = $sync.done; total = $sync.total; error = $sync.error } }
      elseif ($req.HttpMethod -ne 'POST') { Send-Json $res @{ error = 'POST only' } 405 }
      elseif ($path -eq '__update/plan') {
        if ($sync.state -eq 'downloading' -or $sync.state -eq 'restarting') { Send-Json $res @{ error = 'An update is already running.' } 409 }
        else {
          $body = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd(); $ask = Read-Json $body
          try { $sync.state = 'idle'; $sync.error = ''; Send-Json $res (New-Plan ([string]$ask['list']) ([string]$ask['archive']) (Split-Path $root -Parent) $root $sync) }
          catch { Send-Json $res @{ error = $_.Exception.Message } 502 }
        }
      }
      elseif ($path -eq '__update/start') {
        if (-not $sync.plan -or $sync.state -eq 'downloading' -or $sync.state -eq 'restarting') { Send-Json $res @{ error = 'Nothing to download.' } 409 }
        else {
          $sync.state = 'downloading'; $sync.done = [long]0; $sync.error = ''
          $ps = [PowerShell]::Create()
          [void]$ps.AddScript('param($folder, $sync, $port)' + "`n" + $updater.ToString() + "`n" + 'try { Get-Update $folder $sync } catch { $sync.error = $_.Exception.Message; $sync.state = ''error'' }; try { (New-Object Net.WebClient).DownloadString("http://localhost:$port/__wake") | Out-Null } catch { }').AddArgument((Split-Path $root -Parent)).AddArgument($sync).AddArgument($Port)
          [void]$ps.BeginInvoke()
          Send-Json $res @{ state = 'downloading' }
        }
      }
      else { Send-Json $res @{ error = 'Unknown' } 404 }
      continue
    }
    if ($path -eq '') { $path = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if (-not $file.StartsWith([IO.Path]::GetFullPath($root)) -or -not [IO.File]::Exists($file)) {
      $res.StatusCode = 404
    } else {
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $res.AddHeader('Cache-Control', 'no-cache')
      $res.AddHeader('Accept-Ranges', 'bytes')
      $stream = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite, Delete')
      try {
        $len = $stream.Length; $start = 0; $end = $len - 1
        $range = $req.Headers['Range']
        if ($range -and $range -match '^bytes=(\d*)-(\d*)$') {
          if ($matches[1] -ne '') { $start = [int64]$matches[1] }
          if ($matches[2] -ne '') { $end = [Math]::Min([int64]$matches[2], $len - 1) }
          elseif ($matches[1] -eq '') { $start = [Math]::Max(0, $len - [int64]$matches[2]) }
          $res.StatusCode = 206
          $res.AddHeader('Content-Range', "bytes $start-$end/$len")
        }
        $res.ContentLength64 = [Math]::Max(0, $end - $start + 1)
        if ($req.HttpMethod -ne 'HEAD' -and $res.ContentLength64 -gt 0) {
          $stream.Position = $start; $left = $res.ContentLength64; $buf = New-Object byte[] 262144
          while ($left -gt 0) { $n = $stream.Read($buf, 0, [Math]::Min($buf.Length, $left)); if ($n -le 0) { break }; $res.OutputStream.Write($buf, 0, $n); $left -= $n }
        }
      } finally { $stream.Close() }
    }
  } catch { } finally { try { $res.Close() } catch { } }
}
if ($sync.apply) {
  # Give the page a moment to read "restarting", stop serving, swap the files in and start again from the new server.ps1.
  Start-Sleep -Milliseconds 700
  try { $listener.Stop(); $listener.Close() } catch { }
  Write-Host 'Installing the update ...'
  Install-Update $sync
  Start-Process powershell -WindowStyle Minimized -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$(Join-Path $root 'server.ps1')`"", '-Port', $Port)
}
