import unittest

import numpy as np

from perception import features, iou, predict, scene, train


class PerceptionTests(unittest.TestCase):
    def test_gaps(self):
        frame = np.full((10, 10), 900.0)
        frame[2, 2] = 0
        x = features(frame)
        np.testing.assert_allclose(x[:, :4], 0)
        self.assertEqual(x[:, -1].sum(), 1)

    def test_invalid_frames(self):
        for frame in (np.zeros((8, 8)), np.ones(3), np.array([[np.nan]]),
                      np.array([[-1]])):
            with self.assertRaises(ValueError):
                features(frame)

    def test_overlap(self):
        a = np.array([True, True, False])
        self.assertAlmostEqual(iou(a, a[::-1]), 1/3)
        self.assertEqual(iou(a & False, a & False), 1)

    def test_unseen_frame(self):
        model = train(12)
        frame, truth = scene(4000)
        mask = predict(model, frame)
        self.assertEqual(mask.shape, truth.shape)
        self.assertGreater(iou(truth, mask), 0.8)
