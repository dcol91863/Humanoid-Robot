"""Train the network, export its parameters and compare held-out masks."""
import json
import sys
import numpy as np
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import RandomForestClassifier
from depth import HERE, features, load_model

sys.path.insert(0, str(HERE.parent))
from perception import scene, iou, train, predict


def fit():
    rng = np.random.default_rng(42)
    xs, ys = [], []
    for seed in range(160):
        d, label = scene(seed, low=bool(seed % 2))
        idx = rng.choice(d.size, 512, replace=False)
        xs.append(features(d)[idx])
        ys.append(label.ravel()[idx])
    net = MLPClassifier(hidden_layer_sizes=(24, 16, 8), random_state=42,
                        batch_size=512, early_stopping=True, max_iter=100)
    net.fit(np.vstack(xs), np.concatenate(ys))
    weights = [[w.tolist(), b.tolist()] for w, b in zip(net.coefs_, net.intercepts_)]
    (HERE / "weights.json").write_text(json.dumps(weights, indent=1) + "\n")
    run = load_model()
    d, _ = scene(3000)
    np.testing.assert_allclose(net.predict_proba(features(d))[:, 1], run(d).ravel(), atol=1e-5)
    matched = RandomForestClassifier(n_estimators=24, max_depth=12, min_samples_leaf=3, random_state=42)
    return run, matched.fit(np.vstack(xs), np.concatenate(ys))


if __name__ == "__main__":
    run, matched = fit()
    forest = train()
    metrics = {}
    for low in (False, True):
        scores = []
        for seed in range(5000, 5030):
            d, label = scene(seed, low)
            valid = d > 0
            masks = (predict(forest, d), matched.predict(features(d)).reshape(d.shape), run(d) >= .5)
            scores.append([iou(label & valid, m & valid) for m in masks])
        metrics["low" if low else "standard"] = dict(zip(
            ("original_forest", "matched_forest", "neural"), np.round(np.mean(scores, axis=0), 5)))
    print(metrics)
    (HERE / "results.json").write_text(json.dumps(metrics, indent=2) + "\n")
    np.savetxt(HERE / "sample.csv", scene(6000, True)[0], fmt="%.6f", delimiter=",")
