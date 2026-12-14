from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    message = "Administrator access is required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.account_status == user.AccountStatus.ACTIVE
            and user.role == user.Role.ADMIN
        )