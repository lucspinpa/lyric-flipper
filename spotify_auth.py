"""Acceso a Spotify y avisos al móvil, compartidos por el envío diario y el semanal."""

import os
from datetime import date, timedelta

import requests
import spotipy
from spotipy.oauth2 import SpotifyOAuth, SpotifyOauthError

# Los dos envíos usan el mismo token, así que deben pedir los mismos permisos.
SCOPES = "user-top-read user-read-recently-played"
CACHE_PATH = ".spotify_token_cache"
DEFAULT_REDIRECT_URI = "http://127.0.0.1:8888/callback"

# Spotify caduca la autorización a los 6 meses, aunque el token se use a diario.
AUTH_LIFETIME_DAYS = 180
WARN_DAYS_BEFORE = 14


class SpotifyAuthError(RuntimeError):
    """Hay que volver a autorizar Spotify (python autorizar_spotify.py)."""


def make_oauth(cache_path=CACHE_PATH, **kwargs):
    return SpotifyOAuth(
        client_id=os.getenv("SPOTIFY_CLIENT_ID"),
        client_secret=os.getenv("SPOTIFY_CLIENT_SECRET"),
        redirect_uri=os.getenv("SPOTIFY_REDIRECT_URI") or DEFAULT_REDIRECT_URI,
        scope=SCOPES,
        cache_path=cache_path,
        **kwargs,
    )


def get_client():
    """Cliente de Spotify que nunca abre el navegador: si el token no vale, falla."""
    oauth = make_oauth(open_browser=False)
    try:
        token = oauth.validate_token(oauth.cache_handler.get_cached_token())
    except SpotifyOauthError as e:
        raise SpotifyAuthError(f"Spotify ha rechazado el token guardado: {e}") from e
    if not token:
        raise SpotifyAuthError("No hay token guardado o le faltan permisos.")
    return spotipy.Spotify(auth_manager=oauth)


def notify(title, body, tags="musical_note"):
    """Envía una notificación con ntfy. Lanza una excepción si no se entrega."""
    topic = os.getenv("NTFY_TOPIC")
    if not topic:
        raise RuntimeError("Falta NTFY_TOPIC.")
    r = requests.post(
        f"https://ntfy.sh/{topic}",
        data=body.encode("utf-8"),
        headers={"Title": title.encode("utf-8"), "Priority": "default", "Tags": tags},
        timeout=15,
    )
    if r.status_code != 200:
        raise RuntimeError(f"ntfy ha respondido {r.status_code}.")


def expiry_warning(today=None):
    """Texto de aviso si la autorización está a punto de caducar; si no, None."""
    try:
        authorized = date.fromisoformat(os.getenv("SPOTIFY_AUTHORIZED_AT", ""))
    except ValueError:
        return None
    days_left = (authorized + timedelta(days=AUTH_LIFETIME_DAYS) - (today or date.today())).days
    if days_left > WARN_DAYS_BEFORE:
        return None
    return (f"La autorización de Spotify caduca en unos {max(days_left, 0)} días. "
            "Ejecuta autorizar_spotify.py en tu ordenador para renovarla.")
