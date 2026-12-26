from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render

from .forms import PostForm
from .models import BlogPost


def home(request):
    query = request.GET.get('q', '').strip()[:100]
    topic = request.GET.get('topic', '')
    posts = BlogPost.objects.select_related('owner')
    if topic in BlogPost.Topic.values:
        posts = posts.filter(topic=topic)
    else:
        topic = ''
    if query:
        posts = posts.filter(Q(title__icontains=query) | Q(text__icontains=query))
    return render(request, 'blogs/home.html', {
        'posts': list(posts), 'q': query, 'topic': topic,
        'topics': BlogPost.Topic.choices,
    })


def detail(request, pk):
    post = get_object_or_404(BlogPost.objects.select_related('owner'), pk=pk)
    return render(request, 'blogs/detail.html', {'post': post})


@login_required
def new_post(request):
    form = PostForm(request.POST if request.method == 'POST' else None)
    if request.method == 'POST' and form.is_valid():
        post = form.save(commit=False)
        post.owner = request.user
        post.save()
        messages.success(request, '文章已发布')
        return redirect('detail', pk=post.pk)
    return render(request, 'blogs/new.html', {'form': form})


@login_required
def edit_post(request, pk):
    post = get_object_or_404(BlogPost.objects.select_related('owner'), pk=pk)
    # Check ownership on both GET and POST, before binding submitted data.
    if post.owner_id != request.user.pk:
        return render(request, 'blogs/denied.html', {'post': post}, status=403)
    data = request.POST if request.method == 'POST' else None
    form = PostForm(data, instance=post)
    if request.method == 'POST' and form.is_valid():
        form.save()
        messages.success(request, '修改已保存')
        return redirect('detail', pk=post.pk)
    return render(request, 'blogs/edit.html', {'form': form, 'post': post})
