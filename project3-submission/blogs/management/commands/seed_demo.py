import json
from pathlib import Path
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from blogs.models import BlogPost


class Command(BaseCommand):
    help = '为本地演示准备两名只读用户和两篇初始博文'

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()
        for name in ['jimmy', 'lin']:
            if not User.objects.filter(username=name).exists():
                User.objects.create_user(name, password='Blog-Lab-03!')
                self.stdout.write(f'已创建本地演示账号 {name}')
        if BlogPost.objects.exists():
            self.stdout.write('已有博文，保留现有数据。')
            return
        author, created = User.objects.get_or_create(username='淀粉')
        if created:
            author.set_unusable_password()
            author.save()
        samples = Path(__file__).resolve().parents[2] / 'samples.json'
        for item in json.loads(samples.read_text(encoding='utf-8')):
            BlogPost.objects.create(owner=author, **item)
        self.stdout.write('已载入两篇博文。')
