from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Autorise uniquement les utilisateurs avec role='admin'."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'admin'
        )
