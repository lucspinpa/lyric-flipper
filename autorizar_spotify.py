#!/usr/bin/env python3
"""Autoriza Spotify en el navegador y guarda el acceso en los secretos de GitHub.

Ejecútalo en tu ordenador cada 6 meses, o cuando te llegue el aviso.
Necesita `gh` con la sesión iniciada. No deja ningún token en el disco.
"""

import getpass
import json
import os
import subprocess
from datetime import date

import spotipy
from spotipy.cache_handler import MemoryCacheHandler
from spotipy.oauth2 import SpotifyOAuth

from spotify_auth import DEFAULT_REDIRECT_URI, SCOPES

REPO = "lucspinpa/lyric-flipper"


def gh_set(kind, name, value):
    # El valor va por la entrada estándar para que no aparezca en la lista de procesos.
    subprocess.run(["gh", kind, "set", name, "-R", REPO], input=value, text=True, check=True)


def main():
    print("Copia estos datos de tu app en https://developer.spotify.com/dashboard")
    client_id = os.getenv("SPOTIFY_CLIENT_ID") or input("Client ID: ").strip()
    client_secret = (os.getenv("SPOTIFY_CLIENT_SECRET")
                     or getpass.getpass("Client secret (no se ve al escribir): ").strip())
    redirect_uri = os.getenv("SPOTIFY_REDIRECT_URI") or DEFAULT_REDIRECT_URI
    print(f"La app debe tener esta Redirect URI: {redirect_uri}")

    cache = MemoryCacheHandler()
    oauth = SpotifyOAuth(client_id=client_id, client_secret=client_secret,
                         redirect_uri=redirect_uri, scope=SCOPES,
                         cache_handler=cache, show_dialog=True)
    top = spotipy.Spotify(auth_manager=oauth).current_user_top_tracks(
        limit=1, time_range="short_term")
    print(f"Spotify responde bien ({len(top['items'])} canción de prueba).")

    gh_set("secret", "SPOTIFY_CLIENT_ID", client_id)
    gh_set("secret", "SPOTIFY_CLIENT_SECRET", client_secret)
    gh_set("secret", "SPOTIFY_REDIRECT_URI", redirect_uri)
    gh_set("secret", "SPOTIFY_TOKEN_CACHE", json.dumps(cache.get_cached_token()))
    gh_set("variable", "SPOTIFY_AUTHORIZED_AT", date.today().isoformat())
    print("Listo: GitHub ya puede leer tu Spotify.")


if __name__ == "__main__":
    main()
