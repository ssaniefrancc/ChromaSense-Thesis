"""Create or change the analytics login without saving a plaintext password."""

import argparse
import getpass
from pathlib import Path
import secrets

from dotenv import dotenv_values, set_key
from werkzeug.security import generate_password_hash


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--username", default="admin")
    parser.add_argument(
        "--generate", action="store_true", help="Generate and display a random password once."
    )
    parser.add_argument(
        "--if-missing", action="store_true", help="Keep an already configured account."
    )
    args = parser.parse_args()
    env_path = Path(__file__).with_name(".env")
    existing = dotenv_values(env_path) if env_path.exists() else {}
    if (
        args.if_missing
        and existing.get("ANALYTICS_USERNAME")
        and existing.get("ANALYTICS_PASSWORD_HASH")
    ):
        print("El acceso ya está configurado; no se modificó.")
        return
    username = args.username.strip()
    if not username or len(username) > 100:
        parser.error("El usuario debe tener entre 1 y 100 caracteres.")
    if args.generate:
        password = secrets.token_urlsafe(18)
    else:
        password = getpass.getpass("Nueva contraseña de Analítica (mínimo 12 caracteres): ")
        if password != getpass.getpass("Repite la contraseña: "):
            parser.error("Las contraseñas no coinciden.")
    if len(password) < 12 or len(password) > 256:
        parser.error("La contraseña debe tener entre 12 y 256 caracteres.")
    env_path.touch(exist_ok=True)
    set_key(str(env_path), "ANALYTICS_USERNAME", username)
    set_key(str(env_path), "ANALYTICS_PASSWORD_HASH", generate_password_hash(password))
    print(f"Usuario de Analítica: {username}")
    if args.generate:
        print(f"Contraseña inicial: {password}")
    print("Contraseña almacenada como hash. Reinicia el backend Flask si ya estaba abierto.")


if __name__ == "__main__":
    main()
