-- Correlacion entre las variaciones mensuales del tipo de cambio y del IPC,
-- con rezagos de 0 a 6 meses.
-- Requiere que exista la vista "variaciones" (variaciones.sql).
--
-- Convencion: rezago_meses = k compara la variacion del tipo de cambio en el mes
-- t con la del IPC en el mes t + k. O sea, k = 0 es el mismo mes y k = 6 mira
-- el IPC seis meses despues.
--
-- El tipo de cambio y el IPC se identifican por el nombre del indicador para
-- no depender de codigos fijos del BCCR. El IPC configurado (98404) se llama
-- "Indice de Precios al Consumidor (IPC) ..." y el tipo de cambio 317/318 se
-- llama "Tipo cambio compra/venta". Si esos nombres cambian, ajustar los ILIKE
-- de "pares".
CREATE OR REPLACE TABLE correlacion AS
WITH series AS (
    SELECT DISTINCT codigo, indicador
    FROM variaciones
), pares AS (
    SELECT
        tc.codigo    AS codigo_tc,
        tc.indicador AS indicador_tc,
        ipc.codigo   AS codigo_ipc,
        ipc.indicador AS indicador_ipc
    FROM series AS tc
    CROSS JOIN series AS ipc
    WHERE tc.indicador ILIKE '%tipo cambio%'
      AND ipc.indicador ILIKE '%IPC%'
), pares_rezago AS (
    SELECT pares.*, rezago AS rezago_meses
    FROM pares
    CROSS JOIN range(0, 7) AS rezagos(rezago)
), datos AS (
    SELECT
        pares_rezago.*,
        tc.mes               AS mes_tc,
        tc.var_mensual_pct   AS var_tc,
        ipc.var_mensual_pct  AS var_ipc
    FROM pares_rezago
    JOIN variaciones AS tc
      ON tc.codigo = pares_rezago.codigo_tc
     AND tc.var_mensual_pct IS NOT NULL
    JOIN variaciones AS ipc
      ON ipc.codigo = pares_rezago.codigo_ipc
     AND ipc.mes = CAST(tc.mes + INTERVAL (pares_rezago.rezago_meses) MONTH AS DATE)
     AND ipc.var_mensual_pct IS NOT NULL
)
SELECT
    codigo_tc,
    indicador_tc,
    codigo_ipc,
    indicador_ipc,
    rezago_meses,
    COUNT(*)                       AS n_observaciones,
    ROUND(CORR(var_tc, var_ipc), 4) AS correlacion
FROM datos
GROUP BY codigo_tc, indicador_tc, codigo_ipc, indicador_ipc, rezago_meses;
