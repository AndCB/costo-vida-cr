import type { IndicadorOpcion } from './models';

export const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const MESES_CORTOS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const ORDEN_INDICADORES = new Map<number, number>([
  [317, 0],
  [318, 1],
  [98404, 2],
]);

const FORMATOS = new Map<number, Intl.NumberFormat>();

function formatoNumero(decimales: number): Intl.NumberFormat {
  let formato = FORMATOS.get(decimales);
  if (!formato) {
    formato = new Intl.NumberFormat('es-CR', {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    });
    FORMATOS.set(decimales, formato);
  }
  return formato;
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function nombreMes(mes: number, corto = false): string {
  const lista = corto ? MESES_CORTOS : MESES_LARGOS;
  return capitalizar(lista[mes - 1] ?? String(mes));
}

export function formatearMes(iso: string, corto = false): string {
  const [anio, mes] = iso.slice(0, 10).split('-');
  const numeroMes = Number(mes);
  if (!anio || !numeroMes) {
    return iso;
  }
  return `${nombreMes(numeroMes, corto)} ${anio}`;
}

export function formatearMesDesdeMs(ms: number): string {
  const fecha = new Date(ms);
  if (Number.isNaN(fecha.getTime())) {
    return '';
  }
  return `${MESES_CORTOS[fecha.getUTCMonth()]} ${fecha.getUTCFullYear()}`;
}

export function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('es-CR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(fecha);
}

export function formatearNumero(valor: number, decimales = 2): string {
  return formatoNumero(decimales).format(valor);
}

export function esIndicadorIpc(codigo: number, nombre = ''): boolean {
  return codigo === 98404 || /ipc|precios al consumidor/i.test(nombre);
}

export function etiquetaIndicador(codigo: number, nombre = ''): string {
  const texto = nombre.toLowerCase();
  if (esIndicadorIpc(codigo, nombre)) {
    return 'IPC';
  }
  if (texto.includes('compra')) {
    return 'Tipo de cambio compra';
  }
  if (texto.includes('venta')) {
    return 'Tipo de cambio venta';
  }
  return nombre || `Indicador ${codigo}`;
}

export function unidadIndicador(codigo: number, nombre = ''): string {
  return esIndicadorIpc(codigo, nombre) ? 'índice' : '₡ por dólar';
}

export function formatearValor(
  valor: number | null | undefined,
  codigo: number,
  nombre = '',
  decimales = 2,
): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return 'Sin dato';
  }
  const numero = formatearNumero(valor, decimales);
  return esIndicadorIpc(codigo, nombre) ? numero : `₡${numero}`;
}

export function formatearPorcentaje(valor: number | null | undefined, decimales = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return 'Sin dato';
  }
  const signo = valor > 0 ? '+' : '';
  return `${signo}${formatearNumero(valor, decimales)} %`;
}

export function fuerzaCorrelacion(valor: number): string {
  const magnitud = Math.abs(valor);
  if (magnitud >= 0.7) {
    return 'Fuerte';
  }
  if (magnitud >= 0.4) {
    return 'Moderada';
  }
  return 'Débil';
}

export function listarIndicadores(
  filas: ReadonlyArray<{ codigo: number; indicador: string }>,
): IndicadorOpcion[] {
  const vistos = new Map<number, IndicadorOpcion>();
  for (const fila of filas) {
    if (!vistos.has(fila.codigo)) {
      vistos.set(fila.codigo, {
        codigo: fila.codigo,
        nombre: fila.indicador,
        etiqueta: etiquetaIndicador(fila.codigo, fila.indicador),
        esIpc: esIndicadorIpc(fila.codigo, fila.indicador),
      });
    }
  }
  return [...vistos.values()].sort(
    (a, b) =>
      (ORDEN_INDICADORES.get(a.codigo) ?? 100 + a.codigo) -
      (ORDEN_INDICADORES.get(b.codigo) ?? 100 + b.codigo),
  );
}

function escaparCsv(valor: unknown): string {
  if (valor === null || valor === undefined) {
    return '';
  }
  const texto = String(valor);
  if (/[",\n\r]/.test(texto)) {
    return `"${texto.replaceAll('"', '""')}"`;
  }
  return texto;
}

export function csvDesdeFilas(filas: ReadonlyArray<Record<string, unknown>>): string {
  if (filas.length === 0) {
    return '';
  }
  const columnas = Object.keys(filas[0]);
  const lineas = [
    columnas.map(escaparCsv).join(','),
    ...filas.map((fila) => columnas.map((columna) => escaparCsv(fila[columna])).join(',')),
  ];
  return lineas.join('\n');
}

export function descargarCsv(
  nombreArchivo: string,
  filas: ReadonlyArray<Record<string, unknown>>,
): void {
  const contenido = `\uFEFF${csvDesdeFilas(filas)}\n`;
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function fechaParaArchivo(fecha = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
