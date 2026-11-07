import sys
from pathlib import Path
import unittest
from werkzeug.security import generate_password_hash

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from analytics_security import LoginLimiter, SESSION_SECONDS, credential_version, session_is_valid


class AuthenticationTests(unittest.TestCase):
    def test_valid_and_invalid_passwords(self):
        limiter = LoginLimiter()
        hashed = generate_password_hash("test-only-password")
        self.assertEqual(limiter.verify("admin", "wrong", "admin", hashed), "invalid")
        self.assertEqual(limiter.verify("wrong", "test-only-password", "admin", hashed), "invalid")
        self.assertEqual(limiter.verify("admin", "test-only-password", "admin", hashed), "ok")

    def test_limit_is_shared_between_attempts(self):
        limiter = LoginLimiter()
        hashed = generate_password_hash("test-only-password")
        for _ in range(5):
            self.assertEqual(limiter.verify("admin", "wrong", "admin", hashed), "invalid")
        self.assertEqual(limiter.verify("admin", "test-only-password", "admin", hashed), "locked")

    def test_expired_or_rotated_credentials_invalidate_session(self):
        hashed = generate_password_hash("test-only-password")
        state = {
            "analytics_auth": dict(
                user="admin", version=credential_version("admin", hashed), issued_at=1000
            )
        }
        self.assertTrue(session_is_valid(state, "admin", hashed, now=1100))
        self.assertFalse(session_is_valid(state, "admin", hashed, now=1000 + SESSION_SECONDS))
        self.assertFalse(session_is_valid(state, "admin", "new-hash", now=1100))
        self.assertFalse(session_is_valid({}, "admin", hashed, now=1100))
        self.assertFalse(session_is_valid(state, "", "", now=1100))


if __name__ == "__main__":
    unittest.main()
