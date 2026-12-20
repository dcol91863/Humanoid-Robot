# Humanoid Robot

## [Tabletop Depth Lab](perception/neural/README.md)

[Try the interactive demo on Hugging Face](https://huggingface.co/spaces/dcol9186/tabletop-depth-lab) · [Train the neural network and run it on Jetson](perception/neural/README.md)

Change object height and sensor noise, inspect prediction errors or open a recorded depth frame locally in your browser. Includes an optional RealSense capture path and CPU or CUDA inference. Benchmarks use synthetic data.

## [Build a robot perception model](perception/README.md)

Train a small model to find objects above a tabletop using simulated depth images. Compare it with a simple threshold and see why a low object can disappear. Runs on a CPU with Python.

[![Depth images, model predictions and errors for two different object heights](perception/comparison.png)](perception/README.md)

[Follow the tutorial](perception/README.md) · [Read the Python code](perception/perception.py) · [View the results](perception/metrics.json)

---

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

## Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1ZYPO4B1nNyUT5GNGbqdm3EmZFUQBT6mK

### Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
