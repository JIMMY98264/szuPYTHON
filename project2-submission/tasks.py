"""Project 2 · 分类器可视化（独立实现）

分工：main.py 负责"算"（切分、标准化、拟合、造探针、存图），本文件只负责"画"。
四个公开函数对应四个任务，另有两个可复用件：
    plane_frame   由线性模型的 (w, b) 直接给出平面的参数化基，2D 图与 Task 4 共用
    draw_frame    用一组已保存的 (W, b) 重画区域，不触发任何 fit

配色约定（全篇统一，跨图可对照）：
    setosa 蓝 / versicolor 橙 / virginica 绿；概率用 RdBu_r，0 蓝、0.5 近白、1 红。
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from matplotlib.colors import Normalize

# ---------------------------------------------------------------- 固定参数区
SPECIES: tuple[str, ...] = ("setosa", "versicolor", "virginica")

# 观测点用饱和色，领地填充用同色系浅色；两层叠起来不会互相吃掉
DOT_RGB: tuple[str, ...] = ("#3F6FB5", "#D9773F", "#3E8E5A")
LAND_RGB: tuple[str, ...] = ("#BCD0EA", "#F5D3BC", "#BFDCC8")

INK = "#2A2E35"                               # 边界线与角标文字，比纯黑柔和
PROB_CMAP = "RdBu_r"
PROB_STEPS = 11                               # 10 个色带，0–1 每 0.1 一档
PROB_NORM = Normalize(vmin=0.0, vmax=1.0)     # 概率图的唯一标尺，禁止自适应

# 与 main.py 造网格时的范围一致；两处只留一个出处
PETAL_L = (0.6, 7.3)
PETAL_W = (-0.1, 2.8)


@dataclass(frozen=True)
class Plane:
    """线性二分类器分界面 w·x + b = 0 的参数化结果。

    origin   平面上离原点最近的点
    u/v_axis 平面内的两个正交方向
    平面上的任意点都可写成 origin + s·u_axis + t·v_axis。
    相比"解出 x4"，这种写法在 w4 很小时也不会除零。
    """

    normal: np.ndarray
    origin: np.ndarray
    u_axis: np.ndarray
    v_axis: np.ndarray


# ------------------------------------------------------------------ 内部工具
def _decorate_2d(ax, title: str) -> None:
    """二维图统一外观：范围、轴名、标题；长度单位一律 cm。"""
    ax.set_xlim(*PETAL_L)
    ax.set_ylim(*PETAL_W)
    ax.set_xlabel("Petal length $x_3$ (cm)")
    ax.set_ylabel("Petal width $x_4$ (cm)")
    if title:
        ax.set_title(title, fontsize=11)


def _grid_lookup(region, xx, yy, X):
    """把每朵花落到最近的探针格上，取该格的预测标签。

    绘图函数拿不到 model，只能从算好的 region 反查；160×120 的网格足够细，
    最近格标签与模型真实预测的差异可忽略（用于图上的错配计数）。
    """
    cols = np.clip(np.searchsorted(xx[0], X[:, 0]) - 1, 0, region.shape[1] - 1)
    rows = np.clip(np.searchsorted(yy[:, 0], X[:, 1]) - 1, 0, region.shape[0] - 1)
    return region[rows, cols]


def _dots_2d(ax, X, y, size=26.0, zorder=3, label=True):
    """二维观测点：按真实标签上色，白色描边保证叠在色块上仍清晰。"""
    for k in range(len(SPECIES)):
        sel = y == k
        if not np.any(sel):
            continue
        ax.scatter(X[sel, 0], X[sel, 1], s=size, color=DOT_RGB[k],
                   edgecolor="white", linewidth=0.7, zorder=zorder,
                   label=SPECIES[k] if label else None)


def _rings_3d(ax, X, y, classes=(1, 2), size=60.0, width=1.2):
    """三维观测点：空心圈，避免与实心的探针混淆。"""
    for k in classes:
        sel = y == k
        ax.scatter(X[sel, 0], X[sel, 1], X[sel, 2], s=size, facecolors="none",
                   edgecolors=DOT_RGB[k], linewidths=width,
                   depthshade=False, label=SPECIES[k])


def _label_3d(ax, lo, hi, view, title):
    """三维图统一外观：三轴名称、范围、视角、标题。"""
    ax.set_xlabel("$x_2$ sepal width (cm)")
    ax.set_ylabel("$x_3$ petal length (cm)")
    ax.set_zlabel("$x_4$ petal width (cm)")
    ax.set_xlim(lo[0], hi[0])
    ax.set_ylim(lo[1], hi[1])
    ax.set_zlim(lo[2], hi[2])
    ax.view_init(*view)
    ax.set_title(title, fontsize=11)


# ================================================================ Task #1 (A)
def plot_regions(ax, xx, yy, region, X, y):
    """把模型给每个探针的答案画成"三块领地"，再盖上真实测量的花。

    矩阵 xx/yy 给出 (120,160) 个探针坐标；region 是每个探针的预测标签。
    写法：对每个类别单独取布尔场 (region == k)，各填一层色。
    这相当于三次独立的"这里算不算我"，领地交界由各层等值线自然给出，
    不需要给整张标签图套分级色阶（BoundaryNorm）。

    返回：无，图形写入 ax。
    """
    # 1) 三块领地：每类一张 0/1 场，分别填色
    for k in range(len(SPECIES)):
        territory = (region == k).astype(float)
        ax.contourf(xx, yy, territory, levels=[0.5, 1.5],
                    colors=[LAND_RGB[k]], alpha=1.0,
                    antialiased=True, zorder=1)

    # 2) 两两之间的分界：取"我是 i"与"我是 j"两张指示场之差，
    #    差值在 +1 与 -1 之间线性过渡，过零点就是两块领地的中点。
    #    直接对标签场取 0.5/1.5 等值线在 0↔2 相接处会画出两条贴近的线
    #    （数值从 0 直接跳到 2，两个等级都被穿过），这里按类别对处理更干净。
    for i in range(len(SPECIES)):
        for j in range(i + 1, len(SPECIES)):
            both = (region == i) | (region == j)
            if both.sum() == 0:
                continue
            # 只在这一对类别出现的地方保留差值，其余置 NaN，
            # 等值线便不会沿着"第三方领地"的边缘乱画。
            gap = np.where(both,
                           (region == i).astype(float)
                           - (region == j).astype(float), np.nan)
            ax.contour(xx, yy, gap, levels=[0.0], colors=INK,
                       linewidths=1.0, linestyles="dashed", zorder=2)

    # 3) 真实的花
    _dots_2d(ax, X, y, size=26, zorder=3)

    # 4) 角标：落在异色领地里的花有几朵
    guess = _grid_lookup(region, xx, yy, X)
    miss = int(np.count_nonzero(guess != y))
    ax.text(0.985, 0.025, f"mismatch {miss}/{len(y)}",
            transform=ax.transAxes, ha="right", va="bottom",
            fontsize=8.5, color=INK,
            bbox=dict(boxstyle="round,pad=0.28", facecolor="white",
                      edgecolor=INK, linewidth=0.5, alpha=0.85))

    _decorate_2d(ax, "predicted territory + measured flowers")
    ax.legend(loc="upper left", fontsize=9, framealpha=0.92)


# ================================================================ Task #1 (B)
def _probability_panel(ax, xx, yy, field, name):
    """一个物种的概率面：固定 0–1 色阶 + 0.5 白线 + 独立色条。"""
    levels = np.linspace(0.0, 1.0, PROB_STEPS)
    filled = ax.contourf(xx, yy, field, levels=levels,
                         cmap=PROB_CMAP, norm=PROB_NORM)
    ax.contour(xx, yy, field, levels=[0.5], colors="white", linewidths=0.9)
    # 色条横放在坐标轴下方：竖排在右侧时，第三个面板的标签容易顶出画布边缘
    bar = ax.figure.colorbar(filled, ax=ax, orientation="horizontal",
                             ticks=[0.0, 0.5, 1.0], fraction=0.055,
                             pad=0.09, aspect=30)
    bar.set_label(f"P({name})", fontsize=8.5, labelpad=2)
    bar.ax.tick_params(labelsize=8)
    _decorate_2d(ax, f"P({name})")


def plot_probabilities(axes, xx, yy, probabilities, class_names):
    """把 (120,160,3) 的概率立方体拆成三张图，一图一物种。

    probabilities[..., k] 是第 k 类的概率；列序与 model.classes_ 一致
    （三分类时 classes_=[0,1,2]，所以第 k 层就是 class_names[k]）。
    三张图共用 PROB_NORM，"更红"才能解释成"概率更高"。
    """
    for k, ax in enumerate(axes):
        _probability_panel(ax, xx, yy, probabilities[..., k], class_names[k])


# ================================================================= Task #2
def plane_frame(model, X):
    """由 (w, b) 求出分界面的参数化基。

    1) 最近点 origin = -b·w/|w|²：把 w 方向的分量扣掉，剩下必在平面上；
    2) 对 w 做 SVD，后两个右奇异向量与 w 正交，正是平面内的两个方向。
    这样二维图（Task #4）和三维图共用同一份几何，不必各写一套。
    """
    w = np.asarray(model.coef_[0], dtype=float)
    b = float(model.intercept_[0])
    origin = -b * w / float(w @ w)
    _, _, vt = np.linalg.svd(w.reshape(1, -1))
    return Plane(w, origin, vt[1], vt[2])


def plot_boundary_3d(ax, model, X, y):
    """画二分类器的 P(virginica)=0.5 平面，与 100 朵观测花同框。

    参数：model 在原始厘米上拟合（未标准化）；X 列序 [x2, x3, x4]。
    """
    pl = plane_frame(model, X)
    lo, hi = X.min(0) - 0.1, X.max(0) + 0.1

    # 1) 数据在平面内两个方向上的投影范围，决定平面画多大（外扩 12%）
    rel = X - pl.origin
    s, t = rel @ pl.u_axis, rel @ pl.v_axis
    su, sv = np.ptp(s), np.ptp(t)
    uu = np.linspace(s.min() - 0.12 * su, s.max() + 0.12 * su, 36)
    vv = np.linspace(t.min() - 0.12 * sv, t.max() + 0.12 * sv, 36)
    U, V = np.meshgrid(uu, vv)
    surf = (pl.origin
            + U[..., None] * pl.u_axis
            + V[..., None] * pl.v_axis)          # (36, 36, 3)

    # 2) 伸到数据立方体外的顶点置 NaN，让 matplotlib 自己剪掉
    outside = ((surf < lo) | (surf > hi)).any(axis=-1)
    z_keep = np.where(outside, np.nan, surf[..., 2])

    # 3) 半透明平面 + 空心观测点
    ax.plot_surface(surf[..., 0], surf[..., 1], z_keep, color="#8C97A8",
                    alpha=0.30, linewidth=0, antialiased=False, shade=False)
    _rings_3d(ax, X, y, classes=(1, 2), size=16, width=0.5)

    _label_3d(ax, lo, hi, (22, -52), "$P$(virginica)$=0.5$ plane")
    ax.legend(loc="upper left", fontsize=8)


# ================================================================= Task #3
def plot_probability_3d(ax, model, X, y):
    """三维空间里铺探针网格，用颜色表示 q = P(virginica | x2,x3,x4)。

    探针是"我们自己挑的模型输入"，不是样本：11×15×11 = 1815 个格子
    覆盖数据的三维包围盒，每格问一次模型。
    """
    n = (11, 15, 11)
    lo, hi = X.min(0), X.max(0)
    axes_values = [np.linspace(lo[i], hi[i], n[i]) for i in range(3)]

    # 索引网格：idx 形状 (3,11,15,11)，逐层取坐标再展平成 (1815,3)
    idx = np.indices(n)
    probes = np.stack([axes_values[d][idx[d]] for d in range(3)],
                      axis=-1).reshape(-1, 3)

    q = model.predict_proba(probes)[:, 1]     # classes_=[1,2] → 第 2 列是 virginica

    # 1) 全部探针：小点半透明，密起来成为一片概率云
    cloud = ax.scatter(probes[:, 0], probes[:, 1], probes[:, 2], c=q,
                       cmap=PROB_CMAP, norm=PROB_NORM, s=10, alpha=0.55,
                       linewidths=0, depthshade=False)

    # 2) 观测到的花：空心圈，与探针的记号完全分开
    _rings_3d(ax, X, y, classes=(1, 2), size=60, width=1.2)

    bar = ax.figure.colorbar(cloud, ax=ax, shrink=0.62, pad=0.10)
    bar.set_label("$q=P$(virginica)", fontsize=9)

    _label_3d(ax, lo, hi, (20, -64),
              f"$q=P$(virginica) · {n[0]}×{n[1]}×{n[2]} probes")
    ax.legend(loc="upper left", fontsize=8)


# ================================================================= Task #4
def draw_frame(ax, state, grid, shape, X, y):
    """用一组保存好的 (W, b) 重画二维区域，全程不训练。

    参数
        state : dict(weights, biases, epoch, train_acc, val_acc)，或 (W, b) 元组
        grid  : (xx, yy, probes_std)，probes_std 与 xx.ravel() 同序且已标准化
        shape : 还原二维时的形状（xx.shape）
    返回
        labels : (H, W) 的预测类别

    保存的权重标定在"标准化后的花瓣长度/宽度"上，探针必须先过同一个
    scaler；直接把原始厘米喂进去，区域会整体错位。
    """
    xx, yy, probes_std = grid
    if isinstance(state, dict):
        W, b = state["weights"], state["biases"]
        epoch = state.get("epoch")
        tr, va = state.get("train_acc"), state.get("val_acc")
    else:
        W, b = state
        epoch = tr = va = None

    # 每类一行分数，取最高者；W 为 (2,3)，即"2 个特征投 3 票"
    labels = (probes_std @ W + b).argmax(axis=1).reshape(shape)

    for k in range(len(SPECIES)):
        ax.contourf(xx, yy, (labels == k).astype(float),
                    levels=[0.5, 1.5], colors=[LAND_RGB[k]],
                    alpha=1.0, antialiased=True)
    _dots_2d(ax, X, y, size=11, zorder=3, label=False)
    title = "" if epoch is None else \
        f"epoch {int(epoch)} · train {tr:.1%} / val {va:.1%}"
    _decorate_2d(ax, title)
    return labels
