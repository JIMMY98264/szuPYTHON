# 淀粉手记 · Python Project 3

[项目源码](https://github.com/JIMMY98264/szuPYTHON/tree/main/project3-submission) · [实验报告 PDF](report/main.pdf) · [GitHub 主页](https://github.com/JIMMY98264)

## 运行

Windows 安装 Python 3.12 或以上，解压后双击 start.bat。首次启动需要联网安装依赖。打开 http://127.0.0.1:8033/ ，按 Ctrl+C 停止。首次设置站长密码或重设密码，请双击 setup-owner.bat，按提示输入两次密码，输入时不显示字符。站长用户名为“淀粉”。仅在自己的电脑运行这些本地开发脚本。

也可在项目目录使用已激活的 Python 虚拟环境手动运行。

~~~sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py setup_owner
python manage.py runserver 127.0.0.1:8033
~~~

## 权限演示

| 身份 | 阅读与搜索 | 写作和管理 |
| --- | --- | --- |
| 访客 | 文章目录、分类、标题搜索，每篇展示前四分之一且最多 40 字 | 跳转登录 |
| 注册读者 | 全文、正文搜索、四个课程板块 | 无写入权限，发布和编辑请求返回 403 |
| 站长 | 读者全部功能 | 发布、编辑全部文章，进入 /admin/ |

1. 访客点击文章标题进入登录页，点击注册即可创建普通读者账号。也可以使用本地演示账号 jimmy 或 lin，密码均为 `Blog-Lab-03!`。seed_demo 保留已有用户和文章，只在文章表为空时导入两篇样文。
2. 登录后打开任意文章，把地址末尾的 / 换成 /edit/。读者会看到权限提示。退出后再打开同一地址，系统要求登录。
3. 站长使用上面设置的密码登录。点击“写文章”发布笔记，打开旧文章也可以编辑。编辑保留原作者和发布时间。网站将 Django 超级用户视为站长，公开注册只能创建普通读者。
4. 在激活的虚拟环境运行 `python manage.py test blogs` 执行 12 项测试。开发环境为 Windows、Python 3.14.5、Django 6.1.4 和 SQLite。

## 文件说明

博客模型、表单、视图和测试位于 blogs/，受登录保护的学习中心位于 blogs/hub/，公开样式与插画位于 blogs/static/。report/ 包含 PDF、LaTeX 源文件和两张运行截图。公开仓库中的示例文章和课程资料供本地演示使用，网站权限只控制通过 Django 的访问。

学习中心来自本人的 StudyHub。报告沿用深圳大学实验报告模板。ChatGPT 辅助代码编写、测试与报告整理，首页插画由 OpenAI 图像工具生成。
