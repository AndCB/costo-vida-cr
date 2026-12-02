import unittest
from pathlib import Path

import pandas as pd

from db import df_a_db

SQL_VARIACIONES = Path(__file__).resolve().parent.parent / "variaciones.sql"


def _serie_mensual_10_por_ciento(meses=25, codigo=317):
    """Serie inventada: empieza en 100 y sube un 10% cada mes."""
    fechas = pd.date_range("2020-01-01", periods=meses, freq="MS")
    valores = [100.0 * (1.1 ** i) for i in range(meses)]
    return pd.DataFrame({
        "codigo": codigo,
        "indicador": "serie inventada",
        "mes": fechas,
        "valor": valores,
    })


class TestVariaciones(unittest.TestCase):
    def setUp(self):
        self.con = df_a_db(_serie_mensual_10_por_ciento())
        self.con.execute(SQL_VARIACIONES.read_text(encoding="utf-8"))

    def _fila(self, mes):
        return self.con.execute(
            "SELECT valor, var_mensual_pct, var_interanual_pct "
            "FROM variaciones WHERE codigo = 317 AND mes = ?",
            [mes],
        ).fetchone()

    def test_variacion_mensual_es_10_por_ciento(self):
        for i in range(1, 25):
            mes = (pd.Timestamp("2020-01-01") + pd.DateOffset(months=i)).date()
            _, mensual, _ = self._fila(mes)
            self.assertAlmostEqual(10.0, mensual, delta=0.01, msg=f"mes {mes}")

    def test_variacion_interanual_es_10_por_ciento_compuesto(self):
        esperado = round((1.1 ** 12 - 1) * 100, 2)  # 213.84 %
        for i in range(12, 25):
            mes = (pd.Timestamp("2020-01-01") + pd.DateOffset(months=i)).date()
            _, _, interanual = self._fila(mes)
            self.assertAlmostEqual(esperado, interanual, delta=0.01, msg=f"mes {mes}")

    def test_primera_fila_no_tiene_variaciones(self):
        _, mensual, interanual = self._fila(pd.Timestamp("2020-01-01").date())
        self.assertIsNone(mensual)
        self.assertIsNone(interanual)

    def test_meses_sin_referencia_quedan_en_null(self):
        # El mes 6 existe, pero no hay 12 meses de historia antes de 2021-01.
        _, mensual, interanual = self._fila(pd.Timestamp("2020-12-01").date())
        self.assertIsNotNone(mensual)
        self.assertIsNone(interanual)


if __name__ == "__main__":
    unittest.main()
