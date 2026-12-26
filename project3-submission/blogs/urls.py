from django.contrib.auth.views import LoginView, LogoutView
from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register, name='register'),
    path('study/<path:path>', views.study, name='study'),
    path('', views.home, name='home'),
    path('posts/<int:pk>/', views.detail, name='detail'),
    path('posts/new/', views.new_post, name='new_post'),
    path('posts/<int:pk>/edit/', views.edit_post, name='edit_post'),
    path('login/', LoginView.as_view(template_name='blogs/login.html'), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
]
