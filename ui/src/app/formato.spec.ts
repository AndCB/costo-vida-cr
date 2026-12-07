import {
  csvDesdeFilas,
  formatearMes,
  formatearPorcentaje,
  formatearValor,
  listarIndicadores,
  slug,
} from './formato';

describe('formato', () => {
  it('formatea meses en español', () => {
    expect(formatearMes('2026-01-01')).toBe('Enero 2026');
    expect(formatearMes('2026-09-01', true)).toBe('Sep 2026');
  });

  it('agrega el signo a las variaciones positivas', () => {
    expect(formatearPorcentaje(1.5)).toBe('+1,50 %');
    expect(formatearPorcentaje(-0.11)).toBe('-0,11 %');
    expect(formatearPorcentaje(null)).toBe('Sin dato');
  });

  it('usa colones solo para el tipo de cambio', () => {
    expect(formatearValor(531.4873, 317, 'Tipo cambio compra')).toBe('₡531,49');
    expect(formatearValor(99.5295, 98404, 'IPC')).toBe('99,53');
  });

  it('construye un CSV escapando comas, comillas y saltos de línea', () => {
    const csv = csvDesdeFilas([
      { mes: '2026-01-01', valor: 1.5, nota: 'a,b "c"' },
      { mes: '2026-02-01', valor: null, nota: 'linea\nnueva' },
    ]);

    expect(csv).toBe('mes,valor,nota\n2026-01-01,1.5,"a,b ""c"""\n2026-02-01,,"linea\nnueva"');
  });

  it('lista indicadores con etiquetas legibles y orden estable', () => {
    const indicadores = listarIndicadores([
      {
        codigo: 98404,
        indicador: 'Indice de Precios al Consumidor (IPC), (Junio 2026 = 100)',
      },
      { codigo: 318, indicador: 'Tipo cambio venta' },
      { codigo: 317, indicador: 'Tipo cambio compra' },
    ]);

    expect(indicadores.map((indicador) => indicador.codigo)).toEqual([317, 318, 98404]);
    expect(indicadores.map((indicador) => indicador.etiqueta)).toEqual([
      'Tipo de cambio compra',
      'Tipo de cambio venta',
      'IPC',
    ]);
  });

  it('genera nombres de archivo sin acentos ni espacios', () => {
    expect(slug('Tipo de cambio compra')).toBe('tipo-de-cambio-compra');
    expect(slug('Correlación')).toBe('correlacion');
  });
});
