import unittest

import pandas as pd

from transform import quitar_fines_de_semana


class TestQuitarFinesDeSemana(unittest.TestCase):
    def test_quita_fines_de_semana_de_series_diarias(self):
        df = pd.DataFrame({
            "codigo": [317] * 4,
            "indicador": ["Tipo cambio compra"] * 4,
            "fecha": pd.to_datetime([
                "2026-05-28",  # jueves
                "2026-05-29",  # viernes
                "2026-05-30",  # sabado
                "2026-05-31",  # domingo
            ]),
            "valor": [500.0, 501.0, 502.0, 503.0],
        })

        resultado = quitar_fines_de_semana(df)

        self.assertEqual(
            [pd.Timestamp("2026-05-28"), pd.Timestamp("2026-05-29")],
            resultado["fecha"].tolist(),
        )

    def test_conserva_fin_de_mes_del_ipc_aunque_caiga_en_fin_de_semana(self):
        df = pd.DataFrame({
            "codigo": [98404, 98404],
            "indicador": ["IPC, nivel"] * 2,
            "fecha": pd.to_datetime([
                "2026-01-31",  # sabado
                "2026-02-28",  # sabado
            ]),
            "valor": [100.0, 100.5],
        })

        resultado = quitar_fines_de_semana(df)

        self.assertEqual(2, len(resultado))
        self.assertEqual(df["fecha"].tolist(), resultado["fecha"].tolist())

    def test_mezcla_de_series_diaria_y_mensual(self):
        df = pd.DataFrame({
            "codigo": [317, 317, 317, 98404],
            "indicador": [
                "Tipo cambio compra",
                "Tipo cambio compra",
                "Tipo cambio compra",
                "IPC, nivel",
            ],
            "fecha": pd.to_datetime([
                "2026-05-29",  # viernes: se conserva (diaria)
                "2026-05-30",  # sabado: se quita (diaria)
                "2026-05-31",  # domingo: se quita (diaria)
                "2026-05-31",  # domingo: se conserva (mensual)
            ]),
            "valor": [500.0, 501.0, 502.0, 100.0],
        })

        resultado = quitar_fines_de_semana(df)

        self.assertEqual(
            [
                (317, pd.Timestamp("2026-05-29")),
                (98404, pd.Timestamp("2026-05-31")),
            ],
            list(zip(resultado["codigo"], resultado["fecha"])),
        )


if __name__ == "__main__":
    unittest.main()
