# Run API with the repo virtualenv (avoids broken PATH / wrong base Python).
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$venvPython = Join-Path $here "..\.venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
    Write-Error "Missing $venvPython — create the venv from repo root: py -3.12 -m venv .venv"
}
Set-Location $here
& $venvPython main.py
