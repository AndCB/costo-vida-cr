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
    """Quita fines de semana solo de las series diarias.

    El tipo de cambio llega con frecuencia diaria y no se quieren contar los
    fines de semana en el promedio mensual. El IPC llega una vez al mes con
    fecha de fin de mes; si ese dia cae en sabado o domingo no se debe perder
    la observacion.
    """
    if df.empty:
        return df.copy()

    def mediana_dias(fechas):
        diferencias = fechas.drop_duplicates().sort_values().diff().dt.days.dropna()
        # Sin dos fechas no se puede inferir la frecuencia; no se trata como diaria.
        return diferencias.median() if not diferencias.empty else 999

    medianas = df.groupby("codigo")["fecha"].apply(mediana_dias)
    codigos_diarios = set(medianas[medianas <= 7].index)
    fin_de_semana = df["fecha"].dt.day_of_week >= 5
    return df[~fin_de_semana | ~df["codigo"].isin(codigos_diarios)].copy()


def promedio_mensual(df):
    return (
        df.assign(mes=df["fecha"].dt.to_period("M").dt.to_timestamp())
          .groupby(["codigo", "indicador", "mes"], as_index=False)["valor"]
          .mean()
    )