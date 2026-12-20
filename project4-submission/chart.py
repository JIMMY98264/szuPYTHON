"""Matplotlib score chart (Project 2 visualization module).

Project 2 built the plotting habits used here: keep one fixed axis order,
highlight the answer instead of hiding the rest, label every bar with its
value, and draw on an off-screen ``Figure`` so the server can return the
image without a GUI backend.  The final project reuses that module to draw
one horizontal bar per gallery row and embeds the PNG in the web page.
"""
import base64
import io

from matplotlib.figure import Figure


def score_chart(scores, order):
    """Draw one bar per gallery row and return a base64-encoded PNG.

    Parameters
    ----------
    scores : np.ndarray, shape (N,)
        Cosine similarity for every row, in gallery order.
    order : list[int]
        Row indices sorted from best to worst (``model.rank`` output).
        Only ``order[0]`` is used here: bars stay in gallery-ID order so
        two successive queries can be compared row by row, while the
        current top match is painted in the dark accent colour.
    """
    # Off-screen Figure: no pyplot state, safe inside a FastAPI worker.
    fig = Figure(figsize=(8, max(2.6, len(scores) * .26)),
                 layout="constrained")
    ax = fig.subplots()

    # One bar per row; row IDs are fixed 01..10 labels, not ranks.
    colors = ["#08796e" if i == order[0] else "#aec8cc"
              for i in range(len(scores))]
    bars = ax.barh([f"{i+1:02}" for i in range(len(scores))], scores,
                   color=colors, height=.63)
    ax.invert_yaxis()                      # 01 on top, like the gallery

    # Keep a common 0..~0.85 window so bar lengths mean the same thing
    # across queries; the value label is printed on every bar anyway.
    ax.set_xlim(min(0, float(scores.min()) - .15),
                max(.85, float(scores.max()) + .15))
    ax.bar_label(bars, fmt="%.4f", padding=5, fontsize=9)

    # Light frame: drop the box, ticks and vertical grid only.
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0, labelcolor="#34505a")
    ax.grid(axis="x", alpha=.18)

    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=140)
    return base64.b64encode(buf.getvalue()).decode()
