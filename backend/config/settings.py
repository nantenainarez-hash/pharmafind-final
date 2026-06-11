# ============================================================
#  PharmaFind — settings.py
#  Compatible MySQL / MariaDB 10.4+ et Django 4.1
#  SOLUTION: allauth retiré de AUTHENTICATION_BACKENDS
#  pour éviter le bug account_emailaddress
# ============================================================

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# ─────────────────────────────────────────────────────────────
# PATCH MariaDB 10.4 — AVANT toute config DB
# ─────────────────────────────────────────────────────────────
try:
    from django.db.backends.mysql.base     import DatabaseWrapper as _BaseDW
    from django.db.backends.mysql.features import DatabaseFeatures as _BaseDF
    from django.db.backends.mysql          import base as _mysql_base

    class _PatchedFeatures(_BaseDF):
        @property
        def can_return_columns_from_insert(self):   return False
        @property
        def can_return_rows_from_bulk_insert(self):  return False

    class _PatchedDatabaseWrapper(_BaseDW):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self.features = _PatchedFeatures(self)
        def check_database_version_supported(self):
            pass

    _mysql_base.DatabaseWrapper = _PatchedDatabaseWrapper

    from django.db.backends.mysql.features import DatabaseFeatures as _DF
    _DF.can_return_columns_from_insert   = False
    _DF.can_return_rows_from_bulk_insert = False
except Exception:
    pass
# ─────────────────────────────────────────────────────────────

SECRET_KEY    = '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'
DEBUG         = True
ALLOWED_HOSTS = ['*']

# ─────────────────────────────────────────────────────────────
# APPLICATIONS
# NOTE: allauth gardé uniquement pour socialaccount (Google)
#       mais PAS utilisé pour l'auth standard
# ─────────────────────────────────────────────────────────────
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites',
    'rest_framework',
    'rest_framework.authtoken',
    'corsheaders',
    'allauth',
    'allauth.account',
    'allauth.socialaccount',
    'allauth.socialaccount.providers.google',
    'accounts',
    'pharmacies',
    'medicines',
    'orders',
]

# ─────────────────────────────────────────────────────────────
# MIDDLEWARE
# ─────────────────────────────────────────────────────────────
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'allauth.account.middleware.AccountMiddleware',
]

ROOT_URLCONF     = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# ─────────────────────────────────────────────────────────────
# BASE DE DONNÉES MySQL / MariaDB
# ─────────────────────────────────────────────────────────────
DATABASES = {
    'default': {
        'ENGINE':   'django.db.backends.mysql',
        'NAME':     'pharmafind',
        'USER':     'root',
        'PASSWORD': '',
        'HOST':     'localhost',
        'PORT':     '3306',
        'OPTIONS': {
            'charset':      'utf8mb4',
            'init_command': (
                "SET sql_mode='STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION',"
                "character_set_connection=utf8mb4,"
                "collation_connection=utf8mb4_unicode_ci"
            ),
            'connect_timeout': 10,
        },
        'TEST': {
            'CHARSET':   'utf8mb4',
            'COLLATION': 'utf8mb4_unicode_ci',
        },
    }
}

# ─────────────────────────────────────────────────────────────
# AUTH
# IMPORTANT: ModelBackend UNIQUEMENT pour le login standard
# AllauthBackend est retiré → évite le bug account_emailaddress
# ─────────────────────────────────────────────────────────────
AUTH_USER_MODEL = 'accounts.User'

AUTHENTICATION_BACKENDS = [
    # ModelBackend gère username/password nativement — pas besoin d'allauth
    'django.contrib.auth.backends.ModelBackend',
]

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# ─────────────────────────────────────────────────────────────
# DJANGO-ALLAUTH (config minimale — pour Google OAuth uniquement)
# ─────────────────────────────────────────────────────────────
SITE_ID = 1

# Désactiver les fonctionnalités allauth qui nécessitent account_emailaddress
ACCOUNT_EMAIL_VERIFICATION    = 'none'
ACCOUNT_DEFAULT_HTTP_PROTOCOL = 'http'
ACCOUNT_ADAPTER               = 'allauth.account.adapter.DefaultAccountAdapter'

# Compatibilité multi-versions allauth
try:
    import allauth as _a
    _av = tuple(int(x) for x in _a.__version__.split('.')[:2])
except Exception:
    _av = (0, 0)

if _av >= (0, 56):
    ACCOUNT_LOGIN_METHODS = {'username'}
    ACCOUNT_SIGNUP_FIELDS = ['username*', 'password1*', 'password2*']
    # Note: ACCOUNT_EMAIL_REQUIRED et ACCOUNT_USERNAME_REQUIRED sont obsolètes
    # Le comportement est maintenant défini par ACCOUNT_SIGNUP_FIELDS
else:
    ACCOUNT_AUTHENTICATION_METHOD = 'username'

LOGIN_REDIRECT_URL  = '/'
LOGOUT_REDIRECT_URL = '/'

# ─────────────────────────────────────────────────────────────
# GOOGLE OAUTH2
# Obtenir sur console.cloud.google.com
# Redirect URI autorisée : http://localhost:8000/api/auth/google/callback/
# ─────────────────────────────────────────────────────────────


SOCIALACCOUNT_PROVIDERS = {
    'google': {
        'APP': {
            'client_id': GOOGLE_CLIENT_ID,
            'secret':    GOOGLE_CLIENT_SECRET,
            'key':       '',
        },
        'SCOPE':              ['profile', 'email'],
        'AUTH_PARAMS':        {'access_type': 'online'},
        'OAUTH_PKCE_ENABLED': True,
    }
}

SOCIALACCOUNT_EMAIL_VERIFICATION = 'none'
SOCIALACCOUNT_AUTO_SIGNUP        = True
SOCIALACCOUNT_STORE_TOKENS       = False

# ─────────────────────────────────────────────────────────────
# DJANGO REST FRAMEWORK
# ─────────────────────────────────────────────────────────────
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

# ─────────────────────────────────────────────────────────────
# CORS
# ─────────────────────────────────────────────────────────────
CORS_ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
]
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    'accept', 'accept-encoding', 'authorization',
    'content-type', 'dnt', 'origin', 'user-agent',
    'x-csrftoken', 'x-requested-with',
]

# ─────────────────────────────────────────────────────────────
# CSRF
# ─────────────────────────────────────────────────────────────
CSRF_TRUSTED_ORIGINS = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:8000',
]

# ─────────────────────────────────────────────────────────────
# FICHIERS
# ─────────────────────────────────────────────────────────────
STATIC_URL  = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL   = '/media/'
MEDIA_ROOT  = BASE_DIR / 'media'

# ─────────────────────────────────────────────────────────────
# INTERNATIONALISATION
# ─────────────────────────────────────────────────────────────
LANGUAGE_CODE = 'fr-fr'
TIME_ZONE     = 'Indian/Antananarivo'
USE_I18N      = True
USE_TZ        = True

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ─────────────────────────────────────────────────────────────
# LOGGING
# ─────────────────────────────────────────────────────────────
if DEBUG:
    LOGGING = {
        'version': 1,
        'disable_existing_loggers': False,
        'handlers': {'console': {'class': 'logging.StreamHandler'}},
        'loggers': {
            'django.db.backends': {
                'handlers':  ['console'],
                'level':     'WARNING',
                'propagate': False,
            },
        },
    }