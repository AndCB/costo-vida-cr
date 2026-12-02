-- Estacionalidad de la variacion mensual (en porcentaje) segun el mes del anio.
-- Requiere que exista la vista "variaciones" (variaciones.sql).

-- 1) Promedio de la variacion mensual de cada mes del anio, juntando todos los anios.
CREATE OR REPLACE VIEW estacionalidad AS
SELECT
    codigo,
    indicador,
    MONTH(mes)                          AS mes,          -- 1 = enero, 12 = diciembre
    ROUND(AVG(var_mensual_pct), 2)      AS promedio_var_mensual_pct,
    COUNT(var_mensual_pct)              AS anios_con_dato,
    ROUND(MIN(var_mensual_pct), 2)      AS min_var_mensual_pct,
    ROUND(MAX(var_mensual_pct), 2)      AS max_var_mensual_pct
FROM variaciones
WHERE var_mensual_pct IS NOT NULL
GROUP BY codigo, indicador, MONTH(mes);

-- 2) Matriz mes x anio de esa variacion, con el promedio de la fila al final.
-- Es una tabla (no una vista) porque PIVOT con anios tomados de los datos no admite vistas:
-- hay que volver a correr este script cada vez que se recarga serie_mensual.
CREATE OR REPLACE TABLE estacionalidad_matriz AS
SELECT matriz.*, est.promedio_var_mensual_pct
FROM (
    PIVOT (
        SELECT
            codigo,
            indicador,
            MONTH(mes) AS mes,
            YEAR(mes)  AS anio,
            var_mensual_pct
        FROM variaciones
        WHERE var_mensual_pct IS NOT NULL
    )
    ON anio USING any_value(var_mensual_pct)
    GROUP BY codigo, indicador, mes
) AS matriz
JOIN estacionalidad AS est
  ON est.codigo = matriz.codigo
 AND est.mes = matriz.mes;
