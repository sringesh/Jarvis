# Cyrian one-line installer for Windows 10 and 11 (stock Windows PowerShell 5.1 and the built-in curl.exe).
#
#   curl.exe -fsSL https://raw.githubusercontent.com/Sringesh/jarvis/main/get.ps1 | powershell -NoProfile -ExecutionPolicy Bypass -Command -
#
# Downloads the latest release's installer, runs it silently (per user, no admin prompt) and opens Cyrian.
# Use curl.exe, not curl: in Windows PowerShell 5.1, curl is an alias for Invoke-WebRequest.
#
# Environment:
#   CYRIAN_VERSION   install that release (for example v0.2.0) instead of the latest
#   CYRIAN_REPO      GitHub owner/repo to download from (default Sringesh/jarvis)
#   CYRIAN_URL       exact installer URL to use instead
#   CYRIAN_NO_OPEN   set to 1 to install without starting Cyrian
#
# Read from stdin, PowerShell runs each complete statement as soon as it has it, so everything sits in one
# script block that closes on the last line: a download cut off halfway through runs nothing. Keep this file
# ASCII; Windows PowerShell reads piped text in the console code page.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'

  # Keep in step with the "Attach to a draft release" step in .github/workflows/release.yml.
  $name = 'Cyrian-windows-x64-setup.exe'
  $repo = if ($env:CYRIAN_REPO) { $env:CYRIAN_REPO } elseif ($env:JARVIS_REPO) { $env:JARVIS_REPO } else { 'Sringesh/jarvis' }
  $ver = if ($env:CYRIAN_VERSION) { $env:CYRIAN_VERSION } else { $env:JARVIS_VERSION }
  $url = if ($env:CYRIAN_URL) { $env:CYRIAN_URL } else { $env:JARVIS_URL }
  if (-not $url) {
    if ($ver) { $url = "https://github.com/$repo/releases/download/$ver/$name" }
    else { $url = "https://github.com/$repo/releases/latest/download/$name" }
  }

  if (-not [Environment]::Is64BitOperatingSystem) {
    Write-Host 'error: Cyrian needs 64-bit Windows.' -ForegroundColor Red
    exit 1
  }

  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('cyrian-' + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  $setup = Join-Path $tmp $name

  try {
    Write-Host 'Cyrian installer'
    Write-Host "-> downloading $url"
    $curl = Get-Command curl.exe -CommandType Application -ErrorAction SilentlyContinue
    if ($curl) {
      & $curl.Source -fsSL $url -o $setup
      if ($LASTEXITCODE -ne 0) { throw "download failed: $url (curl exit code $LASTEXITCODE)" }
    } else {
      [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      Invoke-WebRequest -Uri $url -OutFile $setup -UseBasicParsing
    }
    if (-not (Test-Path $setup) -or (Get-Item $setup).Length -lt 1MB) { throw "download failed: $url" }

    # Close a running copy so the installer can replace it (including older Jarvis/Roamies builds).
    $dirs = @(
      (Join-Path $env:LOCALAPPDATA 'Cyrian'), (Join-Path $env:ProgramFiles 'Cyrian'),
      (Join-Path $env:LOCALAPPDATA 'Jarvis'), (Join-Path $env:ProgramFiles 'Jarvis')
    )
    Get-Process -Name cyrian, jarvis, roamies -ErrorAction SilentlyContinue | Where-Object {
      $p = $_.Path; $p -and ($dirs | Where-Object { $p.StartsWith($_, [StringComparison]::OrdinalIgnoreCase) })
    } | Stop-Process -Force -ErrorAction SilentlyContinue

    Write-Host '-> installing'
    $proc = Start-Process -FilePath $setup -ArgumentList '/S' -Wait -PassThru
    if ($proc.ExitCode -ne 0) { throw "the installer failed (exit code $($proc.ExitCode))" }

    $app = @((Join-Path $env:LOCALAPPDATA 'Cyrian'), (Join-Path $env:ProgramFiles 'Cyrian')) | ForEach-Object { Join-Path $_ 'cyrian.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $app) { throw 'the installer finished, but Cyrian is not where it should be' }
    # Remove any old binaries from pre-rename installs in the same folder.
    Get-ChildItem (Split-Path $app) -Filter 'roamies*.exe' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
    Get-ChildItem (Split-Path $app) -Filter 'jarvis*.exe' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

    if ($env:CYRIAN_NO_OPEN -ne '1' -and $env:JARVIS_NO_OPEN -ne '1') { Start-Process -FilePath $app }
    Write-Host "Cyrian is installed in $(Split-Path $app)" -ForegroundColor Green
  } catch {
    Write-Host "error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
  } finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  }
}

