"""One in-flight inference task; slow tracking never blocks video delivery."""
from concurrent.futures import ThreadPoolExecutor


class LatestInference:
    def __init__(self):
        self.pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix="tracking")
        self.future = None

    def poll(self):
        if self.future is None or not self.future.done():
            return None
        future, self.future = self.future, None
        return future.result()

    def submit(self, function, *args):
        if self.future is not None:
            return False
        self.future = self.pool.submit(function, *args)
        return True

    def close(self):
        self.pool.shutdown(wait=True, cancel_futures=True)