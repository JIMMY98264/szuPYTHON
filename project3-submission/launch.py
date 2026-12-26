"""Windows local launcher. Open the blog only after Django responds."""
import os
import threading
import time
from urllib.request import urlopen
import webbrowser

from django.core.management import execute_from_command_line

ADDRESS = "127.0.0.1:8033"


def open_home():
    url = f"http://{ADDRESS}/"
    for _ in range(30):
        try:
            with urlopen(url, timeout=1) as page:
                if "淀粉手记" in page.read().decode("utf-8"):
                    webbrowser.open(url)
                return
        except OSError:
            time.sleep(0.3)


if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "Blog.settings")
    threading.Thread(target=open_home, daemon=True).start()
    execute_from_command_line(["manage.py", "runserver", ADDRESS, "--noreload"])
