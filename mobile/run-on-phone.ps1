# Builds the HAI app and installs/launches it on a connected Android phone.
#
# Usage (right-click -> "Run with PowerShell", or):
#   powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1
#   powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1 -Release
#   powershell -ExecutionPolicy Bypass -File .\run-on-phone.ps1 -SkipBuild
#
# Written for Windows PowerShell 5.1 (avoid ?. / ?? / ternary syntax).

[CmdletBinding()]
param(
    # Build a release APK instead of a debug one (much smaller to sideload).
    [switch]$Release,
    # Install the APK already in build\... without rebuilding.
    [switch]$SkipBuild
)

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
# Flutter itself prefers Android Studio's bundled JBR over JAVA_HOME when both
# exist; setting JDK 17 here mainly helps the Gradle wrapper / other tools.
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

# --- Locate adb -----------------------------------------------------------
$adb = Join-Path $env:ANDROID_HOME "platform-tools\adb.exe"
if (-not (Test-Path $adb)) {
    $adbCmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($adbCmd) { $adb = $adbCmd.Source } else { $adb = "adb" }
}

# --- Detect a connected device up front so we can target its ABI -----------
function Get-FirstDeviceSerial {
    param([string]$AdbPath)
    $deviceLines = & $AdbPath devices 2>$null
    foreach ($line in $deviceLines) {
        if ($line -match '^\s*(\S+)\s+device\s*$') { return $Matches[1] }
    }
    return $null
}

$serial = $env:ANDROID_SERIAL
if (-not $serial) { $serial = Get-FirstDeviceSerial -AdbPath $adb }

$targetPlatform = $null
$abi = $null
if ($serial) {
    $abi = ((& $adb -s $serial shell getprop ro.product.cpu.abi 2>$null | Out-String).Trim())
    switch -Regex ($abi) {
        '^arm64'   { $targetPlatform = 'android-arm64'; break }
        '^armeabi' { $targetPlatform = 'android-arm';   break }
        '^x86_64'  { $targetPlatform = 'android-x64';   break }
        default    { $targetPlatform = $null }
    }
    Write-Host ("Device {0} ABI={1} target={2}" -f $serial, $abi, ($(if ($targetPlatform) { $targetPlatform } else { 'universal' }))) -ForegroundColor Cyan
}

# --- Build ----------------------------------------------------------------
$mode = if ($Release) { "release" } else { "debug" }
$apkRel = "build\app\outputs\flutter-apk\app-$mode.apk"
$apk = Join-Path $mobileDir $apkRel

if (-not $SkipBuild) {
    Write-Host "==> flutter pub get" -ForegroundColor Cyan
    & $flutter pub get
    if ($LASTEXITCODE -ne 0) { throw "flutter pub get failed." }

    $buildArgs = @("build", "apk", "--$mode")
    if ($targetPlatform) {
        $buildArgs += @("--target-platform", $targetPlatform)
    }
    Write-Host ("==> flutter " + ($buildArgs -join " ")) -ForegroundColor Cyan
    & $flutter @buildArgs
    if ($LASTEXITCODE -ne 0) { throw "APK build failed." }
}

if (-not (Test-Path $apk)) {
    # Some invocations leave the APK under the same folder regardless; grab newest.
    $fallback = Get-ChildItem (Join-Path $mobileDir "build\app\outputs\flutter-apk") -Filter *.apk -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($fallback) {
        $apk = $fallback.FullName
    } else {
        throw "APK not found at $apkRel"
    }
}

$sizeMb = [math]::Round((Get-Item $apk).Length / 1MB, 1)
Write-Host ("APK ready: {0} ({1} MB)" -f $apk, $sizeMb) -ForegroundColor Green
if (-not $Release -and $sizeMb -gt 400) {
    Write-Host "The debug APK is large because native symbols are kept. Re-run with -Release for a much smaller APK." -ForegroundColor Yellow
}

# --- No device: leave the APK for manual sideloading ----------------------
if (-not $serial) {
    Write-Host "No Android device detected." -ForegroundColor Yellow
    Write-Host "Copy this APK to your phone and open it, or connect a phone with USB debugging and re-run this script." -ForegroundColor Yellow
    exit 0
}

# --- Install + launch -----------------------------------------------------
Write-Host "==> Installing on $serial" -ForegroundColor Cyan
& $adb -s $serial install -r $apk
if ($LASTEXITCODE -ne 0) { throw "adb install failed." }

Write-Host "==> Launching HAI" -ForegroundColor Cyan
& $adb -s $serial shell am start -n "com.haimobile.hai_app/.MainActivity" | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "APK installed, but auto-launch failed. Open HAI from the phone's app drawer." -ForegroundColor Yellow
} else {
    Write-Host "Done. HAI should be open on your phone." -ForegroundColor Green
}
