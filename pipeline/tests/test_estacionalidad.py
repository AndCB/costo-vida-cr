import unittest
from pathlib import Path

import pandas as pd

from db import df_a_db

SQL_VARIACIONES = Path(__file__).resolve().parent.parent / "variaciones.sql"
SQL_ESTACIONALIDAD = Path(__file__).resolve().parent.parent / "estacionalidad.sql"

# Variacion porcentual conocida de cada mes del anio (1 = enero ... 12 = diciembre).
PATRON = {
    1: 2.5,
    2: 5.0,
    3: -2.0,
    4: 3.0,
    5: 0.5,
    6: -1.5,
    7: 2.0,
    8: 4.0,
    9: -3.0,
    10: 1.0,
    11: 6.0,
    12: -0.5,
}


def _ejecutar_sql(con, ruta):
    for sentencia in ruta.read_text(encoding="utf-8").split(";"):
        if sentencia.strip():
            con.execute(sentencia)


def _serie_con_estacionalidad(anios=(2021, 2022, 2023, 2024), valor_inicial=1000.0):
    """Serie inventada que repite el mismo PATRON de variacion mensual cada anio."""
    meses = pd.date_range(f"{min(anios)}-01-01", f"{max(anios)}-12-01", freq="MS")
    valores = [valor_inicial]
    for mes in meses[1:]:
        anterior = valores[-1]
        valores.append(anterior * (1 + PATRON[mes.month] / 100))

    return pd.DataFrame({
        "codigo": 317,
        "indicador": "serie estacional",
        "mes": meses,
        "valor": valores,
    })


class TestEstacionalidad(unittest.TestCase):
    def setUp(self):
        self.con = df_a_db(_serie_con_estacionalidad())
        _ejecutar_sql(self.con, SQL_VARIACIONES)
        _ejecutar_sql(self.con, SQL_ESTACIONALIDAD)

    def _promedios(self):
        filas = self.con.execute(
            "SELECT mes, promedio_var_mensual_pct, anios_con_dato FROM estacionalidad ORDER BY mes"
        ).fetchall()
        return {mes: (promedio, anios) for mes, promedio, anios in filas}

    def test_promedio_por_mes_del_anio(self):
        promedios = self._promedios()

        self.assertEqual(list(range(1, 13)), sorted(promedios))
        for mes, esperado in PATRON.items():
            promedio, _ = promedios[mes]
            self.assertAlmostEqual(esperado, promedio, delta=0.01, msg=f"mes {mes}")

    def test_anios_con_dato_por_mes(self):
        promedios = self._promedios()

        # Enero no tiene variacion en 2021 (no hay diciembre 2020).
        self.assertEqual(3, promedios[1][1])
        for mes in range(2, 13):
            self.assertEqual(4, promedios[mes][1], msg=f"mes {mes}")

    def test_matriz_mes_por_anio(self):
        anios = [c for c in self.con.execute("DESCRIBE estacionalidad_matriz").df()["column_name"]
                 if c.isdigit()]

        self.assertEqual(["2021", "2022", "2023", "2024"], anios)
        filas = self.con.execute("SELECT * FROM estacionalidad_matriz ORDER BY mes").df()
        self.assertEqual(12, len(filas))

        for _, fila in filas.iterrows():
            self.assertAlmostEqual(PATRON[int(fila["mes"])], fila["promedio_var_mensual_pct"],
                                   delta=0.01)
            for anio in anios:
                if pd.notna(fila[anio]):
                    self.assertAlmostEqual(PATRON[int(fila["mes"])], fila[anio], delta=0.01)

    def test_matriz_sin_enero_2021(self):
        fila_enero = self.con.execute(
            "SELECT * FROM estacionalidad_matriz WHERE mes = 1"
        ).df().iloc[0]

        self.assertTrue(pd.isna(fila_enero["2021"]))
        self.assertAlmostEqual(PATRON[1], fila_enero["2022"], delta=0.01)


if __name__ == "__main__":
    unittest.main()
