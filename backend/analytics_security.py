"""Authentication primitives shared by the analytics API and legacy dashboard."""

import hashlib
import hmac
import threading
import time
from werkzeug.security import check_password_hash

SESSION_SECONDS = 3600
MAX_ATTEMPTS = 5
LOCK_SECONDS = 300


class LoginLimiter:
    def __init__(self):
        self._attempts = []
        self._lock = threading.Lock()

    def verify(self, username, password, configured_user, password_hash):
        with self._lock:
            now = time.time()
            self._attempts = [t for t in self._attempts if now - t < LOCK_SECONDS]
            if len(self._attempts) >= MAX_ATTEMPTS:
                return "locked"
            try:
                password_ok = check_password_hash(password_hash, password)
            except (ValueError, TypeError):
                password_ok = False
            user_ok = hmac.compare_digest(username.encode(), configured_user.encode())
            if user_ok and password_ok:
                self._attempts.clear()
                return "ok"
            self._attempts.append(now)
            return "invalid"


def credential_version(username, password_hash):
    return hashlib.sha256(f"{username}\0{password_hash}".encode()).hexdigest()


def session_is_valid(state, username, password_hash, now=None):
    now = time.time() if now is None else now
    auth = state.get("analytics_auth", {})
    return bool(
        username
        and password_hash
        and auth.get("user") == username
        and auth.get("version") == credential_version(username, password_hash)
        and 0 <= now - auth.get("issued_at", 0) < SESSION_SECONDS
    )
