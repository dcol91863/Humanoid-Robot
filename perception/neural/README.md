# Tabletop Depth Lab

[Open the interactive Hugging Face Space](https://huggingface.co/spaces/dcol9186/tabletop-depth-lab) · [Original forest experiment](../README.md)

Can a robot see a thin object on a table? Start with the default scene, then lower the objects to 5 mm and increase noise to 6 mm. Watch where the orange misses appear. Lower the score threshold and check the pink false detections. The scene stays fixed so you can compare changes.

## Build the model

From the repository root, use Python 3.12 in a virtual environment.

```bash
cd perception
python -m pip install -r requirements.txt
cd neural
OPENBLAS_NUM_THREADS=1 python train.py
python -m unittest -v
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ locally. Training replaces the exported weights, example and results. To use the included checkpoint, skip training. The browser performs inference locally with [model.js](model.js). Opening a CSV reads it in the page. No camera data goes to a model server.

1. Generate 160 simulated overhead scenes with alternating standard and low objects. Sample 512 pixels per scene for 81,920 labelled examples. The trainer reserves an internal pixel subset for early stopping. Final evaluation uses entirely separate scenes.
2. For each pixel, compute the difference between surrounding mean depth and centre depth in 3, 7, 17, 33 and 49 pixel windows. Ignore missing returns in the means. Divide by 20 mm, clip to ±5 and append a missing-reading indicator.
3. Fit a multilayer perceptron with three ReLU layers of 24, 16 and 8 units and one sigmoid output. It shares a classifier across all pixels. Spatial context comes from those five windows. The model has 713 trainable parameters.
4. Export weights and biases as plain JSON. Check the NumPy predictions against scikit-learn. Threshold at 0.5 and exclude missing returns. An unknown pixel must never be interpreted as clear space.

## What changed?

Mean foreground intersection over union on 30 paired scenes per row (seeds 5000–5029). We mask out missing readings for every model. This differs from the original experiment in both seeds and scoring. The interactive scene has its own geometry and score.

| Object height | Original forest | Matched forest | Neural model |
| --- | ---: | ---: | ---: |
| 25–140 mm | 98.77% | 94.54% | 93.18% |
| 5–17 mm | 48.00% | 72.29% | 73.82% |

The matched forest uses the neural model's features and sampling pool. The original uses the earlier training recipe. Most of the low-object improvement is already present in the matched forest. The neural network gains 1.53 percentage points over that forest on low objects and loses 1.36 on standard ones. These are descriptive results on one simulator, with no evidence of a universal winner.

## Run on a Jetson Orin Nano

Start with Python 3 and NumPy. For the camera example, use a USB RealSense depth camera supporting 640 × 480 Z16 at 30 Hz, mounted overhead. Install [librealsense and its Python wrapper](https://github.com/realsenseai/librealsense/tree/master/wrappers/python) for your JetPack, ARM64 and Python combination. Verify the depth stream in the camera viewer first, then close it. A regular RGB webcam cannot supply this input.

From this directory, run the sample before connecting a camera.

```bash
python3 -c "import numpy as np; np.save('example.npy', np.loadtxt('sample.csv', delimiter=','))"
python3 depth.py --depth example.npy
python3 -c "import pyrealsense2 as rs; print(len(rs.context().devices))"
python3 depth.py --camera --frames 5 --out output/camera
```

The sample should give 848 foreground pixels and 176 unknowns. Camera mode discards 15 warm-up frames, converts native depth units to millimetres, then samples a 96 × 72 grid. Each frame produces a depth CSV, score array and Boolean mask. Choose a new output directory for each session to avoid overwrites. Open a frame CSV in the Space to view the mask. Grey denotes missing data, exported as −1 in the browser. In Python, combine the mask with the depth CSV's validity map (depth > 0) and ignore scores at gaps.

For optional CUDA inference, configure a [CuPy](https://docs.cupy.dev/en/stable/install.html) installation compatible with your Jetson CUDA stack. Check device availability and try the recorded frame first.

```bash
python3 -c "import cupy; print(cupy.cuda.runtime.getDeviceCount())"
python3 depth.py --depth example.npy --gpu --out output/gpu
python3 -c "import numpy as np; np.testing.assert_allclose(np.load('output/scores-0000.npy'),np.load('output/gpu/scores-0000.npy'),atol=1e-4)"
```

Only network inference uses CUDA. Capture and feature extraction run on the CPU. Transfer overhead may outweigh any speedup on this small model. No Jetson latency, CUDA compatibility or real camera accuracy has been measured.

## Validate before using real data

Keep the arm stationary. Record a bare table, then objects of known heights across several distances, surfaces and lighting conditions. Label the actual objects independently. Report valid-pixel IoU, background false positives and missing-return rate by session. Watch for reflective surfaces, tilt, holes and objects smaller than a sampled pixel. The model supplies neither pose nor safe motion commands.
