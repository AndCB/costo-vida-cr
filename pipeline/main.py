from pathlib import Path

import pandas as pd

from bccr_client import serie_indicador
from config import FECHA_FIN, FECHA_INICIO, INDICADORES, RAW_DIR
from db import df_a_db
from export import exportar_todo
from transform import a_dataframe, promedio_mensual, quitar_fines_de_semana

SQL_DIR = Path(__file__).resolve().parent
SQL_PASOS = ("variaciones.sql", "estacionalidad.sql", "anomalias.sql", "correlacion.sql")


def ejecutar_sql(con, nombre):
    """Ejecuta un script .sql del pipeline, sentencia por sentencia."""
    for sentencia in (SQL_DIR / nombre).read_text(encoding="utf-8").split(";"):
        if sentencia.strip():
            con.execute(sentencia)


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

    con = df_a_db(mensual)

    for nombre in SQL_PASOS:
        print(f"Calculando {nombre}...")
        ejecutar_sql(con, nombre)

    print("Exportando a data/...")
    for ruta in exportar_todo(con).values():
        print(f"  {ruta}")


if __name__ == "__main__":
    run()
