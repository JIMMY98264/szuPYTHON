from django import forms
from .models import BlogPost


class PostForm(forms.ModelForm):
    class Meta:
        model = BlogPost
        fields = ['title', 'topic', 'text']
        widgets = {
            'title': forms.TextInput(attrs={'placeholder': '为文章取个标题', 'autofocus': True}),
            'text': forms.Textarea(attrs={'placeholder': '从一个问题或一次尝试写起……', 'rows': 10}),
        }
