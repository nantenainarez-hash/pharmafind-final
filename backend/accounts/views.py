from django.shortcuts import redirect
from django.conf import settings as django_settings
from django.contrib.auth import get_user_model, authenticate
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView
import requests
import json
import urllib.parse

User = get_user_model()

GOOGLE_TOKEN_URL    = 'https://oauth2.googleapis.com/token'
GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'


# ─────────────────────────────────────────────────────────────
# LOGIN — username OU email, sans allauth
# ─────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    Connexion par username ou email + password.
    N'utilise PAS allauth pour éviter le bug account_emailaddress.
    """
    username = request.data.get('username', '').strip()
    password = request.data.get('password', '')

    if not username or not password:
        return Response(
            {'non_field_errors': ['Veuillez saisir vos identifiants.']},
            status=400
        )

    # 1. Essai direct avec ModelBackend (username)
    user = authenticate(request, username=username, password=password)

    # 2. Si échec, essayer avec l'email → trouver le username correspondant
    if user is None:
        try:
            u = User.objects.get(email__iexact=username)
            user = authenticate(request, username=u.username, password=password)
        except User.DoesNotExist:
            pass
        except User.MultipleObjectsReturned:
            # Prendre le premier compte actif avec cet email
            for u in User.objects.filter(email__iexact=username, is_active=True):
                user = authenticate(request, username=u.username, password=password)
                if user:
                    break

    if user is None:
        return Response(
            {'non_field_errors': ['Email/identifiant ou mot de passe incorrect.']},
            status=400
        )

    if not user.is_active:
        return Response(
            {'non_field_errors': ['Ce compte est désactivé.']},
            status=400
        )

    token, _ = Token.objects.get_or_create(user=user)

    return Response({
        'token': token.key,
        'user': _user_data(user),
    })


# ─────────────────────────────────────────────────────────────
# REGISTER
# ─────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    from .serializers import RegisterSerializer
    ser = RegisterSerializer(data=request.data)
    if ser.is_valid():
        user  = ser.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'user': _user_data(user)}, status=201)
    return Response(ser.errors, status=400)


# ─────────────────────────────────────────────────────────────
# LOGOUT
# ─────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    try:
        request.user.auth_token.delete()
    except Exception:
        pass
    return Response({'detail': 'Déconnecté.'})


# ─────────────────────────────────────────────────────────────
# ME — profil courant
# ─────────────────────────────────────────────────────────────

@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def me_view(request):
    user = request.user
    if request.method == 'PATCH':
        updatable = ['first_name', 'last_name', 'email', 'phone']
        for field in updatable:
            if field in request.data:
                setattr(user, field, request.data[field])
        # Changement de mot de passe
        if 'password' in request.data:
            old = request.data.get('old_password', '')
            if not user.check_password(old):
                return Response(
                    {'old_password': ['Mot de passe actuel incorrect.']},
                    status=400
                )
            user.set_password(request.data['password'])
        user.save()
    return Response(_user_data(user))


# ─────────────────────────────────────────────────────────────
# GOOGLE OAUTH2
# ─────────────────────────────────────────────────────────────

class GoogleLoginRedirectView(APIView):
    """
    GET /api/auth/google/
    Redirige vers la page de consentement Google.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        client_id    = django_settings.GOOGLE_CLIENT_ID
        redirect_uri = django_settings.GOOGLE_REDIRECT_URI

        params = {
            'client_id':     client_id,
            'redirect_uri':  redirect_uri,
            'response_type': 'code',
            'scope':         'openid email profile',
            'access_type':   'offline',
            'prompt':        'select_account',
        }
        google_url = 'https://accounts.google.com/o/oauth2/v2/auth?' + urllib.parse.urlencode(params)
        return redirect(google_url)


