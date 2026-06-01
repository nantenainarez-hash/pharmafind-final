from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from .serializers import UserSerializer, RegisterSerializer, LoginSerializer
from .models import User


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'token': token.key,
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        # Support username ou email
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if not username or not password:
            return Response(
                {'detail': 'Identifiant et mot de passe requis.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Essayer de trouver l'utilisateur par email si @ dans l'identifiant
        user = None
        if '@' in username:
            try:
                u = User.objects.get(email__iexact=username)
                user = authenticate(request, username=u.username, password=password)
            except User.DoesNotExist:
                pass
        else:
            user = authenticate(request, username=username, password=password)

        if not user:
            return Response(
                {'detail': 'Identifiant ou mot de passe incorrect.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.is_active:
            return Response(
                {'detail': 'Ce compte est désactivé. Contactez l\'administrateur.'},
                status=status.HTTP_403_FORBIDDEN
            )

        token, _ = Token.objects.get_or_create(user=user)

        # Infos supplémentaires pour les pharmaciens
        user_data = UserSerializer(user).data
        if user.role == 'pharmacy':
            try:
                pharmacy = user.pharmacy
                user_data['pharmacy_id'] = pharmacy.id
                user_data['pharmacy_name'] = pharmacy.name
                user_data['pharmacy_verified'] = pharmacy.verified
            except Exception:
                user_data['pharmacy_id'] = None
                user_data['pharmacy_name'] = None
                user_data['pharmacy_verified'] = False

        return Response({
            'token': token.key,
            'user': user_data
        })


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            request.user.auth_token.delete()
        except Exception:
            pass
        return Response({'detail': 'Déconnexion réussie.'})


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

    def retrieve(self, request, *args, **kwargs):
        user = self.get_object()
        data = UserSerializer(user).data
        if user.role == 'pharmacy':
            try:
                pharmacy = user.pharmacy
                data['pharmacy_id'] = pharmacy.id
                data['pharmacy_name'] = pharmacy.name
                data['pharmacy_verified'] = pharmacy.verified
            except Exception:
                data['pharmacy_id'] = None
        return Response(data)
