import os
import time

import requests
from dotenv import load_dotenv

from config import BASE_URL, ENV_PATH

load_dotenv(ENV_PATH)

USER_AGENT = "Mozilla/5.0 (compatible; costo-vida-cr/0.1)"


def _headers():
    token = os.getenv("BCCR_TOKEN")
    if not token:
        raise ValueError("Falta BCCR_TOKEN en el .env o en las variables de entorno.")
    return {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
    }


def serie_indicador(codigo, fecha_inicio, fecha_fin, reintentos=3):
    url = f"{BASE_URL}/indicadoresEconomicos/{codigo}/series"
    params = {"fechaInicio": fecha_inicio, "fechaFin": fecha_fin, "idioma": "es"}

    for intento in range(1, reintentos + 1):
        try:
            r = requests.get(url, headers=_headers(), params=params, timeout=30)
            if r.status_code >= 500:
                raise requests.HTTPError(f"BCCR respondio {r.status_code}")
            r.raise_for_status()
            return r.json()
        except (requests.ConnectionError, requests.Timeout, requests.HTTPError) as e:
            if intento == reintentos:
                raise
            espera = 2 ** intento
            print(f"Intento {intento} fallo ({e}); reintentando en {espera}s")
            time.sleep(espera)