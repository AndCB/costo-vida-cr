import json
import tempfile
import unittest
from pathlib import Path

import pandas as pd

from db import df_a_db
from export import exportar_todo

SQLS = ("variaciones.sql", "estacionalidad.sql", "anomalias.sql", "correlacion.sql")


def _serie(codigo, indicador, variaciones):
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


class TestExport(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.directorio = Path(self.tmp.name)
        con = df_a_db(_serie(317, "Tipo cambio compra", [-1.0, 1.0] * 12 + [5.0]))
        raiz = Path(__file__).resolve().parent.parent
        for nombre in SQLS:
            for sentencia in (raiz / nombre).read_text(encoding="utf-8").split(";"):
                if sentencia.strip():
                    con.execute(sentencia)
        self.rutas = exportar_todo(con, self.directorio)

    def tearDown(self):
        self.tmp.cleanup()

    def _leer(self, nombre):
        return json.loads((self.directorio / nombre).read_text(encoding="utf-8"))

    def test_escribe_los_seis_archivos(self):
        esperados = {
            "series.json",
            "variations.json",
            "seasonality.json",
            "anomalies.json",
            "correlations.json",
            "meta.json",
        }
        escritos = {ruta.name for ruta in self.rutas.values()}

        self.assertEqual(esperados, escritos)
        for nombre in esperados:
            self.assertTrue((self.directorio / nombre).is_file(), nombre)

    def test_fechas_en_iso(self):
        series = self._leer("series.json")

        self.assertTrue(series)
        self.assertEqual("2020-01-01", series[0]["mes"])
        self.assertRegex(series[0]["mes"], r"^\d{4}-\d{2}-\d{2}$")

    def test_numeros_redondeados(self):
        series = self._leer("series.json")
        valor = series[1]["valor"]

        self.assertEqual(round(valor, 4), valor)

    def test_estacionalidad_trae_promedio_y_matriz(self):
        estacionalidad = self._leer("seasonality.json")

        self.assertEqual({"promedio", "matriz"}, set(estacionalidad))
        self.assertEqual(12, len(estacionalidad["promedio"]))

    def test_anomalias_exporta_el_salto(self):
        anomalias = self._leer("anomalies.json")
        marcadas = [fila for fila in anomalias if fila["es_anomalia"]]

        self.assertEqual(1, len(marcadas))
        self.assertEqual("2022-02-01", marcadas[0]["mes"])
        self.assertEqual(2.0, marcadas[0]["umbral"])

    def test_meta_describe_el_criterio(self):
        meta = self._leer("meta.json")

        self.assertEqual(24, meta["criterios"]["anomalias"]["ventana_meses"])
        self.assertEqual(2.0, meta["criterios"]["anomalias"]["umbral"])
        self.assertEqual(meta["conteos"]["series"], len(self._leer("series.json")))
        self.assertRegex(meta["generado_en"], r"^\d{4}-\d{2}-\d{2}T")


if __name__ == "__main__":
    unittest.main()
