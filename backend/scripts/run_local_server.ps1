$ErrorActionPreference = "Stop"
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
Set-Location $repositoryRoot

foreach ($name in @(
    "DJANGO_SECRET_KEY",
    "DJANGO_DEBUG",
    "DJANGO_ALLOWED_HOSTS",
    "POSTGRES_DB",
    "POSTGRES_USER",
    "POSTGRES_PASSWORD",
    "POSTGRES_HOST",
    "POSTGRES_PORT",
    "CORS_ALLOWED_ORIGINS"
)) {
    $value = [Environment]::GetEnvironmentVariable($name, "User")
    if ([string]::IsNullOrWhiteSpace($value)) {
        throw "Missing user environment variable: $name"
    }
    Set-Item "Env:$name" $value
}
$tmdbKey = [Environment]::GetEnvironmentVariable("TMDB_API_KEY", "User")
if (-not [string]::IsNullOrWhiteSpace($tmdbKey)) {
    $env:TMDB_API_KEY = $tmdbKey
}

$python = Join-Path $repositoryRoot ".venv\Scripts\python.exe"
$managePy = Join-Path $repositoryRoot "backend\manage.py"
& $python $managePy runserver 127.0.0.1:8000
exit $LASTEXITCODE