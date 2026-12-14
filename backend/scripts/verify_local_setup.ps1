$ErrorActionPreference = "Stop"
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
Set-Location $repositoryRoot

$requiredVariables = @(
    "DJANGO_SECRET_KEY",
    "DJANGO_DEBUG",
    "DJANGO_ALLOWED_HOSTS",
    "POSTGRES_DB",
    "POSTGRES_USER",
    "POSTGRES_PASSWORD",
    "POSTGRES_HOST",
    "POSTGRES_PORT",
    "CORS_ALLOWED_ORIGINS",
    "DJANGO_SUPERUSER_PASSWORD"
)

foreach ($name in $requiredVariables) {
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
$psql = Join-Path $env:ProgramFiles "PostgreSQL\18\bin\psql.exe"
if (-not (Test-Path $python)) { throw "Python environment not found: $python" }
if (-not (Test-Path $psql)) { throw "PostgreSQL client not found: $psql" }

$env:PGPASSWORD = $env:POSTGRES_PASSWORD
& $psql -X -w -A -t -P pager=off -v ON_ERROR_STOP=1 `
    -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT `
    -U $env:POSTGRES_USER -d $env:POSTGRES_DB `
    -c "SELECT current_user || '|' || current_database() || '|' || current_setting('server_version')"
if ($LASTEXITCODE -ne 0) { throw "PostgreSQL connection failed." }

$connectionCheck = "import os,sys; sys.path.insert(0,'backend'); os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings'); import django; django.setup(); from django.db import connection; connection.ensure_connection(); cursor=connection.cursor(); cursor.execute('SELECT current_user,current_database()'); print('Django DB connection:',cursor.fetchone())"
& $python -c $connectionCheck
if ($LASTEXITCODE -ne 0) { throw "Django PostgreSQL connection failed." }

& $python $managePy check
if ($LASTEXITCODE -ne 0) { throw "Django system check failed." }
& $python $managePy migrate --noinput
if ($LASTEXITCODE -ne 0) { throw "Django migrations failed." }
& $python $managePy makemigrations --check --dry-run
if ($LASTEXITCODE -ne 0) { throw "Migration consistency check failed." }

$adminCheck = "from apps.accounts.models import User; print('exists' if User.objects.filter(username='cinetrack-admin').exists() else 'missing')"
$adminState = (& $python $managePy shell -c $adminCheck | Out-String).Trim()
if ($LASTEXITCODE -ne 0) { throw "Admin existence check failed." }
if ($adminState -match "missing") {
    & $python $managePy createsuperuser --noinput --username cinetrack-admin --email admin@cinetrack.local
    if ($LASTEXITCODE -ne 0) { throw "Admin account creation failed." }
} else {
    Write-Output "Admin account already exists; no duplicate created."
}

$loginCheck = "import os; from django.contrib.auth import get_user_model; from django.test import Client; user=get_user_model().objects.get(username='cinetrack-admin'); client=Client(HTTP_HOST='localhost'); response=client.post('/admin/login/', {'username':user.username,'password':os.environ['DJANGO_SUPERUSER_PASSWORD']}); admin_status=client.get('/admin/').status_code; print('Admin role:',user.role); print('Admin login redirect:',response.status_code); print('Admin page status:',admin_status); raise SystemExit(0 if user.role=='ADMIN' and response.status_code==302 and admin_status==200 else 1)"
& $python $managePy shell -c $loginCheck
if ($LASTEXITCODE -ne 0) { throw "Admin role/login verification failed." }

& $python -m pytest -c (Join-Path $repositoryRoot "backend\pytest.ini")
if ($LASTEXITCODE -ne 0) { throw "Backend tests failed." }