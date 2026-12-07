from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT / ".env"
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"

BASE_URL = "https://apim.bccr.fi.cr/SDDE/api/Bccr.GE.SDDE.Publico.Indicadores.API"

# codigo del indicador BCCR -> nombre corto
INDICADORES = {
    317: "compra",
    318: "venta",
    98404: "ipc",  # Indice de Precios al Consumidor (IPC), nivel
}

FECHA_INICIO = "2015/01/01"                       # yyyy/mm/dd
FECHA_FIN = date.today().strftime("%Y/%m/%d")