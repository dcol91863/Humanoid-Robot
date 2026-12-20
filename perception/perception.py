"""Segment raised objects in a simulated overhead depth camera."""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy import ndimage as ndi
from sklearn.ensemble import RandomForestClassifier

Y, X = np.indices((72, 96))
SENTINEL = 0  # no depth return


def scene(seed, low=False):
    """An approximately orthographic view. Distances are in millimetres."""
    rng = np.random.default_rng(seed)
    table = (rng.uniform(750, 1150) + rng.uniform(-0.65, 0.65) * X
             + rng.uniform(-0.65, 0.65) * Y)
    height = np.zeros_like(table)
    for i in range(rng.integers(2, 6)):
        cx, cy = rng.integers([6, 6], [90, 66])
        w, h = rng.integers(5, 14, size=2)
        u, v = (X - cx) / w, (Y - cy) / h
        inside = (u*u + v*v <= 1 if i % 2 else
                  (abs(u) <= 1) & (abs(v) <= 1))
        z = rng.uniform(5, 17) if low else rng.uniform(25, 140)
        height[inside] = np.maximum(height[inside], z)
    depth = table - height + rng.normal(0, 3, table.shape)
    depth[rng.random(depth.shape) < 0.025] = SENTINEL
    return depth, height > 0


def features(depth):
    """Use only observable depth, never the simulator's true table or labels."""
    if depth.ndim != 2 or not np.isfinite(depth).all() or (depth < 0).any():
        raise ValueError("Expected a finite 2D depth map in mm, zeros for gaps")
    gaps = depth == SENTINEL
    if gaps.all():
        raise ValueError("No valid depth readings")
    nearest = ndi.distance_transform_edt(gaps, return_distances=False,
                                          return_indices=True)
    filled = depth[tuple(nearest)].astype(float)
    smooth = ndi.median_filter(filled, size=3)
    # Positive contrast means closer to the camera than the neighbourhood.
    contrast = [ndi.uniform_filter(smooth, size=k) - filled for k in (5, 17, 41)]
    return np.stack([*contrast, smooth - filled, gaps], axis=-1).reshape(-1, 5)


def train(count=80):
    rng = np.random.default_rng(2026)
    samples, labels = [], []
    for seed in range(count):
        depth, truth = scene(seed)
        idx = rng.choice(depth.size, 600, replace=False)
        samples.append(features(depth)[idx])
        labels.append(truth.ravel()[idx])
    model = RandomForestClassifier(n_estimators=24, max_depth=12,
                                   min_samples_leaf=3, random_state=42)
    return model.fit(np.vstack(samples), np.concatenate(labels))


def predict(model, depth):
    return model.predict(features(depth)).reshape(depth.shape)


def iou(truth, mask):
    union = np.count_nonzero(truth | mask)
    return float(np.count_nonzero(truth & mask) / union) if union else 1.0


def evaluate(model, low):
    scores, baseline = [], []
    for seed in range(1000, 1030):
        depth, truth = scene(seed, low)
        pixels = features(depth)
        scores.append(iou(truth, model.predict(pixels).reshape(depth.shape)))
        baseline.append(iou(truth, (pixels[:, 2] > 12).reshape(depth.shape)))
    return {"forest": round(float(np.mean(scores)), 4),
            "threshold": round(float(np.mean(baseline)), 4)}


def plot(model, destination):
    from matplotlib.figure import Figure
    from matplotlib.colors import ListedColormap
    fig = Figure(figsize=(12, 7.2), facecolor="#0c1929")
    axes = fig.subplots(2, 3)
    fig.subplots_adjust(left=.035, right=.965, top=.81, bottom=.105,
                        wspace=.06, hspace=.28)
    fig.text(.035, .926, "Finding objects above a tabletop", color="white",
             size=23, weight="bold")
    fig.text(.035, .873, "SIMULATED DEPTH    /    HELD-OUT SCENE 1000    /    RANDOM FOREST",
             color="#87c6ef", size=11)
    for row, low in enumerate((False, True)):
        depth, truth = scene(1000, low)
        mask = predict(model, depth)
        error = (truth & mask).astype(int) + 2*(truth & ~mask) + 3*(mask & ~truth)
        axes[row, 0].imshow(np.ma.masked_equal(depth, 0), cmap="viridis_r",
                            interpolation="nearest")
        axes[row, 1].imshow(mask, cmap=ListedColormap(["#182e46", "#49e1ca"]),
                            vmin=0, vmax=1, interpolation="nearest")
        axes[row, 2].imshow(error, vmin=0, vmax=3, interpolation="nearest",
                            cmap=ListedColormap(["#182e46", "#49e1ca", "#ffad59", "#ed71b6"]))
        titles = ["Depth   /   " + ("5–17 mm" if low else "25–140 mm"),
                  "Predicted foreground", f"Errors   /   IoU {iou(truth, mask):.1%}"]
        for ax, title in zip(axes[row], titles):
            ax.set_title(title, loc="left", color="white", size=12, pad=8)
            ax.set_axis_off()
    for x, label, colour in zip([.035, .356, .57, .76],
            ["Depth scaled per frame", "Correct object", "Missed object", "False detection"],
            ["#87c6ef", "#49e1ca", "#ffad59", "#ed71b6"]):
        fig.text(x, .045, label, color=colour, size=12, weight="bold")
    fig.savefig(destination, dpi=120)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("output"))
    parser.add_argument("--depth", type=Path, help="Optional 2D NumPy depth array in mm")
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    forest = train()
    results = {"standard_mean_iou": evaluate(forest, False),
               "low_mean_iou": evaluate(forest, True)}
    print(results)
    (args.out / "metrics.json").write_text(json.dumps(results, indent=2) + "\n")
    plot(forest, args.out / "comparison.png")
    frame = np.load(args.depth, allow_pickle=False) if args.depth else scene(1000)[0]
    np.save(args.out / "mask.npy", predict(forest, frame))
