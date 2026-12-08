# log-change.ps1: so voi lan chay truoc, ghi cac file da sua/them/xoa vao muc "Nhật ký thay đổi" trong README.md
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Note)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$readme = Join-Path $root 'README.md'
$snap = Join-Path $root '.readme-snapshot.json'
$ext = '.js', '.html', '.css', '.json', '.yml', '.ps1', '.txt'
$skip = '\\(node_modules|dist|\.git|tmp|backup|tools\.bak)\\'
$now = @{}
Get-ChildItem -Path $root -Recurse -File | Where-Object {
  $ext -contains $_.Extension.ToLower() -and $_.FullName -notmatch $skip -and
  $_.Name -notin 'package-lock.json', '.readme-snapshot.json'
} | ForEach-Object {
  $now[$_.FullName.Substring($root.Length + 1).Replace('\', '/')] = (Get-FileHash $_.FullName -Algorithm SHA1).Hash
}
$note = ($Note -join ' ').Trim()
$utf8 = New-Object Text.UTF8Encoding($false)
$first = -not (Test-Path $snap)
$added = @(); $changed = @(); $removed = @()
if (-not $first) {
  $old = @{}
  (Get-Content $snap -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $old[$_.Name] = $_.Value }
  foreach ($k in $now.Keys) { if (-not $old.ContainsKey($k)) { $added += $k } elseif ($old[$k] -ne $now[$k]) { $changed += $k } }
  foreach ($k in $old.Keys) { if (-not $now.ContainsKey($k)) { $removed += $k } }
}
if ($first -and -not $note) {
  [IO.File]::WriteAllText($snap, ($now | ConvertTo-Json), $utf8)
  'Đã tạo mốc ban đầu (chưa ghi README). Từ lần sau sẽ ghi các file đã đổi.'; return
}
if (-not ($added.Count + $changed.Count + $removed.Count) -and -not $note) { 'Không có thay đổi.'; return }

$e = @('', '### ' + (Get-Date -Format 'yyyy-MM-dd HH:mm'))
if ($note) { $e += $note }
foreach ($k in ($changed | Sort-Object)) { $e += ('- sửa: `{0}`' -f $k) }
foreach ($k in ($added | Sort-Object)) { $e += ('- thêm: `{0}`' -f $k) }
foreach ($k in ($removed | Sort-Object)) { $e += ('- xóa: `{0}`' -f $k) }

$hdr = '## Nhật ký thay đổi'
$lines = New-Object System.Collections.Generic.List[string]
if (Test-Path $readme) { [IO.File]::ReadAllLines($readme, [Text.Encoding]::UTF8) | ForEach-Object { $lines.Add($_) } }
$i = $lines.FindIndex([Predicate[string]]{ param($s) $s.Trim() -eq $hdr })
if ($i -lt 0) { $lines.Add(''); $lines.Add($hdr); $i = $lines.Count - 1 }
$lines.InsertRange($i + 1, [string[]]$e)
[IO.File]::WriteAllLines($readme, $lines, $utf8)
[IO.File]::WriteAllText($snap, ($now | ConvertTo-Json), $utf8)
"Đã ghi README.md: sửa $($changed.Count), thêm $($added.Count), xóa $($removed.Count)."