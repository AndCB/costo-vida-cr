"""Escribe a data/ las tablas calculadas por el pipeline, en JSON."""
import json
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

from config import BASE_URL, DATA_DIR, FECHA_FIN, FECHA_INICIO, INDICADORES

DECIMALES = 4


def _a_json(valor):
    """Convierte un valor de DuckDB a algo serializable: fechas ISO y numeros redondeados."""
    if valor is None:
        return None
    if isinstance(valor, bool):
        return valor
    if isinstance(valor, Decimal):
        return _a_json(float(valor))
    if isinstance(valor, (datetime, date)):
        return valor.isoformat()
    if isinstance(valor, float):
        if valor != valor:  # NaN
            return None
        return round(valor, DECIMALES)
    if isinstance(valor, int):
        return valor
    return valor


def _filas(con, sql):
    cursor = con.execute(sql)
    columnas = [columna[0] for columna in cursor.description]
    return [
        {columna: _a_json(valor) for columna, valor in zip(columnas, fila)}
        for fila in cursor.fetchall()
    ]


def _escribir(directorio, nombre, contenido):
    ruta = directorio / nombre
    with ruta.open("w", encoding="utf-8") as archivo:
        json.dump(contenido, archivo, ensure_ascii=False, indent=2)
        archivo.write("\n")
    return ruta


def _fecha_iso(texto):
    return datetime.strptime(texto, "%Y/%m/%d").date().isoformat()


def _meta(con, conteos, archivos):
    anomalias = con.execute(
        "SELECT DISTINCT umbral, ventana_meses FROM anomalias"
    ).fetchall()
    criterios_anomalias = {
        "ventana_meses": anomalias[0][1] if anomalias else 24,
        "umbral": _a_json(anomalias[0][0]) if anomalias else 2.0,
        "detalle": (
            "puntaje z contra la media y la desviacion tipica muestral de los "
            "meses calendario dentro de la ventana; se marca si |z| supera el umbral"
        ),
    }
    rezagos = [
        fila[0]
        for fila in con.execute(
            "SELECT DISTINCT rezago_meses FROM correlacion ORDER BY rezago_meses"
        ).fetchall()
    ]

    return {
        "generado_en": datetime.now().isoformat(timespec="seconds"),
        "fuente": BASE_URL,
        "periodo_solicitado": {
            "desde": _fecha_iso(FECHA_INICIO),
            "hasta": _fecha_iso(FECHA_FIN),
        },
        "indicadores": [
            {"codigo": codigo, "nombre": nombre}
            for codigo, nombre in INDICADORES.items()
        ],
        "conteos": conteos,
        "archivos": archivos,
        "criterios": {
            "variaciones": {
                "mensual": "porcentaje contra el mes anterior",
                "interanual": "porcentaje contra el mismo mes del anio anterior",
                "sin_dato_previo": "NULL cuando falta el mes de referencia",
            },
            "anomalias": criterios_anomalias,
            "correlaciones": {
                "rezagos_meses": rezagos,
                "detalle": (
                    "correlacion de la variacion del tipo de cambio en el mes t con "
                    "la del IPC en t + rezago_meses"
                ),
            },
        },
    }


def exportar_todo(con, directorio=DATA_DIR):
    """Escribe los seis JSON y devuelve {nombre: ruta}."""
    directorio = Path(directorio)
    directorio.mkdir(parents=True, exist_ok=True)

    series = _filas(con, "SELECT * FROM serie_mensual ORDER BY codigo, mes")
    variaciones = _filas(con, "SELECT * FROM variaciones ORDER BY codigo, mes")
    estacionalidad = {
        "promedio": _filas(con, "SELECT * FROM estacionalidad ORDER BY codigo, mes"),
        "matriz": _filas(con, "SELECT * FROM estacionalidad_matriz ORDER BY codigo, mes"),
    }
    anomalias = _filas(con, "SELECT * FROM anomalias ORDER BY codigo, mes")
    correlaciones = _filas(
        con, "SELECT * FROM correlacion ORDER BY codigo_tc, codigo_ipc, rezago_meses"
    )

    conteos = {
        "series": len(series),
        "variaciones": len(variaciones),
        "estacionalidad_promedio": len(estacionalidad["promedio"]),
        "estacionalidad_matriz": len(estacionalidad["matriz"]),
        "anomalias": len(anomalias),
        "correlaciones": len(correlaciones),
    }
    archivos = {
        "series": "series.json",
        "variaciones": "variations.json",
        "estacionalidad": "seasonality.json",
        "anomalias": "anomalies.json",
        "correlaciones": "correlations.json",
        "meta": "meta.json",
    }

    rutas = {
        "series": _escribir(directorio, archivos["series"], series),
        "variaciones": _escribir(directorio, archivos["variaciones"], variaciones),
        "estacionalidad": _escribir(directorio, archivos["estacionalidad"], estacionalidad),
        "anomalias": _escribir(directorio, archivos["anomalias"], anomalias),
        "correlaciones": _escribir(directorio, archivos["correlaciones"], correlaciones),
    }
    rutas["meta"] = _escribir(
        directorio, archivos["meta"], _meta(con, conteos, archivos)
    )
    return rutas
