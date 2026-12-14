from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CineTrackUserAdmin(UserAdmin):
    list_display = ("username", "email", "role", "account_status", "is_active", "is_staff")
    list_filter = ("role", "account_status", "is_active", "is_staff")
    fieldsets = UserAdmin.fieldsets + (("CineTrack access", {"fields": ("role", "account_status")}),)
    add_fieldsets = UserAdmin.add_fieldsets + (("CineTrack access", {"fields": ("email", "role", "account_status")}),)