param(
  [Parameter(Mandatory = $true)]
  [string]$Email
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path "manage.py")) {
  throw "Run this from the Django repo root (where manage.py exists)."
}

# Pass email via environment variable to avoid code injection
$env:PROMOTE_EMAIL = $Email

$py = @"
import os
from django.contrib.auth import get_user_model
U = get_user_model()
email = os.environ['PROMOTE_EMAIL'].strip()
u = U.objects.filter(email__iexact=email).first()
if not u:
    raise SystemExit(f'User not found: {email}')
u.is_active = True
u.is_staff = True
u.is_superuser = True
u.save(update_fields=['is_active','is_staff','is_superuser'])
print('OK ->', u.email, 'is_staff=', u.is_staff, 'is_superuser=', u.is_superuser)
"@

poetry run python manage.py shell -c $py

Remove-Item Env:\PROMOTE_EMAIL -ErrorAction SilentlyContinue
