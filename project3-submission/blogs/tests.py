from django.contrib.auth import get_user_model
from django.test import TestCase
from .models import BlogPost


class RoleTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.owner = User.objects.create_superuser('owner')
        cls.reader = User.objects.create_user('lin')
        cls.post = BlogPost.objects.create(owner=cls.reader, title='测试文章', text='介绍文字'*15+'仅正文可见')
        cls.url = f'/posts/{cls.post.pk}/'
        cls.edit = cls.url + 'edit/'
        cls.new = '/posts/new/'
        cls.data = dict(title='更新标题', topic='notes', text='完整内容')

    def test_preview(self):
        page = self.client.get('/')
        self.assertContains(page, self.post.title)
        self.assertNotContains(page, '仅正文可见')
        self.assertNotContains(page, '写文章')

    def test_short_preview(self):
        BlogPost.objects.create(owner=self.owner, title='短文', text='短句')
        self.assertNotContains(self.client.get('/'), '短句')

    def test_search(self):
        query = {'q': '仅正文可见'}
        self.assertNotContains(self.client.get('/', query), self.post.title)
        self.client.force_login(self.reader)
        self.assertContains(self.client.get('/', query), self.post.title)

    def test_guest(self):
        for url in (self.url, self.edit, self.new, '/study/index.html'):
            self.assertRedirects(self.client.get(url), '/login/?next=' + url)
        for url in (self.edit, self.new):
            self.assertEqual(self.client.post(url, self.data).status_code, 302)

    def test_register(self):
        pw = 'LabStudy_7398-cat'
        res = self.client.post('/register/', dict(username='student', password1=pw,
            password2=pw, is_staff='1', is_superuser='1', next=self.url))
        self.assertRedirects(res, self.url)
        user = get_user_model().objects.get(username='student')
        self.assertFalse(user.is_superuser or user.is_staff)
        self.assertContains(self.client.get(self.url), '仅正文可见')

    def test_reader(self):
        self.client.force_login(self.reader)
        page = self.client.get(self.url)
        self.assertContains(page, '仅正文可见')
        self.assertNotContains(page, '编辑文章')
        self.assertEqual(self.client.get('/study/index.html').status_code, 200)
        self.assertEqual(self.client.get('/admin/').status_code, 302)

    def test_reader_write_denied_even_on_own_old_post(self):
        self.client.force_login(self.reader)
        for url in (self.edit, self.new):
            self.assertEqual(self.client.get(url).status_code, 403)
            self.assertEqual(self.client.post(url, self.data).status_code, 403)
        self.assertEqual(BlogPost.objects.get().title, '测试文章')

    def test_owner_create(self):
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get(self.new).status_code, 200)
        self.client.post(self.new, dict(self.data, owner=self.reader.pk))
        self.assertEqual(BlogPost.objects.count(), 2)
        self.assertEqual(BlogPost.objects.get(title='更新标题').owner, self.owner)

    def test_owner_edit(self):
        self.client.force_login(self.owner)
        self.assertContains(self.client.get(self.edit), self.post.title)
        self.assertRedirects(self.client.post(self.edit, self.data), self.url)
        updated = BlogPost.objects.get()
        self.assertEqual(updated.title, '更新标题')
        self.assertEqual(updated.owner, self.reader)
        self.assertEqual(updated.date_added, self.post.date_added)

    def test_invalid_post(self):
        self.client.force_login(self.owner)
        self.client.post(self.edit, dict(self.data, text='  '))
        self.assertEqual(BlogPost.objects.get().title, '测试文章')

    def test_logout(self):
        self.client.force_login(self.owner)
        self.client.post('/logout/')
        self.assertEqual(self.client.get(self.url).status_code, 302)

    def test_study_files(self):
        self.assertEqual(self.client.get('/static/hub/index.html').status_code, 404)
        self.assertEqual(self.client.get('/study/pages/data-structure/data.js').status_code, 302)
        self.client.force_login(self.reader)
        self.assertEqual(self.client.get('/study/pages/data-structure/data.js').status_code, 200)
