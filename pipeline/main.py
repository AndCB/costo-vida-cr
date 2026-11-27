import pandas as pd

from bccr_client import serie_indicador
from config import FECHA_FIN, FECHA_INICIO, INDICADORES, RAW_DIR
from transform import a_dataframe, promedio_mensual, quitar_fines_de_semana


def run():
    frames = []
    for codigo in INDICADORES:
        print(f"Descargando indicador {codigo}...")
        respuesta = serie_indicador(codigo, FECHA_INICIO, FECHA_FIN)
        frames.append(a_dataframe(respuesta))

    df = pd.concat(frames, ignore_index=True)

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    df.to_csv(RAW_DIR / "bccr_tipo_cambio.csv", index=False)

    mensual = promedio_mensual(quitar_fines_de_semana(df))
    print(mensual.groupby("codigo").agg(
        desde=("mes", "min"), hasta=("mes", "max"), meses=("valor", "count")
    ))


if __name__ == "__main__":
    run()