# 映词 · NumPy 图文检索

深圳大学 Python 程序设计 · Project 4  
项目地址 https://github.com/JIMMY98264/szuPYTHON

输入英文短语查找新闻照片，或者上传图片找回已有图注和标题。模型使用课程提供的 OpenCLIP ViT-B/32 参数，在 CPU 上完成推理。无需在线模型服务。

## 下载

- 实验报告 PDF：[report/main.pdf](./report/main.pdf)
- 报告 LaTeX 源文件：[report/main.tex](./report/main.tex)
- 完整提交包（含 `openclip.npz`、`demo_data/`、`data.csv`，约 594 MB）：[Releases · v1.0](https://github.com/JIMMY98264/szuPYTHON/releases/tag/v1.0)
- 轻量源码：当前仓库，clone 后按“启动前”从课程学生包补齐模型与图库数据。

## 模块来源

- **图像编码器**：复用 Project 1 完成版 `image_encoder.py` 与给定 `helpers.py`（原样复制，未改），提供 512 维图像特征。
- **可视化**：Project 2 的 Matplotlib，`chart.py` 为每行画一条得分条（首位深绿高亮），`evaluate.py` 另画相似度矩阵与短语对照图。
- **Web 端**：Project 3 的图片上传入口，增加文本搜索框、Top-K 切换、分差提示与一键反查（`app.py` + `index.html`）。
- **多模态检索**：Project 4 的 `text_encoder.py`、`clip.py` 与 OpenCLIP 权重，完成文本编码、余弦相似度与排序。

## 启动前

- 完整项目压缩包内已有 openclip.npz、demo_data 和 data.csv。先解压到可写目录，进入有 app.py 的那一层。无需再次解压学生包。
- 若使用 GitHub 轻量源码包，从原始 project4-学生版.zip 内层目录取出 openclip.npz、demo_data/、data.csv，放到 app.py 旁边。不要用原包中的未完成代码覆盖三个已实现的模型文件。
- 建议 Python 3.11 至 3.14，64 位。Windows 本机原工作目录可直接双击 start.cmd，已在项目外侧的 web_lib 安装依赖。换机或单独解压请先执行下面命令。

~~~bash
python -m pip install -r requirements-web.txt
python -B app.py
~~~

看到 Application startup complete 后打开 http://127.0.0.1:8765/ 。首次需加载权重并编码图库，后续会复用本地缓存。按 Ctrl+C 停止。仅在本机使用，保持单进程运行。端口被占用时可用 python -m uvicorn app:app --port 8766。

## 课堂演示

1. 首页自动检索 a panda。08 号熊猫排第一，得分约 0.7133。切到 Top 5，观察全库得分条形图仍保留十条记录。
2. 单击首张图片看原图，点击卡片下方的反查按钮，匹配成都熊猫基地的描述，得分约 0.8119。也可打开“以图搜文”直接上传图片。
3. 尝试 a portrait，比较 01 和 03 的分数。改成 Mary Todd Lincoln，观察 03 上升到第一。a bicycle 用于展示图库无匹配目标时依然存在第一名。
4. “加入图库”会把图片和英文描述保存在 local_gallery/。普通查询不入库。新增后比较结果可能改变。停服后移走该目录即可恢复默认十条，保留移走的文件便于恢复。也可设置 LENS_STORE 指向其他目录。
5. 仅支持 JPG、PNG、WebP，最大 8 MiB、1600 万像素，长宽比不超过 12。单次文字最多 500 字符，实际编码受 77 词元上下文限制。演示库上限 60 条。相似度为余弦值，分差小于 0.02 的提示不代表概率或可靠性保证。

## 复现实验

~~~bash
python -B test.py --check
python -B test.py --text "a panda" --output results
python -B evaluate.py
python -m pip install httpx
python -B test_web.py
~~~

- 课程原始检查只需 requirements.txt 中的 NumPy 和 Pillow。check.txt 为实际日志。测试重新编码十对图文，参考文件只用于比较。
- evaluate.py 对全部十行、十列及十个短查询重新排序，生成 metrics.json 和 report/figs/evaluation.pdf。矩阵按图像行、文本列排列，编号从 01 开始。短查询的目标顺序等于图库顺序。与用户新增图库隔离。
- test_web.py 使用独立临时目录测试两个方向、反查、无效输入、重复入库、持久化和缓存恢复。部分 Starlette 版本会提示 httpx 兼容性警告。
- 本机实测 Python 3.14.5，Web 环境 NumPy 2.5.5、Pillow 13.0.0、FastAPI 0.168.0、Uvicorn 0.56.0、Matplotlib 3.11.2。浮点末位可能随环境变化。
- 课程精选用例 10/10。完整文本和图库照片互检各 10/10。短语 Top-1 为 9/10，Top-3 为 10/10。仅适用于这十对示例。

## 文件与实现

| 文件 | 内容 |
| --- | --- |
| image_encoder.py | 复用 Project 1 完成版：图块、分头、自注意力、残差与图像特征 |
| text_encoder.py | TODO 07 共 4 处，因果注意力、首个 EOT 和投影 |
| clip.py | TODO 08–09 共 7 处，余弦矩阵及双向损失 |
| chart.py | Project 2 可视化模块：Matplotlib 得分条形图（base64 PNG） |
| app.py、index.html | 本地图库、FastAPI 接口、响应式页面、分差提示及一键反查 |
| evaluate.py、test_web.py | 短语对照实验与接口回归测试 |
| report/ | SZU 模板报告：main.pdf、main.tex 与 figs；XeLaTeX 编译 |
| COURSE_README.md | 原始学生包说明，描述的是作业初始状态 |

图像编码器来自 Project 1，文本塔、权重与课程数据来自 Project 4 学生包；得分图由 Project 2 的 Matplotlib 绘制，网页在 Project 3 基础上扩展。图片出处见 demo_data/cases.json。保留的原始清单描述发放时的文件。轻量包排除模型、课程数据、私人图库和含学号的报告。公开分享前请核实课程材料的分发权限。