class GoogleCallbackView(APIView):
    """
    GET /api/auth/google/callback/
    Reçoit le code Google, récupère email/nom, crée/connecte l'utilisateur.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        code         = request.query_params.get('code')
        error        = request.query_params.get('error')
        frontend_url = getattr(django_settings, 'FRONTEND_URL', 'http://localhost:3000')

        if error or not code:
            msg = error or 'Connexion Google annulée.'
            return redirect(f"{frontend_url}/connexion?error={urllib.parse.quote(msg)}")

        # 1. Échanger le code contre un access_token
        try:
            token_resp = requests.post(GOOGLE_TOKEN_URL, data={
                'code':          code,
                'client_id':     django_settings.GOOGLE_CLIENT_ID,
                'client_secret': django_settings.GOOGLE_CLIENT_SECRET,
                'redirect_uri':  django_settings.GOOGLE_REDIRECT_URI,
                'grant_type':    'authorization_code',
            }, timeout=10)
            token_data = token_resp.json()
        except Exception as e:
            return redirect(f"{frontend_url}/connexion?error={urllib.parse.quote(str(e))}")

        access_token = token_data.get('access_token')
        if not access_token:
            err_msg = token_data.get('error_description', 'Token Google invalide.')
            return redirect(f"{frontend_url}/connexion?error={urllib.parse.quote(err_msg)}")

        # 2. Récupérer les infos utilisateur Google
        try:
            userinfo_resp = requests.get(
                GOOGLE_USERINFO_URL,
                headers={'Authorization': f'Bearer {access_token}'},
                timeout=10
            )
            userinfo = userinfo_resp.json()
        except Exception as e:
            return redirect(f"{frontend_url}/connexion?error={urllib.parse.quote(str(e))}")

        google_email = userinfo.get('email', '').lower().strip()
        if not google_email:
            return redirect(f"{frontend_url}/connexion?error=Email+Google+introuvable")

        # 3. Créer ou retrouver l'utilisateur (sans allauth, directement)
        first_name = userinfo.get('given_name',  '')
        last_name  = userinfo.get('family_name', '')

        # Chercher par email d'abord
        try:
            user = User.objects.get(email__iexact=google_email)
        except User.DoesNotExist:
            # Créer un nouveau compte
            base_username = google_email.split('@')[0]
            username = base_username
            counter  = 1
            while User.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1

            user = User.objects.create(
                username=username,
                email=google_email,
                first_name=first_name,
                last_name=last_name,
                role='client',
                is_active=True,
            )
            user.set_unusable_password()  # pas de mot de passe — connexion Google
            user.save()
        except User.MultipleObjectsReturned:
            user = User.objects.filter(email__iexact=google_email).first()

        # 4. Token DRF
        token, _ = Token.objects.get_or_create(user=user)
        user_json = json.dumps(_user_data(user))

        # 5. Répondre
        # Si popup : fermer la fenêtre via postMessage
        # Si redirect standard : retourner au frontend avec params
        is_popup = request.query_params.get('popup') == '1'

        if is_popup:
            html = f"""<!DOCTYPE html>
<html><head><title>Connexion réussie</title></head>
<body>
<script>
  if (window.opener) {{
    window.opener.postMessage({{
      type: 'GOOGLE_AUTH_SUCCESS',
      token: '{token.key}',
      user: {user_json}
    }}, '{frontend_url}');
    window.close();
  }} else {{
    window.location.href = '{frontend_url}/connexion?token={token.key}&user=' + encodeURIComponent('{urllib.parse.quote(user_json)}');
  }}
</script>
<p style="font-family:sans-serif;text-align:center;margin-top:40px">
  Connexion réussie — fermeture en cours...
</p>
</body></html>"""
            from django.http import HttpResponse
            return HttpResponse(html, content_type='text/html; charset=utf-8')

        # Redirect standard
        user_encoded = urllib.parse.quote(user_json)
        return redirect(f"{frontend_url}/connexion?token={token.key}&user={user_encoded}")


# ─────────────────────────────────────────────────────────────
# Helper
# ─────────────────────────────────────────────────────────────

def _user_data(user):
    return {
        'id':         user.id,
        'username':   user.username,
        'email':      user.email,
        'first_name': user.first_name,
        'last_name':  user.last_name,
        'role':       getattr(user, 'role', 'client'),
        'phone':      getattr(user, 'phone', ''),
    }
