import pandas as pd


def a_dataframe(respuesta):
    if not respuesta.get("estado"):
        raise RuntimeError(f"BCCR respondio: {respuesta.get('mensaje')}")

    filas = []
    for ind in respuesta["datos"]:
        for punto in ind["series"]:
            filas.append({
                "codigo": ind["codigoIndicador"],
                "indicador": ind["nombreIndicador"],
                "fecha": punto["fecha"],
                "valor": punto["valorDatoPorPeriodo"],
            })

    df = pd.DataFrame(filas)
    df["fecha"] = pd.to_datetime(df["fecha"])
    return df


def quitar_fines_de_semana(df):
    return df[df["fecha"].dt.dayofweek < 5].copy()


def promedio_mensual(df):
    return (
        df.assign(mes=df["fecha"].dt.to_period("M").dt.to_timestamp())
          .groupby(["codigo", "indicador", "mes"], as_index=False)["valor"]
          .mean()
    )