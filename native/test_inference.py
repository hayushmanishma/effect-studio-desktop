import time
import threading
import unittest
from native.inference import LatestInference

class InferenceTests(unittest.TestCase):
    def test_slow_inference_does_not_block_frame_loop_or_queue_stale_frames(self):
        release=threading.Event()
        tracker=LatestInference()
        try:
            started=time.perf_counter()
            self.assertTrue(tracker.submit(lambda: (release.wait(2), 42)[1]))
            for _ in range(30):
                self.assertIsNone(tracker.poll())
                self.assertFalse(tracker.submit(lambda: 99))
            self.assertLess(time.perf_counter()-started,.2)
            release.set()
            tracker.future.result(timeout=1)
            self.assertEqual(tracker.poll(),42)
            self.assertTrue(tracker.submit(lambda: 43))
            tracker.future.result(timeout=1)
            self.assertEqual(tracker.poll(),43)
        finally:
            release.set(); tracker.close()
