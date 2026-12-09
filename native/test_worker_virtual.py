"""Test the actual virtual-output methods without a webcam or native DLLs."""
import ast
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import Mock


def load_function(filename, name, namespace, class_name=None):
    tree = ast.parse((Path(__file__).parent / filename).read_text())
    nodes = tree.body
    if class_name:
        nodes = next(node for node in nodes if isinstance(node, ast.ClassDef) and node.name == class_name).body
    function = next(node for node in nodes if isinstance(node, ast.FunctionDef) and node.name == name)
    # Postponed annotation evaluation matches the source module.
    module = ast.Module(body=[ast.ImportFrom(module='__future__', names=[ast.alias(name='annotations')], level=0), function], type_ignores=[])
    exec(compile(ast.fix_missing_locations(module), filename, 'exec'), namespace)
    return namespace[name]


class VirtualOutputTests(unittest.TestCase):
    def setUp(self):
        self.camera = SimpleNamespace(close=Mock())
        self.core = SimpleNamespace(open_virtual_camera=Mock(return_value=self.camera))
        self.command = load_function('worker.py', 'command', {'core': self.core, 'SimpleNamespace': SimpleNamespace}, 'Engine')
        self.engine = SimpleNamespace(virtual=None, frame=SimpleNamespace(shape=(540, 960, 3)), settings={'virtualBackend': 'obs', 'fps': 30})

    def test_obs_output_uses_processed_frame_size_and_bgr_core(self):
        self.command(self.engine, {'action': 'virtual', 'enabled': True}, 0)
        args, width, height = self.core.open_virtual_camera.call_args.args
        self.assertEqual((args.virtual_backend, width, height, args.fps), ('obs', 960, 540, 30))
        self.assertIs(self.engine.virtual, self.camera)

    def test_unity_capture_is_supported(self):
        self.engine.settings['virtualBackend'] = 'unitycapture'
        self.command(self.engine, {'action': 'virtual', 'enabled': True}, 0)
        self.assertEqual(self.core.open_virtual_camera.call_args.args[0].virtual_backend, 'unitycapture')

    def test_disconnect_releases_driver(self):
        self.engine.virtual = self.camera
        self.command(self.engine, {'action': 'virtual', 'enabled': False}, 0)
        self.camera.close.assert_called_once()
        self.assertIsNone(self.engine.virtual)

    def test_missing_driver_reports_recovery_action(self):
        self.core.open_virtual_camera.side_effect = RuntimeError('No driver')
        with self.assertRaisesRegex(ValueError, 'Install OBS Studio or Unity Capture'):
            self.command(self.engine, {'action': 'virtual', 'enabled': True}, 0)

    def test_output_can_only_start_after_camera_frame(self):
        self.engine.frame = None
        with self.assertRaisesRegex(ValueError, 'Wait for the camera'):
            self.command(self.engine, {'action': 'virtual', 'enabled': True}, 0)
        self.core.open_virtual_camera.assert_not_called()

    def test_processed_frame_is_sent_contiguously_and_resized_when_needed(self):
        processed = SimpleNamespace(shape=(360, 640, 3))
        resized = object()
        contiguous = object()
        cv2 = SimpleNamespace(INTER_LINEAR=1, resize=Mock(return_value=resized))
        np = SimpleNamespace(ascontiguousarray=Mock(return_value=contiguous))
        send = load_function('vanish_cam.py', 'send_virtual_frame', {'cv2': cv2, 'np': np})
        camera = SimpleNamespace(width=960, height=540, send=Mock())
        send(camera, processed)
        cv2.resize.assert_called_once_with(processed, (960, 540), interpolation=1)
        np.ascontiguousarray.assert_called_once_with(resized)
        camera.send.assert_called_once_with(contiguous)


if __name__ == '__main__':
    unittest.main()