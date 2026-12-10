"""Thread-safe structured logger for automation runs."""

from __future__ import annotations

import logging
import threading
from pathlib import Path

_LOCK = threading.Lock()
_INITIALIZED = False


def get_logger(name: str = "phase7_automation", log_dir: Path | None = None) -> logging.Logger:
    global _INITIALIZED
    logger = logging.getLogger(name)
    with _LOCK:
        if not _INITIALIZED:
            logger.setLevel(logging.INFO)
            fmt = logging.Formatter("%(asctime)s [%(levelname)s] [%(threadName)s] %(message)s")

            stream_handler = logging.StreamHandler()
            stream_handler.setFormatter(fmt)
            logger.addHandler(stream_handler)

            if log_dir is not None:
                log_dir.mkdir(parents=True, exist_ok=True)
                file_handler = logging.FileHandler(log_dir / "execution.log", encoding="utf-8")
                file_handler.setFormatter(fmt)
                logger.addHandler(file_handler)

            _INITIALIZED = True
    return logger
