"""Portable inference. Needs only NumPy, plus optional camera or CUDA bindings."""
import argparse
import json
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
RADII = (1, 3, 8, 16, 24)


def features(d):
    """Compute masked window means with two summed-area tables."""
    d = np.asarray(d, dtype=float)
    if d.ndim != 2 or not np.isfinite(d).all() or (d < 0).any() or not d.any():
        raise ValueError("Expected 2D nonnegative depth in mm with valid returns")
    valid = d > 0
    h, w = d.shape
    y, x = np.ogrid[:h, :w]
    tables = [np.pad(a.cumsum(0).cumsum(1), ((1, 0), (1, 0))) for a in (d, valid)]
    means = []
    for r in RADII:
        top, left = np.maximum(y-r, 0), np.maximum(x-r, 0)
        bottom, right = np.minimum(y+r+1, h), np.minimum(x+r+1, w)
        total, count = [t[bottom, right] - t[top, right] - t[bottom, left]
                        + t[top, left] for t in tables]
        means.append(total / np.maximum(count, 1))
    center = np.where(valid, d, means[0])
    return np.stack([np.clip((m-center)/20, -5, 5) for m in means] +
                    [(~valid).astype(float)], axis=-1).reshape(-1, 6)


def load_model(gpu=False):
    xp = np
    if gpu:
        import cupy as xp
    layers = json.loads((HERE / "weights.json").read_text())
    params = [(xp.asarray(w, dtype=xp.float32), xp.asarray(b, dtype=xp.float32))
              for w, b in layers]

    def predict(d):
        z = xp.asarray(features(d), dtype=xp.float32)
        for w, b in params[:-1]:
            z = xp.maximum(0, z @ w + b)
        w, b = params[-1]
        prob = 1 / (1 + xp.exp(-xp.clip(z @ w + b, -60, 60)))
        return (xp.asnumpy(prob) if gpu else prob).reshape(d.shape)
    return predict


def resize(d):
    if d.ndim != 2 or not d.size:
        raise ValueError("Expected a single depth plane")
    h, w = d.shape
    return d[np.ix_(((np.arange(72)+.5)*h/72).astype(int),
                    ((np.arange(96)+.5)*w/96).astype(int))]


def camera_frames(count):
    import pyrealsense2 as rs
    pipe = rs.pipeline()
    cfg = rs.config()
    cfg.enable_stream(rs.stream.depth, 640, 480, rs.format.z16, 30)
    profile = pipe.start(cfg)
    try:
        scale = 1000 * profile.get_device().first_depth_sensor().get_depth_scale()
        for i in range(count + 15):
            frame = pipe.wait_for_frames(5000).get_depth_frame()
            if not frame:
                raise RuntimeError("Missing depth frame")
            if i >= 15:
                yield np.asanyarray(frame.get_data()).astype(float) * scale
    finally:
        pipe.stop()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--camera", action="store_true")
    src.add_argument("--depth", type=Path)
    parser.add_argument("--frames", type=int, default=1)
    parser.add_argument("--gpu", action="store_true")
    parser.add_argument("--out", type=Path, default=Path("output"))
    args = parser.parse_args()
    if args.frames < 1:
        parser.error("frames must be positive")
    run = load_model(args.gpu)
    args.out.mkdir(exist_ok=True, parents=True)
    frames = camera_frames(args.frames) if args.camera else [np.load(args.depth, allow_pickle=False)]
    for i, raw in enumerate(frames):
        d = resize(raw)
        p = run(d)
        mask = (p >= .5) & (d > 0)
        np.savetxt(args.out / f"frame-{i:04}.csv", d, delimiter=",", fmt="%.6f")
        np.save(args.out / f"scores-{i:04}.npy", p)
        np.save(args.out / f"mask-{i:04}.npy", mask)
        print(f"Frame {i}: {mask.sum()} foreground pixels, {(d == 0).sum()} unknown")


if __name__ == "__main__":
    main()
