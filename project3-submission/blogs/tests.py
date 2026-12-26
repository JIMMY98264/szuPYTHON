from io import StringIO
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from .models import BlogPost


class BlogTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.author = User.objects.create_user('jimmy')
        cls.other = User.objects.create_user('lin')
        cls.post = BlogPost.objects.create(
            title='同名文章', text='二分查找', owner=cls.author
        )
        cls.detail = reverse('detail', args=[cls.post.pk])
        cls.edit = reverse('edit_post', args=[cls.post.pk])
        cls.new = reverse('new_post')
        cls.data = {'title': '同名文章', 'text': '更新正文', 'topic': 'project'}

    def test_guest_reads_newest_first(self):
        second = BlogPost.objects.create(title='另一篇', text='正文', owner=self.other)
        page = self.client.get('/')
        self.assertEqual(page.context['posts'], [second, self.post])
        self.assertContains(self.client.get(self.detail), '二分查找')
        self.assertNotContains(self.client.get(self.detail), '编辑文章')

    def test_guest_redirected_for_both_methods(self):
        for url in (self.new, self.edit):
            for method in (self.client.get, self.client.post):
                self.assertRedirects(method(url), '/login/?next=' + url)

    def test_creation_binds_session_even_for_duplicate_title(self):
        self.client.force_login(self.other)
        self.assertFalse(self.client.get(self.new).context['form'].is_bound)
        response = self.client.post(self.new, {**self.data, 'owner': self.author.pk})
        self.assertEqual(BlogPost.objects.count(), 2)
        newest = BlogPost.objects.first()
        self.assertEqual(newest.owner, self.other)
        self.assertRedirects(response, reverse('detail', args=[newest.pk]))

    def test_preloaded_edit_persists_on_same_row(self):
        self.client.force_login(self.author)
        form = self.client.get(self.edit).context['form']
        self.assertEqual(form.initial['title'], self.post.title)
        self.assertEqual(form.initial['text'], self.post.text)
        original_date = self.post.date_added
        response = self.client.post(self.edit, {**self.data, 'title': '新标题', 'owner': self.other.pk})
        self.assertRedirects(response, self.detail)
        self.post.refresh_from_db()
        self.assertEqual(BlogPost.objects.count(), 1)
        self.assertEqual(self.post.owner, self.author)
        self.assertEqual(self.post.date_added, original_date)
        self.assertContains(self.client.get(self.detail), '新标题')
        self.assertEqual(self.post.text, '更新正文')

    def test_other_author_denied_before_form(self):
        self.client.force_login(self.other)
        self.assertNotContains(self.client.get(self.detail), '编辑文章')
        self.assertEqual(self.client.get(self.edit).status_code, 403)
        self.assertEqual(self.client.post(self.edit, self.data).status_code, 403)
        self.post.refresh_from_db()
        self.assertEqual(self.post.text, '二分查找')
        self.assertEqual(self.post.topic, 'notes')

    def test_invalid_forms(self):
        self.client.force_login(self.author)
        for url in (self.new, self.edit):
            for field, value in [('text', '  '), ('title', ' '), ('title', '字'*121)]:
                form = self.client.post(url, {**self.data, field: value}).context['form']
                self.assertIn(field, form.errors)
        self.assertEqual(BlogPost.objects.count(), 1)
        self.post.refresh_from_db()
        self.assertEqual(self.post.text, '二分查找')

    def test_search_and_category(self):
        self.assertContains(self.client.get('/', {'q':'查找', 'topic':'notes'}), self.post.title)
        self.assertNotContains(self.client.get('/', {'q':'查找', 'topic':'life'}), self.post.title)

    def test_unknown_post(self):
        self.client.force_login(self.author)
        for url in ('/posts/999/', '/posts/999/edit/'):
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_text_is_escaped(self):
        self.post.text = '<script>alert(1)</script>'
        self.post.save()
        self.assertContains(self.client.get(self.detail), '&lt;script&gt;')

    def test_demo_preserves_existing_data(self):
        call_command('seed_demo', stdout=StringIO())
        self.assertEqual(BlogPost.objects.count(), 1)
        self.assertEqual(BlogPost.objects.first(), self.post)
