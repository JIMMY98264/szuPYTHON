# Project 2 · 分类器可视化 —— 提交说明

本 README 说明如何复现全部结果、每个文件的作用，以及实验要求中不明确处的处理方式。
项目总览见同目录 `README.md`。

## 1. 环境与运行

```bash
# 在 project2-submission 目录下
python -m pip install -r requirements.txt

# 1) 六个必需输出（--completed 会在仍有 NotImplementedError 时以退出码 1 失败）
python main.py --completed

# 2) Task #4 自选扩展（三张图）
python task4_extension.py

# 3)（可选）重新生成报告里的两张示意图
python tools/make_report_figs.py
```

环境实测：Python 3.13 + numpy 2.5.5 + matplotlib 3.11.2 + scikit-learn 1.9.1。
`main.py` 内部已设置 `matplotlib.use("Agg")`，无显示器环境也能出图。

## 2. 文件说明

| 路径 | 作用 | 是否本人编写 |
| --- | --- | --- |
| `main.py` | 助教提供的数据/模型/出图管线 | 否（未改动） |
| `tasks.py` | 四个必需绘图函数 + `plane_frame` / `draw_frame` 两个可复用件 | **是**（独立实现，逐段中文注释） |
| `task4_extension.py` | Task #4 两个扩展：平面+概率探针、状态重放；复用 `plane_frame` 与 `draw_frame` | **是** |
| `tools/make_report_figs.py` | 生成报告用的管线图与任务对照图 | **是** |
| `outputs/` | 全部输出 PNG | 运行生成 |
| `report/main.tex` | LaTeX 实验报告，5 页（XeLaTeX 编译） | **是** |
| `report/figs/` | 报告用图（由 `outputs/` 复制 + 两张示意图） | 运行生成 |
| `data/` | 助教提供的模型状态与准确率历史 | 否 |

## 3. 输出清单

| 文件 | 对应任务 | 内容 |
| --- | --- | --- |
| `outputs/logistic_regions.png` | #1 | 逻辑回归预测区域 + 观测花 |
| `outputs/logistic_probabilities.png` | #1 | 三个物种的概率图（0–1 共用色阶） |
| `outputs/forest_regions.png` | #1 | 随机森林预测区域 + 观测花 |
| `outputs/forest_probabilities.png` | #1 | 随机森林三个物种概率图 |
| `outputs/boundary_3d.png` | #2 | P(virginica) = 0.5 决策平面 |
| `outputs/probability_3d.png` | #3 | 11×15×11 探针网格上的 q |
| `outputs/extension_joint_3d.png` | #4 | 平面 + 概率探针 + 贴面探针圈注 |
| `outputs/extension_replay.png` | #4 | 6 个 epoch 的决策区域重放 |
| `outputs/extension_accuracy.png` | #4 | 301 个状态的训练/验证准确率 |

## 4. 关键数字（与课件对照）

- 切分：150 朵 → 105 训练 / 45 验证（分层，`random_state=42`），标准化器只在 105 行上 fit。
- 验证准确率：逻辑回归 41/45 = 91.11%，随机森林 43/45 = 95.56%（与课件第 49 页一致）。
- 二分类模型（versicolor/virginica，100 朵，原始厘米）：`coef_ = [-0.6069, 2.7950, 2.4374]`，`intercept_ = -15.9804`；
  代入 (x₂, x₃) = (3.00, 5.00) 得 x₄ = 1.56978 cm，与课件第 52 页一致。
- 重放：epoch 0 / 15 / 300 的验证准确率 26.7% / 68.9% / 91.1%，与课件第 57 页一致。

## 5. 实验要求中不明确处的处理

1. **Task #1 的分界画法**：课件用 `pcolormesh` + `LineCollection`，作业只要求"画出区域与观测花"。改用「逐类布尔场填色 + 两两类别差的零等值线」：色块对齐格点，分界线取两张指示场的中点；这样标签从 0 直接跳到 2 时不会画出两条贴在一起的线。右下角另加一个网格反查的错配数角标（LR 6/150、RF 3/150）。
2. **概率图是否叠加观测点**：未要求。叠加会遮住颜色梯度，故不叠加；观测点统一在 `*_regions.png` 中呈现。
3. **Task #3 是否必须加切片**：原文 "slices *may* accompany"，属可选。只用探针散点即可构成连续色场；切片想表达的信息由扩展 A 的"平面+探针"补足。
4. **`draw_frame(ax, state, grid, shape, X, y)` 的参数语义**：原文只说是 optional hook。本实现约定
   `state = {"weights","biases","epoch","train_acc","val_acc"}`（同时兼容 `(W,b)` 元组），
   `grid = (xx, yy, probes_std)`，`probes_std` 为与 `xx.ravel()` 同序的标准化探针，已在 docstring 写明。
5. **准确率口径**：二维比较用 45 朵留出花；三维二分类模型用全部 100 朵拟合、不留验证集。两种口径在报告中分别标注，未混用。
6. **配色**：作业未指定。统一为 setosa 蓝 `#4C72B0`、versicolor 橙 `#DD8452`、virginica 绿 `#55A868`（区域用同色系浅色），
   概率一律 `RdBu_r` 且锁死 `[0,1]`，保证跨图可比。

## 6. 编译实验报告

`report/main.tex` 共 **5 页**（封面 1 + 正文 3 + 批阅 1），需用 **XeLaTeX** 编译（含中文与 `xeCJK`）：

- Overleaf：新建项目 → 上传 `report/` 整个目录（含 `figs/`）→ 编译器选 XeLaTeX。
- 本地：`xelatex main.tex`（跑两次以定交叉引用）。

封面中的"专业""学号"留空，按需填写。
