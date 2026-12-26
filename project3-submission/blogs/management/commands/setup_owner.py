from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = '在本机终端为站长淀粉设置密码'

    def handle(self, *args, **options):
        User = get_user_model()
        user, created = User.objects.get_or_create(username='淀粉')
        if not created and user.has_usable_password() and not user.is_superuser:
            raise CommandError('用户名已被读者使用，请通过 createsuperuser 创建独立站长。')
        call_command('changepassword', user.username)
        User.objects.filter(pk=user.pk).update(is_superuser=True, is_staff=True, is_active=True)
        self.stdout.write('站长账号已就绪。')
