import duckdb

COLUMNAS_SERIE = ("codigo", "indicador", "mes", "valor")


def df_a_db(df, con=None):
    """Carga el promedio mensual en la tabla serie_mensual(codigo, indicador, mes, valor)."""
    con = con or duckdb.connect()

    faltan = [c for c in COLUMNAS_SERIE if c not in df.columns]
    if faltan:
        raise ValueError(f"Faltan columnas en el dataframe: {', '.join(faltan)}")

    # PRIMARY KEY (codigo, mes): un indicador no puede repetir el mismo mes.
    con.execute(
        """
        CREATE TABLE IF NOT EXISTS serie_mensual (
            codigo    INTEGER NOT NULL,
            indicador VARCHAR NOT NULL,
            mes       DATE    NOT NULL,
            valor     DOUBLE  NOT NULL,
            PRIMARY KEY (codigo, mes)
        )
        """
    )
    con.execute("INSERT INTO serie_mensual BY NAME SELECT * FROM df")

    return con
