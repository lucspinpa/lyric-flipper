#!/usr/bin/env python3
"""
weekly_top10.py
Cada domingo envía tu top 10 via ntfy al iPhone.

Spotify no ofrece un top de 7 días: su periodo más corto (short_term)
cubre aproximadamente las últimas 4 semanas.
"""

import logging

from spotify_auth import expiry_warning, get_client, notify

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("weekly_top10")


def get_top10():
    result = get_client().current_user_top_tracks(limit=10, time_range="short_term")
    return [
        f"{i}. {item['artists'][0]['name']} — {item['name']}"
        for i, item in enumerate(result["items"], 1)
    ]


def run():
    log.info("Obteniendo top 10...")
    tracks = get_top10()
    if not tracks:
        raise RuntimeError("Spotify no ha devuelto ninguna canción.")
    body = "\n".join(tracks)
    log.info("\n%s", body)
    notify("Tu top 10 de las últimas 4 semanas", body, tags="chart_with_upwards_trend")
    log.info("Notificación enviada.")

    warning = expiry_warning()
    if warning:
        notify("Renueva el acceso a Spotify", warning, tags="warning")


if __name__ == "__main__":
    run()
