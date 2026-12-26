from django.conf import settings
from django.db import models


class BlogPost(models.Model):
    class Topic(models.TextChoices):
        NOTES = 'notes', '学习笔记'
        PROJECT = 'project', '项目实践'
        LIFE = 'life', '随笔'

    title = models.CharField('标题', max_length=120)
    text = models.TextField('正文')
    date_added = models.DateTimeField('发布时间', auto_now_add=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                              related_name='posts', verbose_name='作者')
    topic = models.CharField('分类', max_length=12, choices=Topic, default=Topic.NOTES)

    class Meta:
        ordering = ['-date_added', '-pk']
        verbose_name = verbose_name_plural = '博文'

    def __str__(self):
        return self.title
