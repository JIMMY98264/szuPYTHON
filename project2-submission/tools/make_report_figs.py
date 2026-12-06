"""生成报告用的两张"示意图"：figure/axes/artist 管线图，以及任务-函数-输出对照图。

只做排版用的矢量示意图，不参与实验数据分析，因此单独放在 tools/ 下。
输出到 report/figs/。
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
# 示意图里有中文标注，指定系统里的中文字体，避免出现方框（tofu）
matplotlib.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei",
                                          "Noto Sans CJK SC", "DejaVu Sans"]
matplotlib.rcParams["axes.unicode_minus"] = False
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

PROJ = Path(__file__).resolve().parents[1]
FIGS = PROJ / "report" / "figs"
FIGS.mkdir(parents=True, exist_ok=True)

INK = "#23272E"
MUTED = "#5B6472"
BLUE = "#4C72B0"
BLUE_L = "#E8EEF7"
ORANGE = "#DD8452"
ORANGE_L = "#FBEEE4"
GREEN = "#55A868"
GREEN_L = "#E7F2EA"
GREY_L = "#F1F3F6"


def box(ax, xy, w, h, title, body, fc, ec, tsize=11, bsize=8.6):
    x, y = xy
    ax.add_patch(FancyBboxPatch((x, y), w, h,
                                boxstyle="round,pad=0.012,rounding_size=0.02",
                                facecolor=fc, edgecolor=ec, linewidth=1.3))
    ax.text(x + w / 2, y + h - 0.052, title, ha="center", va="top",
            fontsize=tsize, fontweight="bold", color=INK)
    ax.text(x + w / 2, y + h - 0.108, body, ha="center", va="top",
            fontsize=bsize, color=MUTED, linespacing=1.55)


def arrow(ax, p0, p1, color=MUTED):
    ax.add_patch(FancyArrowPatch(p0, p1, arrowstyle="-|>", mutation_scale=13,
                                 linewidth=1.2, color=color,
                                 shrinkA=2, shrinkB=2))


# ---------------------------------------------------------------- 图 1 管线
fig, ax = plt.subplots(figsize=(9.2, 3.5))
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.axis("off")

W, H, Y = 0.163, 0.42, 0.40
xs = [0.022, 0.213, 0.404, 0.595, 0.786]
box(ax, (xs[0], Y), W, H, "1 · data",
    "Iris 150×4\n$x_3,x_4$ → (150,2)\nstratified 105 / 45",
    GREY_L, "#C9CFD8")
box(ax, (xs[1], Y), W, H, "2 · pipeline",
    "StandardScaler\n(fit on 105)\n$z=(x-\\mu)/\\sigma$",
    GREY_L, "#C9CFD8")
box(ax, (xs[2], Y), W, H, "3 · fit",
    "LogReg / RF\n.fit(z_train)\nvalidation score",
    BLUE_L, BLUE)
box(ax, (xs[3], Y), W, H, "4 · probes",
    "meshgrid 160×120\n=19 200 rows\n.predict_proba",
    ORANGE_L, ORANGE)
box(ax, (xs[4], Y), W, H, "5 · figure",
    "Figure→Axes\n→Artist\nsavefig 160 dpi",
    GREEN_L, GREEN)

for i in range(4):
    arrow(ax, (xs[i] + W + 0.004, Y + H / 2), (xs[i + 1] - 0.004, Y + H / 2))

ax.text(0.5, 0.95, "main.py：从测量值到 PNG 的固定管线（tasks.py 只负责第 5 步）",
        ha="center", va="center", fontsize=12, color=INK, fontweight="bold")

# 底部：对象层级
ax.text(0.5, 0.26, "Figure（整张画布） → Axes（一个坐标系） → Artist（线 / 点 / 面 / 色条）",
        ha="center", va="center", fontsize=10.5, color=MUTED)
ax.plot([0.06, 0.94], [0.165, 0.165], color="#D6DAE1", lw=1.0, ls=(0, (4, 3)))
ax.text(0.5, 0.085,
        "本实验四个 TODO：plot_regions / plot_probabilities / plot_boundary_3d / plot_probability_3d\n"
        "都只接收“已算好的数组”，因此同一套绘图代码可以换模型复用",
        ha="center", va="center", fontsize=8.8, color=MUTED, linespacing=1.6)

fig.savefig(FIGS / "fig_pipeline.png", dpi=220, bbox_inches="tight",
            facecolor="white")
plt.close(fig)

# ------------------------------------------------- 图 2 任务-函数-输出对照
fig, ax = plt.subplots(figsize=(9.2, 3.1))
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.axis("off")
ax.text(0.5, 0.955, "四个任务、六个必需输出与一个自选扩展",
        ha="center", va="center", fontsize=12.5, fontweight="bold", color=INK)

cols = [
    ("Task #1 · 二维", "plot_regions\nplot_probabilities",
     "logistic_regions\nlogistic_probabilities\nforest_regions\nforest_probabilities", BLUE, BLUE_L),
    ("Task #2 · 三维面", "plot_boundary_3d",
     "boundary_3d", ORANGE, ORANGE_L),
    ("Task #3 · 三维场", "plot_probability_3d",
     "probability_3d", GREEN, GREEN_L),
    ("Task #4 · 自选", "draw_frame\n+ 扩展脚本",
     "extension_joint_3d\nextension_replay\nextension_accuracy", "#7A6FB0", "#EEEBF7"),
]
w, gap, x0 = 0.215, 0.032, 0.012
for i, (head, funcs, outs, ec, fc) in enumerate(cols):
    x = x0 + i * (w + gap)
    ax.add_patch(FancyBboxPatch((x, 0.08), w, 0.78,
                                boxstyle="round,pad=0.010,rounding_size=0.02",
                                facecolor=fc, edgecolor=ec, linewidth=1.2))
    ax.text(x + w / 2, 0.795, head, ha="center", va="center",
            fontsize=10.2, fontweight="bold", color=INK)
    ax.text(x + w / 2, 0.665, funcs, ha="center", va="center",
            fontsize=8.2, color=MUTED, linespacing=1.75)
    # 分隔线 + 小箭头，表示"这些函数写出这些文件"
    ax.plot([x + 0.030, x + w - 0.030], [0.545, 0.545],
            color=ec, lw=0.9, ls=(0, (3, 3)), alpha=0.65)
    ax.annotate("", xy=(x + w / 2, 0.500), xytext=(x + w / 2, 0.530),
                arrowprops=dict(arrowstyle="-|>", color=ec, lw=1.0,
                                shrinkA=0, shrinkB=0))
    ax.text(x + w / 2, 0.455, outs, ha="center", va="top",
            fontsize=7.8, color=ec, linespacing=1.85, style="italic")

fig.savefig(FIGS / "fig_taskmap.png", dpi=220, bbox_inches="tight",
            facecolor="white")
plt.close(fig)
print("figs ->", FIGS)
