# Builds the HAI app and installs/launches it on a connected Android phone.
# Usage: right-click -> "Run with PowerShell", or:
#   powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1
#
# Written for Windows PowerShell 5.1 (the default "Run with PowerShell"),
# so avoid PowerShell 7-only syntax such as the ?. and ?? operators.

$ErrorActionPreference = "Stop"
$mobileDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $mobileDir

# --- Locate Flutter -------------------------------------------------------
$flutterCmd = Get-Command flutter -ErrorAction SilentlyContinue
$flutter = if ($flutterCmd) { $flutterCmd.Source } else { $null }
if (-not $flutter) {
    $candidate = "C:\Users\user\flutter\bin\flutter.bat"
    if (Test-Path $candidate) {
        $flutter = $candidate
    } else {
        throw "Flutter not found. Install it from https://flutter.dev or add flutter\bin to PATH."
    }
}

# --- Ensure JAVA_HOME / ANDROID_HOME --------------------------------------
if (-not $env:JAVA_HOME) {
    $jdk = "C:\Program Files\Microsoft\jdk-17.0.21.103-hotspot"
    if (Test-Path (Join-Path $jdk "bin\java.exe")) { $env:JAVA_HOME = $jdk }
}
if (-not $env:ANDROID_HOME) {
    $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
    if (Test-Path $sdk) {
        $env:ANDROID_HOME = $sdk
        $env:ANDROID_SDK_ROOT = $sdk
    }
}

Write-Host "==> flutter pub get" -ForegroundColor Cyan
& $flutter pub get
if ($LASTEXITCODE -ne 0) { throw "flutter pub get failed." }

Write-Host "==> Building debug APK (first run downloads Gradle/Android dependencies)" -ForegroundColor Cyan
& $flutter build apk --debug
if ($LASTEXITCODE -ne 0) { throw "APK build failed." }

$apk = Join-Path $mobileDir "build\app\outputs\flutter-apk\app-debug.apk"
if (-not (Test-Path $apk)) { throw "APK not found at $apk" }
Write-Host "APK ready: $apk" -ForegroundColor Green

# --- Install on a connected device ----------------------------------------
$adb = Join-Path $env:ANDROID_HOME "platform-tools\adb.exe"
if (-not (Test-Path $adb)) {
    $adbCmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($adbCmd) { $adb = $adbCmd.Source } else { $adb = "adb" }
}

# Lines look like:  <serial>  device   (or unauthorized/offline for others).
$deviceLines = & $adb devices | Select-String -Pattern '\bdevice$'
if (-not $deviceLines) {
    Write-Host "No Android device detected." -ForegroundColor Yellow
    Write-Host "Copy this APK to your phone and open it, or connect a phone with USB debugging enabled:" -ForegroundColor Yellow
    Write-Host "  $apk"
    exit 0
}

Write-Host "==> Installing on connected device" -ForegroundColor Cyan
& $adb install -r $apk
if ($LASTEXITCODE -ne 0) { throw "adb install failed." }

Write-Host "==> Launching HAI" -ForegroundColor Cyan
& $adb shell am start -n "com.haimobile.hai_app/.MainActivity" | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "APK installed, but auto-launch failed. Open HAI from the phone's app drawer." -ForegroundColor Yellow
} else {
    Write-Host "Done. HAI should be open on your phone." -ForegroundColor Green
}
