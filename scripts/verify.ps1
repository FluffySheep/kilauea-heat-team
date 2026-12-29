$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location $repoRoot

try {
	Write-Host "==> [1/3] npm run typecheck" -ForegroundColor Cyan
	npm run typecheck
	if ($LASTEXITCODE -ne 0) {
		Write-Host "VERIFY_FAIL step=typecheck exit_code=$LASTEXITCODE" -ForegroundColor Red
		exit $LASTEXITCODE
	}

	Write-Host "==> [2/3] npm run test" -ForegroundColor Cyan
	npm run test
	if ($LASTEXITCODE -ne 0) {
		Write-Host "VERIFY_FAIL step=test exit_code=$LASTEXITCODE" -ForegroundColor Red
		exit $LASTEXITCODE
	}

	Write-Host "==> [3/3] npm run build" -ForegroundColor Cyan
	npm run build
	if ($LASTEXITCODE -ne 0) {
		Write-Host "VERIFY_FAIL step=build exit_code=$LASTEXITCODE" -ForegroundColor Red
		exit $LASTEXITCODE
	}

	Write-Host "VERIFY_PASS" -ForegroundColor Green
	exit 0
}
finally {
	Pop-Location
}
