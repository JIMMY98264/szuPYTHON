from functools import wraps
from pathlib import Path

from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.forms import UserCreationForm
from django.views.static import serve
from django.views.decorators.cache import never_cache
from django.utils.http import url_has_allowed_host_and_scheme
from django.contrib.auth.decorators import login_required
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render

from .forms import PostForm
from .models import BlogPost


def site_owner_required(view):
    @login_required
    @wraps(view)
    def guarded(request, *args, **kwargs):
        if not request.user.is_superuser:
            return render(request, 'blogs/denied.html', status=403)
        return view(request, *args, **kwargs)
    return guarded


def register(request):
    if request.user.is_authenticated:
        return redirect('home')
    target = request.POST.get('next') or request.GET.get('next', '')
    if not target.startswith('/') or not url_has_allowed_host_and_scheme(target, {request.get_host()}):
        target = '/'
    form = UserCreationForm(request.POST if request.method == 'POST' else None)
    if request.method == 'POST' and form.is_valid():
        if form.cleaned_data['username'] == '淀粉':
            form.add_error('username', '请换一个用户名。')
        else:
            login(request, form.save())
            return redirect(target)
    return render(request, 'blogs/register.html', {'form': form, 'next': target})


@login_required
@never_cache
def study(request, path):
    return serve(request, path, document_root=Path(__file__).parent / 'hub')


@never_cache
def home(request):
    query = request.GET.get('q', '').strip()[:100]
    topic = request.GET.get('topic', '')
    posts = BlogPost.objects.select_related('owner')
    if topic in BlogPost.Topic.values:
        posts = posts.filter(topic=topic)
    else:
        topic = ''
    if query:
        match = Q(title__icontains=query)
        if request.user.is_authenticated:
            match |= Q(text__icontains=query)
        posts = posts.filter(match)
    for post in posts:
        # Even a short post keeps at least three quarters of its text private.
        limit = 96 if request.user.is_authenticated else min(40, len(post.text) // 4)
        post.preview = post.text[:limit] + ('…' if len(post.text) > limit else '')
    return render(request, 'blogs/home.html', {
        'posts': list(posts), 'q': query, 'topic': topic,
        'topics': BlogPost.Topic.choices,
    })


@login_required
@never_cache
def detail(request, pk):
    post = get_object_or_404(BlogPost.objects.select_related('owner'), pk=pk)
    return render(request, 'blogs/detail.html', {'post': post})


@site_owner_required
def new_post(request):
    form = PostForm(request.POST if request.method == 'POST' else None)
    if request.method == 'POST' and form.is_valid():
        post = form.save(commit=False)
        post.owner = request.user
        post.save()
        messages.success(request, '文章已发布')
        return redirect('detail', pk=post.pk)
    return render(request, 'blogs/new.html', {'form': form})


@site_owner_required
def edit_post(request, pk):
    post = get_object_or_404(BlogPost.objects.select_related('owner'), pk=pk)
    data = request.POST if request.method == 'POST' else None
    form = PostForm(data, instance=post)
    if request.method == 'POST' and form.is_valid():
        form.save()
        messages.success(request, '修改已保存')
        return redirect('detail', pk=post.pk)
    return render(request, 'blogs/edit.html', {'form': form, 'post': post})
