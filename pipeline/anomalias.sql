-- Anomalias de la variacion mensual (en porcentaje).
-- Requiere que exista la vista "variaciones" (variaciones.sql).
--
-- Criterio: para cada mes se toma la variacion mensual de los 24 meses
-- inmediatamente anteriores (sin incluirlo a el mismo) y se calcula
--     puntaje_z = (valor - media_24m) / desv_std_24m
-- El mes queda marcado como anomalia si |puntaje_z| > umbral (2.0).
-- Se guarda el valor, la media, la desviacion, el umbral y la ventana usada
-- para poder explicar luego por que se marco.
CREATE OR REPLACE TABLE anomalias AS
WITH base AS (
    SELECT
        codigo,
        indicador,
        mes,
        var_mensual_pct                     AS valor,
        AVG(var_mensual_pct) OVER w         AS media_24m,
        STDDEV_SAMP(var_mensual_pct) OVER w AS desv_std_24m,
        COUNT(var_mensual_pct) OVER w       AS observaciones_ventana
    FROM variaciones
    WHERE var_mensual_pct IS NOT NULL
    WINDOW w AS (
        PARTITION BY codigo
        ORDER BY mes
        RANGE BETWEEN INTERVAL 24 MONTH PRECEDING AND INTERVAL 1 MONTH PRECEDING
    )
), puntajes AS (
    SELECT
        *,
        (valor - media_24m) / NULLIF(desv_std_24m, 0) AS puntaje_z
    FROM base
)
SELECT
    codigo,
    indicador,
    mes,
    valor,
    ROUND(media_24m, 4)                      AS media_24m,
    ROUND(desv_std_24m, 4)                   AS desv_std_24m,
    ROUND(puntaje_z, 4)                      AS puntaje_z,
    CAST(2.0 AS DOUBLE)                      AS umbral,
    24                                       AS ventana_meses,
    CAST(mes - INTERVAL 24 MONTH AS DATE)    AS ventana_desde,
    CAST(mes - INTERVAL 1 MONTH AS DATE)     AS ventana_hasta,
    observaciones_ventana,
    -- NULL cuando la ventana no alcanza para calcular media y desviacion.
    CASE WHEN puntaje_z IS NULL THEN NULL ELSE ABS(puntaje_z) > 2.0 END AS es_anomalia
FROM puntajes;
