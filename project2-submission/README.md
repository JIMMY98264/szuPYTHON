# Project 2 · 分类器可视化（Matplotlib）

用 Matplotlib 把 **scikit-learn 已经训练好的 Iris 分类器**画出来，回答三个问题：

1. 模型在二维平面上**在哪里分对、在哪里分错**？
2. 三维空间里，两类之间的**边界长什么样**？
3. 每个位置的**把握有多大**（概率）？

代码只负责「画」，不负责「训练」——数据切分、标准化、拟合全部由 `main.py` 提供。

---

## 一、用的是什么数据

Iris 数据集，150 朵花，3 个物种（各 50 朵）。

- 二维任务只用两列：**花瓣长度 x₃**、**花瓣宽度 x₄**，单位 cm。
- 三维任务额外用上**萼片宽度 x₂**，并且只看 versicolor 与 virginica 两类（100 朵）。
- 切分固定：分层抽样 **105 训练 / 45 验证**；标准化器只在 105 行上 fit，再用于验证集和探针，避免信息泄漏。

## 二、怎么运行

```bash
cd project2-submission
python -m pip install -r requirements.txt

python main.py --completed    # 生成 6 张必需图
python task4_extension.py     # 生成 3 张扩展图
```

`--completed` 会在还有未实现的函数时以退出码 1 结束，等于一个自检开关。
图片统一写到 `outputs/`，不弹窗（脚本内部已设 `Agg` 后端）。

## 三、跑完会看到 9 张图

| 文件 | 讲的事 |
| --- | --- |
| `logistic_regions.png` | 逻辑回归的预测区域 + 真实的花（两种颜色不一致处 = 误判） |
| `forest_regions.png` | 随机森林的同一张图，用于对比边界形状 |
| `logistic_probabilities.png` | 三个物种各一张概率图，色阶都是 0–1 |
| `forest_probabilities.png` | 随机森林的概率图，边缘更"硬"、有台阶 |
| `boundary_3d.png` | 三维里 P(virginica) = 0.5 的那张平面 |
| `probability_3d.png` | 1 815 个探针上的 q = P(virginica) |
| `extension_joint_3d.png` | 平面 + 概率探针，圈出"贴着边界"的探针 |
| `extension_replay.png` | 用保存的权重重放 6 个 epoch，看区域怎么被推着走 |
| `extension_accuracy.png` | 301 个状态的训练 / 验证准确率曲线 |

## 四、代码结构（四个文件）

| 文件 | 作用 |
| --- | --- |
| `main.py` | 助教提供的管线：读数据 → 标准化 → 拟合 → 广播探针 → 出图（未改动） |
| `tasks.py` | **本作业的核心**：四个绘图函数 + 一个重放钩子，逐段中文注释 |
| `task4_extension.py` | 自选扩展：联合三维视图、状态重放、准确率曲线 |
| `tools/make_report_figs.py` | 只用来画报告里的两张示意图，不参与实验分析 |

`tasks.py` 里四个函数都遵循同一个约定：**只接收算好的数组**，所以同一套绘图代码换个模型就能复用——这就是 Task #1 能一句话切换两个分类器的原因。另有两个可复用件：`plane_frame` 把决策面换成"最近点 + 两个正交方向"，二维与三维图共用；`draw_frame` 用保存的权重重画区域。

## 五、三个可以直接写进报告的结论

1. **准确率**：逻辑回归 41/45 = 91.1%，随机森林 43/45 = 95.6%。差距不在 setosa（两者都完美），而在 versicolor 与 virginica 的交界带：线性边界只能画一条直线，树模型用许多小矩形去贴合。
2. **三维平面**：二分类模型 `b = -15.98`、`w = (-0.607, 2.795, 2.437)`；代入 (x₂, x₃) = (3.00, 5.00) 得 x₄ = 1.5698 cm，与课件数值一致——顺带证明这一步没有误用标准化。
3. **重放**：epoch 150 时验证准确率 95.6%，到 300 反而降到 91.1%，而训练集一直 97.1%——后期的训练在拟合交界带上的噪声。

## 六、实验报告

- 源文件：`report/main.tex`，图在 `report/figs/`。
- 编译：**XeLaTeX**（含中文与 `xeCJK`）。Overleaf 上传 `report/` 整个目录、编译器选 XeLaTeX，跑两遍即可。
- 字体：优先 `Noto Serif CJK SC`，本机没有时自动退回 `Microsoft YaHei`。

## 七、依赖

```
numpy >= 1.26    matplotlib >= 3.6    scikit-learn >= 1.3    Pillow >= 10
```

实测环境：Python 3.13 + numpy 2.5.5 + matplotlib 3.11.2 + scikit-learn 1.9.1。

---

> 更细的提交说明（输出清单、要求不明确处的处理、与课件的逐项对照）见 `README_SUBMISSION.md`。
