# Interfaz web

Aplicación Angular 22 del proyecto de costo de vida y tipo de cambio para Costa
Rica. Consume los JSON generados por el pipeline desde `src/assets/data/` y los
presenta con ApexCharts y Tailwind CSS.

## Datos locales

Antes de iniciar el servidor de desarrollo, copie los datos generados por el
pipeline:

```bash
mkdir -p src/assets/data
cp ../data/*.json src/assets/data/
```

El directorio `src/assets/data/` no se versiona.

## Desarrollo

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200/`.

## Pruebas y compilación

```bash
npm test -- --watch=false
npm run build
```

La compilación de producción se guarda en `dist/ui/browser`.

## Estructura

- `src/app/dashboard`: serie mensual y selector de rango.
- `src/app/variaciones`: tarjetas de resumen y tabla de meses recientes.
- `src/app/estacionalidad`: perfil promedio y mapa de calor.
- `src/app/anomalias`: meses fuera del rango normal.
- `src/app/correlacion`: coeficiente por rezago.
- `src/app/descarga`: exportación a CSV en el navegador.
- `src/app/data.service.ts`: carga y caché de los JSON.
- `src/app/formato.ts`: formatos de moneda, porcentajes, fechas y CSV.
