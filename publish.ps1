# Đóng gói phiên bản mới: tăng versionCode, build APK release (ký bằng signing.keystore),
# tạo dist\TankTalk.apk + dist\version.json để đưa lên GitHub Release.
# Chạy:  powershell -ExecutionPolicy Bypass -File publish.ps1 -Notes "Có gì mới"
#        thêm -NoBump để build lại đúng số phiên bản hiện tại (không tăng).
param([string]$Notes = "", [switch]$NoBump)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

if (-not (Test-Path "$root\signing.keystore") -or -not (Test-Path "$root\keystore.properties")) {
    throw "Thiếu signing.keystore / keystore.properties. Lấy lại từ bản sao lưu; KHÔNG tạo khoá mới, nếu không máy đã cài sẽ không cập nhật được."
}

# Gradle 8.7 cần JDK 17–21 (JBR của Android Studio bản mới là JDK 25)
if (-not $env:JAVA_HOME -or -not (Test-Path "$env:JAVA_HOME\bin\java.exe") -or ((& "$env:JAVA_HOME\bin\java.exe" -version 2>&1) -join ' ') -match 'version "2[2-9]') {
    $jdk = Get-ChildItem "$env:USERPROFILE\.jdks" -Directory -ErrorAction SilentlyContinue | Where-Object Name -match '^(jbr|jdk|temurin|corretto)?-?(17|21)' | Select-Object -First 1
    if (-not $jdk) { throw "Cần JDK 17 hoặc 21 (đặt JAVA_HOME)." }
    $env:JAVA_HOME = $jdk.FullName
}
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }

$code = [int]((Get-Content "$root\version.txt" -Raw).Trim())
if (-not $NoBump) { $code++; [IO.File]::WriteAllText("$root\version.txt", "$code`n") }
$name = "1.0.$code"

Push-Location $root
try {
    & .\gradlew.bat :app:assembleRelease --console=plain -q
    if ($LASTEXITCODE -ne 0) { throw "build thất bại" }
} finally { Pop-Location }

$dist = "$root\dist"
New-Item -ItemType Directory -Force $dist | Out-Null
Copy-Item "$root\app\build\outputs\apk\release\app-release.apk" "$dist\TankTalk.apk" -Force
$json = [ordered]@{ versionCode = $code; versionName = $name; apk = "TankTalk.apk"; notes = $Notes } | ConvertTo-Json
[IO.File]::WriteAllText("$dist\version.json", $json, (New-Object Text.UTF8Encoding $false))

$kb = [math]::Round((Get-Item "$dist\TankTalk.apk").Length / 1KB)
Write-Host "Published $name ($kb KB) -> $dist"
Write-Host $json
