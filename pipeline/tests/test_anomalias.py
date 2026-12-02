import unittest
from pathlib import Path

import pandas as pd

from db import df_a_db

SQL_VARIACIONES = Path(__file__).resolve().parent.parent / "variaciones.sql"
SQL_ANOMALIAS = Path(__file__).resolve().parent.parent / "anomalias.sql"

# 24 variaciones mensuales que alternan -1% y +1%: media 0 y desviacion tipica
# muestral sqrt(24/23) = 1.02151, o sea un mes queda marcado si se desvia mas de
# 2.043 puntos porcentuales de la media.
BASE = [-1.0, 1.0] * 12


def _ejecutar_sql(con, ruta):
    for sentencia in ruta.read_text(encoding="utf-8").split(";"):
        if sentencia.strip():
            con.execute(sentencia)


def _serie(variaciones, codigo=317):
    """Serie inventada cuyas variaciones mensuales son exactamente las de la lista."""
    meses = pd.date_range("2020-01-01", periods=len(variaciones) + 1, freq="MS")
    valores = [1000.0]
    for pct in variaciones:
        valores.append(valores[-1] * (1 + pct / 100))

    return pd.DataFrame({
        "codigo": codigo,
        "indicador": "serie con saltos",
        "mes": meses,
        "valor": valores,
    })


def _anomalias(variaciones):
    con = df_a_db(_serie(variaciones))
    _ejecutar_sql(con, SQL_VARIACIONES)
    _ejecutar_sql(con, SQL_ANOMALIAS)
    return con


class TestAnomalias(unittest.TestCase):
    UMBRAL = 2.0
    DESV_BASE = (24 / 23) ** 0.5

    def _fila(self, con, mes):
        return con.execute(
            "SELECT valor, media_24m, desv_std_24m, puntaje_z, umbral, ventana_meses, "
            "ventana_desde, ventana_hasta, observaciones_ventana, es_anomalia "
            "FROM anomalias WHERE mes = ?",
            [mes],
        ).fetchone()

    def test_salto_obvio_queda_marcado(self):
        con = _anomalias(BASE + [5.0])  # 2022-02 sube 5% en vez de +-1%
        fila = self._fila(con, pd.Timestamp("2022-02-01"))

        valor, media, desv, z, umbral, ventana, desde, hasta, obs, marcado = fila
        self.assertAlmostEqual(5.0, valor, delta=0.01)
        self.assertAlmostEqual(0.0, media, delta=0.001)
        self.assertAlmostEqual(self.DESV_BASE, desv, delta=0.001)
        self.assertAlmostEqual(5.0 / self.DESV_BASE, z, delta=0.01)
        self.assertGreater(abs(z), umbral)
        self.assertTrue(marcado)

        # El criterio queda guardado y es reproducible.
        self.assertEqual(2.0, umbral)
        self.assertEqual(24, ventana)
        self.assertEqual(pd.Timestamp("2020-02-01").date(), desde)
        self.assertEqual(pd.Timestamp("2022-01-01").date(), hasta)
        self.assertEqual(24, obs)

    def test_desviacion_pequena_no_queda_marcada(self):
        con = _anomalias(BASE + [1.5])  # 2022-02 sube 1.5%: solo ~1.47 desviaciones
        fila = self._fila(con, pd.Timestamp("2022-02-01"))

        valor, media, desv, z, umbral, _, _, _, _, marcado = fila
        self.assertAlmostEqual(1.5, valor, delta=0.01)
        self.assertAlmostEqual(1.5 / self.DESV_BASE, z, delta=0.01)
        self.assertLess(abs(z), umbral)
        self.assertFalse(marcado)

    def test_ventana_incompleta_no_se_evalua(self):
        con = _anomalias(BASE + [5.0])
        fila = self._fila(con, pd.Timestamp("2020-03-01"))

        self.assertIsNone(fila[3])   # puntaje_z
        self.assertIsNone(fila[9])   # es_anomalia

    def test_solo_el_salto_es_anomalia(self):
        con = _anomalias(BASE + [5.0])
        marcados = con.execute(
            "SELECT mes FROM anomalias WHERE es_anomalia ORDER BY mes"
        ).df()["mes"].tolist()

        self.assertEqual([pd.Timestamp("2022-02-01")], marcados)


if __name__ == "__main__":
    unittest.main()
