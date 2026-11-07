"""Wait for Flask to be ready before starting the frontend development server."""

import json
import time
from urllib.error import URLError
from urllib.request import urlopen


def wait_for_backend(url="http://127.0.0.1:5000/api/health", timeout=60):
    deadline = time.monotonic() + timeout

    while (remaining := deadline - time.monotonic()) > 0:
        try:
            with urlopen(url, timeout=min(2, remaining)) as response:
                data = json.load(response)
                if response.status == 200 and data.get("status") == "healthy":
                    return True
        except (URLError, OSError, ValueError):
            pass

        time.sleep(min(0.5, max(0, deadline - time.monotonic())))

    return False


if __name__ == "__main__":
    print("Esperando a que Flask este listo en el puerto 5000...", flush=True)
    if not wait_for_backend():
        print("ERROR: Flask no respondio en 60 segundos. Revisa la ventana Backend - Flask.")
        raise SystemExit(1)

    print("Backend listo.")
