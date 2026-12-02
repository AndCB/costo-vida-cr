-- Variacion mensual e interanual (en porcentaje) sobre serie_mensual.
-- var_mensual_pct    = valor vs. el mismo indicador el mes anterior
-- var_interanual_pct = valor vs. el mismo indicador 12 meses antes
-- Si falta el mes de referencia (hueco en la serie), la variacion queda en NULL.
CREATE OR REPLACE VIEW variaciones AS
SELECT
    s.codigo,
    s.indicador,
    s.mes,
    s.valor,
    ROUND((s.valor / mensual.valor - 1) * 100, 2) AS var_mensual_pct,
    ROUND((s.valor / anual.valor - 1) * 100, 2) AS var_interanual_pct
FROM serie_mensual AS s
LEFT JOIN serie_mensual AS mensual
       ON mensual.codigo = s.codigo
      AND mensual.mes = CAST(s.mes - INTERVAL 1 MONTH AS DATE)
LEFT JOIN serie_mensual AS anual
       ON anual.codigo = s.codigo
      AND anual.mes = CAST(s.mes - INTERVAL 12 MONTH AS DATE);
