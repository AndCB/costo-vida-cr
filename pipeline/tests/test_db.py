import unittest

import duckdb
import pandas as pd

from db import df_a_db


def _promedio_mensual():
    return pd.DataFrame({
        "codigo": [317, 317, 317, 318],
        "indicador": ["Tipo cambio compra", "Tipo cambio compra", "Tipo cambio compra", "Tipo cambio venta"],
        "mes": pd.to_datetime(["2015-01-01", "2015-02-01", "2015-03-01", "2015-01-01"]),
        "valor": [533.31, 534.10, 535.00, 540.20],
    })


class TestSerieMensual(unittest.TestCase):
    def test_carga_en_tabla_serie_mensual(self):
        con = df_a_db(_promedio_mensual())

        columnas = [fila[0] for fila in con.execute("DESCRIBE serie_mensual").fetchall()]
        self.assertEqual(["codigo", "indicador", "mes", "valor"], columnas)
        self.assertEqual(4, con.execute("SELECT COUNT(*) FROM serie_mensual").fetchone()[0])

    def test_no_hay_meses_duplicados(self):
        con = df_a_db(_promedio_mensual())

        duplicados = con.execute(
            """
            SELECT codigo, mes, COUNT(*) AS repeticiones
            FROM serie_mensual
            GROUP BY codigo, mes
            HAVING COUNT(*) > 1
            """
        ).df()

        self.assertTrue(
            duplicados.empty,
            f"Hay meses duplicados en serie_mensual:\n{duplicados}",
        )

    def test_rechaza_mes_repetido(self):
        con = df_a_db(_promedio_mensual())
        repetido = pd.DataFrame({
            "codigo": [317],
            "indicador": ["Tipo cambio compra"],
            "mes": pd.to_datetime(["2015-01-01"]),
            "valor": [999.99],
        })

        with self.assertRaises(duckdb.ConstraintException):
            df_a_db(repetido, con=con)


if __name__ == "__main__":
    unittest.main()
