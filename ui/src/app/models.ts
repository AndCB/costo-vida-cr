export interface SerieMensual {
  codigo: number;
  indicador: string;
  mes: string;
  valor: number;
}

export interface VariacionMensual extends SerieMensual {
  var_mensual_pct: number | null;
  var_interanual_pct: number | null;
}

export interface EstacionalidadPromedio {
  codigo: number;
  indicador: string;
  mes: number;
  promedio_var_mensual_pct: number;
  anios_con_dato: number;
  min_var_mensual_pct: number;
  max_var_mensual_pct: number;
}

export interface EstacionalidadMatriz {
  codigo: number;
  indicador: string;
  mes: number;
  promedio_var_mensual_pct: number;
  [columna: string]: number | string | null;
}

export interface Estacionalidad {
  promedio: EstacionalidadPromedio[];
  matriz: EstacionalidadMatriz[];
}

export interface Anomalia {
  codigo: number;
  indicador: string;
  mes: string;
  valor: number;
  media_24m: number;
  desv_std_24m: number;
  puntaje_z: number | null;
  umbral: number;
  ventana_meses: number;
  ventana_desde: string;
  ventana_hasta: string;
  observaciones_ventana: number;
  es_anomalia: boolean | null;
}

export interface Correlacion {
  codigo_tc: number;
  indicador_tc: string;
  codigo_ipc: number;
  indicador_ipc: string;
  rezago_meses: number;
  n_observaciones: number;
  correlacion: number;
}

export interface Meta {
  generado_en: string;
  fuente: string;
  periodo_solicitado: {
    desde: string;
    hasta: string;
  };
  indicadores: Array<{ codigo: number; nombre: string }>;
  conteos: Record<string, number>;
  archivos: Record<string, string>;
  criterios: {
    variaciones: Record<string, string>;
    anomalias: {
      ventana_meses: number;
      umbral: number;
      detalle: string;
    };
    correlaciones: {
      rezagos_meses: number[];
      detalle: string;
    };
  };
}

export interface IndicadorOpcion {
  codigo: number;
  nombre: string;
  etiqueta: string;
  esIpc: boolean;
}

export type Dataset = 'series' | 'variations' | 'anomalies' | 'seasonality' | 'correlations';
