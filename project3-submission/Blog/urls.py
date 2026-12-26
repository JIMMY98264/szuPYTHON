from django.contrib import admin
from django.urls import include, path

admin.site.has_permission = lambda request: request.user.is_active and request.user.is_superuser

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('blogs.urls')),
]
