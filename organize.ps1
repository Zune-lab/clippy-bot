# Sap xep lai thu muc du an. Chay MOT LAN tu thu muc goc (noi co main.js):
#   powershell -ExecutionPolicy Bypass -File .\organize.ps1
# Chi di chuyen/doi ten, khong xoa file nao. Chay lai lan 2 cung an toan.
$ErrorActionPreference = 'Stop'
if (-not (Test-Path .\main.js) -and -not (Test-Path .\src\main.js)) { throw 'Hay chay tu thu muc goc cua du an (noi co main.js).' }

function MoveTo($from, $to) {
  if (Test-Path $from) {
    New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
    Move-Item $from $to -Force
    "moved  $from -> $to"
  }
}

# 1. ban demo trinh duyet -> demo\
if (Test-Path ui) {
  New-Item -ItemType Directory -Force demo | Out-Null
  Get-ChildItem ui -Filter 'clippy-demo-*.html' | ForEach-Object { Move-Item $_.FullName demo\ -Force; "moved  ui\$($_.Name) -> demo\" }
}

# 2. ma nguon app -> src\
MoveTo .\main.js .\src\main.js
MoveTo .\preload.js .\src\preload.js
MoveTo .\clippy-app.html .\src\clippy-app.html

# 3. ui\ (script build phim + du lieu) -> tools\
if ((Test-Path ui) -and -not (Test-Path tools)) { Rename-Item ui tools; 'renamed ui -> tools' }
elseif (Test-Path ui) { 'CANH BAO: da co tools\, giu nguyen ui\ - hay gop tay.' }

# 4. request mau Gemini -> tools\
MoveTo .\body.json .\tools\gemini-hi.json

# 5. script build tro toi clippy-app.html moi
if (Test-Path tools) {
  Get-ChildItem tools -Filter *.js | ForEach-Object {
    $t = [IO.File]::ReadAllText($_.FullName)
    $n = $t -replace "'\.\.',\s*'clippy-app\.html'", "'..', 'src', 'clippy-app.html'"
    if ($n -ne $t) { [IO.File]::WriteAllText($_.FullName, $n, (New-Object Text.UTF8Encoding $false)); "fixed  tools\$($_.Name)" }
  }
}

# 6. package.json: main tro vao src\
if (Test-Path package.json) {
  node -e "const p=require('./package.json');p.main='src/main.js';require('fs').writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')"
  'fixed  package.json (main = src/main.js)'
}

# 7. electron-builder.yml: chi dong goi src\
if (Test-Path electron-builder.yml) {
  $y = [IO.File]::ReadAllText((Resolve-Path electron-builder.yml))
  $y2 = $y -replace '(?m)^  - main\.js\r?\n  - preload\.js\r?\n  - clippy-app\.html\r?\n', ('  - "src/**"' + "`n")
  if ($y2 -ne $y) { [IO.File]::WriteAllText((Resolve-Path electron-builder.yml), $y2, (New-Object Text.UTF8Encoding $false)); 'fixed  electron-builder.yml' }
}

# 8. .gitignore
$need = 'node_modules/', 'dist/', '.env'
$have = if (Test-Path .gitignore) { Get-Content .gitignore } else { @() }
$add = $need | Where-Object { $have -notcontains $_ }
if ($add) { Add-Content .gitignore $add; "gitignore +$($add -join ', ')" }

# 9. README: them cau truc thu muc
if ((Test-Path README.md) -and -not (Select-String -Path README.md -SimpleMatch 'Cấu trúc thư mục' -Quiet)) {
  $r = [IO.File]::ReadAllText((Resolve-Path README.md))
  $nl = if ($r.Contains("`r`n")) { "`r`n" } else { "`n" }
  $blk = @'
## Cấu trúc thư mục

```
.
├─ src/            mã nguồn app: main.js, preload.js, clippy-app.html
├─ tools/          script build dữ liệu phim (build-film-*.js), film-*.json, gemini-hi.json (request mẫu)
├─ demo/           bản demo xem trong trình duyệt (clippy-demo-v*.html)
├─ build/          icon.ico cho bộ cài
├─ electron-builder.yml, package.json, .env, .gitignore
└─ dist/           bộ cài sinh ra khi chạy npm run dist (không commit)
```

- Chạy thử: `npm start`. Đóng gói: `npm run dist`.
- Script trong `tools/` đọc `../src/clippy-app.html` và `../.env`.

'@ -replace "`r?`n", $nl
  $m = '## Giới hạn của demo'
  if ($r.Contains($m)) { $i = $r.IndexOf($m); [IO.File]::WriteAllText((Resolve-Path README.md), $r.Insert($i, $blk + $nl), (New-Object Text.UTF8Encoding $false)); 'fixed  README.md' }
}

''
'Xong. Cau truc hien tai:'
Get-ChildItem -Force | Where-Object { $_.Name -notin 'node_modules', '.git', 'package-lock.json' } | ForEach-Object { if ($_.PSIsContainer) { "[$($_.Name)]"; Get-ChildItem $_.FullName -Name | ForEach-Object { "    $_" } } else { $_.Name } }
'Tiep theo: npm start de thu, roi npm run dist'

