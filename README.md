# Costo de vida y tipo de cambio — Costa Rica

Aplicación estática que muestra la evolución del tipo de cambio y del Índice de
Precios al Consumidor (IPC) de Costa Rica, junto con variaciones, estacionalidad,
cambios significativos y correlaciones.

Los datos se generan con un pipeline de Python a partir de la API del Banco
Central de Costa Rica (BCCR) y se publican como JSON dentro del sitio de Angular.
No hay backend ni llamadas a la API desde el navegador.

**Vista en vivo:** <https://andcb.github.io/costo-vida-cr/>

## Estructura

```
costo-vida-cr/
├── pipeline/                 # Extracción, cálculo y exportación de datos
│   ├── config.py             # Indicadores del BCCR y período solicitado
│   ├── main.py               # Orquestador del pipeline
│   ├── *.sql                 # Variaciones, estacionalidad, anomalías, correlación
│   └── tests/                # Pruebas unitarias del pipeline
├── data/                     # JSON generados (ignorado por git)
├── ui/                       # Aplicación Angular 22 + Tailwind v4 + ApexCharts
│   └── src/assets/data/      # JSON copiados para el build (ignorado por git)
└── .github/workflows/        # Actualización mensual y despliegue en GitHub Pages
```

## Requisitos

- Python 3.12
- Node.js 24
- Una variable `BCCR_TOKEN` en `.env` o en el entorno. El token no se versiona.

## Pipeline

```bash
cd pipeline
python -m venv venv
./venv/bin/pip install -r requirements.txt
./venv/bin/python main.py
```

El pipeline descarga los indicadores configurados en `pipeline/config.py`
(tipo de cambio compra, tipo de cambio venta e IPC nivel), calcula las tablas
derivadas y escribe estos archivos en `data/`:

- `series.json`: promedio mensual por indicador.
- `variations.json`: variación mensual e interanual.
- `seasonality.json`: perfil promedio y matriz mes por año.
- `anomalies.json`: puntaje z y marca de anomalía por mes.
- `correlations.json`: correlación tipo de cambio e IPC por rezago.
- `meta.json`: fuente, conteos, criterios y fecha de generación.

Pruebas:

```bash
cd pipeline
./venv/bin/python -m unittest discover -s tests -v
```

## Interfaz

Para desarrollo local, copie los JSON generados a los activos de la aplicación:

```bash
mkdir -p ui/src/assets/data
cp data/*.json ui/src/assets/data/
cd ui
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200/`.

Compilación de producción y pruebas:

```bash
cd ui
npm run build
npm test -- --watch=false
```

Secciones de la aplicación:

- Inicio: serie mensual, selector de indicador y rango de fechas.
- Variaciones: valor más reciente, variación mensual, interanual y año al año.
- Estacionalidad: perfil promedio por mes y mapa de calor mes por año.
- Cambios significativos: meses fuera del rango normal según el puntaje z.
- Correlación: coeficiente por rezago entre tipo de cambio e IPC.
- Descarga: exportación a CSV generada en el navegador.

## Actualización automática

El flujo `.github/workflows/monthly.yml` se ejecuta al hacer push a `master`, el
primer día de cada mes y también de forma manual. Descarga los datos, construye
el sitio y, si GitHub Pages está habilitado, lo publica en
<https://andcb.github.io/costo-vida-cr/>.

Configuración necesaria en GitHub:

1. Agregar el secreto `BCCR_TOKEN`.
2. Abrir **Settings → Pages** y elegir **GitHub Actions** como
   **Build and deployment → Source**. Este paso se hace una sola vez.
3. Volver a ejecutar el workflow desde **Actions → Actualizar datos y publicar →
   Run workflow**.

Si Pages todavía no está habilitado, el workflow igual construye el sitio y
termina correctamente, pero omite la publicación y deja un aviso en el resumen
de la ejecución.

El directorio `data/` y `ui/src/assets/data/` no se versionan. Los JSON se
generan durante el flujo y se incluyen únicamente en el sitio compilado.

## Nota sobre la correlación

La correlación se calcula entre las variaciones mensuales del tipo de cambio en
el mes t y las del IPC en el mes t + rezago. La correlación no implica
causalidad.
