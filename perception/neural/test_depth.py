import unittest
import numpy as np
from depth import HERE, features, load_model, resize


class TestDepth(unittest.TestCase):
    def test_scale(self):
        d = np.full((480, 640), 800.)
        self.assertEqual(resize(d).shape, (72, 96))
        self.assertFalse(features(resize(d)).any())

    def test_bad_inputs(self):
        for d in (np.zeros((72, 96)), np.array([[np.nan]]), np.array([[-1]])):
            with self.assertRaises(ValueError):
                features(d)

    def test_example(self):
        d = np.loadtxt(HERE / 'sample.csv', delimiter=',')
        p = load_model()(d)
        self.assertEqual(p.shape, d.shape)
        self.assertTrue(((p >= 0) & (p <= 1)).all())
        self.assertGreater(p.max(), .5)
        self.assertLess(p.min(), .5)
