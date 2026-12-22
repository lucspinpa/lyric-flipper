"""Guarda en los secretos de GitHub el token de Spotify si ha cambiado.

Lo usan los workflows: Spotify puede entregar un token nuevo al renovarlo
y el anterior deja de servir.
"""

import base64
import json
import os
from pathlib import Path

import requests
from nacl import encoding, public

from spotify_auth import CACHE_PATH


def main():
    cache = Path(CACHE_PATH).read_text().strip()
    try:
        old = json.loads(os.getenv("OLD_TOKEN_CACHE") or "{}")
    except json.JSONDecodeError:
        old = {}
    if json.loads(cache).get("refresh_token") == old.get("refresh_token"):
        print("El token no ha cambiado.")
        return

    api = f"https://api.github.com/repos/{os.environ['REPO']}/actions/secrets"
    headers = {
        "Authorization": f"token {os.environ['PAT_TOKEN']}",
        "Accept": "application/vnd.github+json",
    }
    r = requests.get(f"{api}/public-key", headers=headers, timeout=15)
    r.raise_for_status()
    key = r.json()
    box = public.SealedBox(public.PublicKey(key["key"].encode(), encoding.Base64Encoder()))
    encrypted = base64.b64encode(box.encrypt(cache.encode())).decode()
    r = requests.put(
        f"{api}/SPOTIFY_TOKEN_CACHE",
        headers=headers,
        json={"encrypted_value": encrypted, "key_id": key["key_id"]},
        timeout=15,
    )
    r.raise_for_status()
    print("Token actualizado.")


if __name__ == "__main__":
    main()
