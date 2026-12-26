# 淀粉手记 · Python Project 3

Django 项目 Blog，应用 blogs，数据库 SQLite。版本 p3-v1.0。[项目源码](https://github.com/JIMMY98264/szuPYTHON/tree/main/project3-submission) · [GitHub 主页](https://github.com/JIMMY98264) 。报告见 [report/main.pdf](report/main.pdf)。

## 本地运行

Windows 安装 Python 3.12 或以上，解压后双击 start.bat。第一次启动需要联网安装 Django。浏览器访问 http://127.0.0.1:8033/ ，在终端按 Ctrl+C 停止。测试环境为 Windows、Python 3.14.5、Django 6.1.4。

手动运行（PowerShell，在 manage.py 所在目录执行）

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_demo
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8033
~~~

macOS / Linux 用 python3 创建虚拟环境，并将其余命令的解释器路径换成 .venv/bin/python。测试命令为 python manage.py test blogs，需先激活环境或使用上述解释器路径。

## 演示流程

1. 初次运行 seed_demo 在空文章表中载入两篇后台样文，并创建普通账号 jimmy 和 lin，演示密码均为 `Blog-Lab-03!`。命令保留已有账号及文章。演示账户仅限本机使用。
2. 访客从首页看日期、筛选分类、按 / 搜索标题和正文，点击文章阅读全文。直接访问 /posts/new/ 会进入登录页。
3. jimmy 登录，点击“写文章”，输入标题和正文，选择分类并发布。记下地址中的编号，打开“编辑文章”，改标题后保存并刷新。编号和发布时间保持不变。
4. 复制上一步的编辑地址，退出并登录 lin。原文可读，访问 /posts/3/edit/（以实际编号为准）会得到 403。点击“返回原文”核对标题。
5. 首页“学习中心”打开 StudyHub 副本，四个课程页面可离线使用。GitHub 按钮打开 https://github.com/JIMMY98264 。

## 从空库复现后台录入

在新解压目录中完成依赖安装和 migrate，先运行 `python manage.py createsuperuser`，用户名可用“淀粉”。启动服务后访问 /admin/，在 Blogs → 博文 → 增加 中依次录入 blogs/samples.json 的两篇内容。作者由后台自动填写。随后运行 seed_demo 创建两个演示账号。已有样文的环境可以另建管理员，后台入口相同。

## 文件与数据

- Blog/settings.py 设定本机访问、中文界面和亚洲上海时区。首次启动生成本地密钥。
- blogs/models.py 定义文章及作者。forms.py 限定可提交的字段。views.py 完成查询、发布和作者校验。
- blogs/templates/blogs/ 是页面模板，blogs/static/blogs/ 是主题和插画，blogs/static/hub/ 是原 StudyHub 的可运行页面副本。
- blogs/tests.py 覆盖访客、作者、其他账号及表单边界。report/ 包含 PDF、XeLaTeX 源稿和实测截图。
- 数据库、运行密钥、虚拟环境均留在本机。项目使用 Django 开发服务器和本地演示账户。

## 来源

本人的 StudyHub 课程网站、深圳大学 Python 程序设计 Project 3 作业课件与第 7 周课件。报告沿用 Chao Fan、Kewei Ou 的深圳大学实验报告模板。ChatGPT 辅助代码编写、测试与报告整理，首页昼夜插画由 OpenAI 图像工具生成。
