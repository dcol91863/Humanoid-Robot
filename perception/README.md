# Teach a robot to see objects on a table

An overhead depth camera sees two objects. Lower both objects towards the table and one nearly disappears from the prediction. Why?

![Two held-out depth maps, predicted masks and error maps. The lower rectangular object is mostly missed.](comparison.png)

Each row uses the same simulated scene and noise pattern. Only object height changes. The left panels scale colour independently, with closer surfaces in yellow. In the right panels, orange marks missed pixels and pink marks false detections. The scores in the figure describe this one scene.

## Run the experiment

Use Python 3.12 and a CPU. No GPU, account, API key, robot or dataset download is needed. From the repository root on macOS or Linux, run

```bash
cd perception
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python perception.py
python -m unittest -v
```

Open `output/comparison.png`. The run also writes `output/metrics.json` and a 72 × 96 Boolean foreground mask in `output/mask.npy`. Every run trains from scratch. The [source](perception.py) includes all data generation, training and inference code.

## 1. Generate examples with known answers

In `scene()`, each pixel records a distance in millimetres. A rectangle 60 mm tall on a table 900 mm away gives a reading near 840 mm. The simulator varies camera distance, table tilt, object layout and height, adds noise with a 3 mm standard deviation and removes about 2.5% of readings. The label is true wherever an object rises above the table, even if the sensor missed that pixel.

We split by **scene** before sampling pixels. Neighbouring pixels are similar, so randomly splitting a single frame could make testing misleadingly easy. Training uses 600 pixels from each of 80 scenes (seeds 0–79). Evaluation uses every pixel in 30 new scenes (1000–1029), each rendered at two height ranges.

## 2. Turn depth into five clues

Raw distance can mislead. A table in one scene can be closer than an object in another. In `features()`, replace missing readings with their nearest valid neighbour and median-filter the result. Subtract the filled pixel depth from the local mean at three window sizes (5, 17 and 41 pixels). A positive difference suggests a raised surface. A wider window can see beyond the middle of a large object.

The last two clues are the median-filter residual and a missing-reading flag. The model never receives the true table depth, height or mask as input.

## 3. Fit a classifier and rebuild the image

Each of 24 decision trees learns splits on those clues from labelled examples. The forest averages their class probabilities. Reshape the predicted labels to put each decision back in the image. Try this in Python from this directory.

```python
from perception import train, scene, predict, iou

model = train()
depth, truth = scene(2000)
mask = predict(model, depth)
print(mask.shape, mask.sum(), iou(truth, mask))
```

## 4. Check whether learning helps

The baseline calls a pixel foreground if its 41-pixel neighbourhood is more than 12 mm farther away. Intersection over union (IoU) divides correctly detected object pixels by all pixels marked as objects by either the prediction or the label. Correct background pixels cannot inflate the score.

| Simulated object height | Fixed threshold | Random forest |
| --- | ---: | ---: |
| 25–140 mm, training range | 96.34% | **98.09%** |
| 5–17 mm, outside training range | 14.55% | **38.55%** |

These are mean per-scene IoUs from the [recorded run](metrics.json). The simple rule already works well on tall objects. At low heights the forest gains 24 percentage points over the rule, yet still misses much of the foreground. The depth differences approach the noise scale and fall outside the examples used for training.

**Try improving it.** Change the training call inside the loop to `scene(seed, low=(seed % 4 == 0))`. Keep the baseline and feature windows fixed. Compare both rows and check whether recovering low objects introduces more false detections. Use fresh scene seeds for a final assessment after tuning.

## 5. Try a recorded depth frame

Save a two-dimensional numeric array in millimetres, using zero for missing returns. Use an overhead view and roughly the same pixel scale. Run

```bash
python perception.py --depth frame.npy --out output/recorded
```

Only `output/recorded/mask.npy` describes your input. The chart and scores still use simulated scenes. The windows have fixed pixel sizes, so changing resolution changes the effective object scale.

This is a segmentation exercise. It provides no object identity, grasp pose, free-space guarantee or motor commands. Real cameras introduce perspective, reflections, occlusion and correlated gaps. Collect manually labelled frames from different recording sessions and test on held-out sessions before drawing conclusions about hardware performance.
