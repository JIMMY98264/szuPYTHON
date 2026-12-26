from django.contrib import admin
from .models import BlogPost


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = ('title', 'owner', 'topic', 'date_added')
    list_filter = ('topic', 'owner')
    search_fields = ('title', 'text')
    readonly_fields = ('owner', 'date_added')

    def save_model(self, request, obj, form, change):
        if not change:
            obj.owner = request.user
        super().save_model(request, obj, form, change)
