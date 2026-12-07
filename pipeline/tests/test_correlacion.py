import unittest
from pathlib import Path

import pandas as pd

from db import df_a_db

SQL_VARIACIONES = Path(__file__).resolve().parent.parent / "variaciones.sql"
SQL_CORRELACION = Path(__file__).resolve().parent.parent / "correlacion.sql"

# 30 variaciones mensuales del tipo de cambio, sin patron estacional.
VAR_TC = [(i * 7) % 23 - 11 for i in range(30)]


def _ejecutar_sql(con, ruta):
    for sentencia in ruta.read_text(encoding="utf-8").split(";"):
        if sentencia.strip():
            con.execute(sentencia)


def _serie(codigo, indicador, variaciones):
    """Serie mensual cuyas variaciones son exactamente las de la lista."""
    meses = pd.date_range("2020-01-01", periods=len(variaciones) + 1, freq="MS")
    valores = [1000.0]
    for pct in variaciones:
        valores.append(valores[-1] * (1 + pct / 100))

    return pd.DataFrame({
        "codigo": codigo,
        "indicador": indicador,
        "mes": meses,
        "valor": valores,
    })


def _todo(variaciones_tc, variaciones_ipc):
    con = df_a_db(pd.concat([
        _serie(317, "Tipo cambio compra", variaciones_tc),
        _serie(900, "IPC base 2020", variaciones_ipc),
    ], ignore_index=True))
    _ejecutar_sql(con, SQL_VARIACIONES)
    _ejecutar_sql(con, SQL_CORRELACION)
    return con


class TestCorrelacion(unittest.TestCase):
    def setUp(self):
        # El IPC repite el tipo de cambio con 2 meses de atraso, asi que en
        # rezago 2 la correlacion tiene que ser 1.
        self.ipc = [0.0, 0.0] + VAR_TC[:-2]
        self.con = _todo(VAR_TC, self.ipc)

    def _fila(self, rezago):
        return self.con.execute(
            "SELECT codigo_tc, codigo_ipc, rezago_meses, n_observaciones, correlacion "
            "FROM correlacion WHERE rezago_meses = ?",
            [rezago],
        ).fetchone()

    def test_un_renglon_por_rezago(self):
        filas = self.con.execute(
            "SELECT rezago_meses FROM correlacion ORDER BY rezago_meses"
        ).df()["rezago_meses"].tolist()

        self.assertEqual(list(range(7)), filas)
        self.assertEqual((317, 900), self._fila(0)[:2])

    def test_rezago_2_da_correlacion_perfecta(self):
        _, _, rezago, _, correlacion = self._fila(2)

        self.assertEqual(2, rezago)
        self.assertAlmostEqual(1.0, correlacion, places=4)

    def test_otros_rezagos_no_son_perfectos(self):
        self.assertLess(self._fila(0)[4], 0.99)
        self.assertLess(self._fila(6)[4], 0.99)

    def test_numero_de_observaciones_baja_con_el_rezago(self):
        for rezago in range(7):
            self.assertEqual(30 - rezago, self._fila(rezago)[3], msg=f"rezago {rezago}")

    def test_sin_ipc_la_tabla_queda_vacia(self):
        con = df_a_db(_serie(317, "Tipo cambio compra", VAR_TC))
        _ejecutar_sql(con, SQL_VARIACIONES)
        _ejecutar_sql(con, SQL_CORRELACION)

        self.assertEqual(0, con.execute("SELECT COUNT(*) FROM correlacion").fetchone()[0])

    def test_nombre_real_del_ipc_del_bccr_coincide(self):
        # Nombre devuelto por el BCCR para el indicador 98404 (IPC nivel).
        nombre_ipc = "Indice de Precios al Consumidor (IPC), (Junio 2026 = 100)"
        con = df_a_db(pd.concat([
            _serie(317, "Tipo cambio compra", VAR_TC),
            _serie(98404, nombre_ipc, VAR_TC),
        ], ignore_index=True))
        _ejecutar_sql(con, SQL_VARIACIONES)
        _ejecutar_sql(con, SQL_CORRELACION)

        codigos_ipc = con.execute(
            "SELECT DISTINCT codigo_ipc FROM correlacion ORDER BY codigo_ipc"
        ).df()["codigo_ipc"].tolist()

        self.assertEqual([98404], codigos_ipc)


if __name__ == "__main__":
    unittest.main()
