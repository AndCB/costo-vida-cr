import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ChartComponent,
  type ApexAxisChartSeries,
  type ApexChart,
  type ApexDataLabels,
  type ApexGrid,
  type ApexLegend,
  type ApexNoData,
  type ApexPlotOptions,
  type ApexTooltip,
  type ApexXAxis,
  type ApexYAxis,
} from 'ng-apexcharts';
import { DataService } from '../data.service';
import { Ficha } from '../ficha/ficha';
import {
  MESES_LARGOS,
  capitalizar,
  formatearNumero,
  formatearPorcentaje,
  listarIndicadores,
  nombreMes,
} from '../formato';
import type { Estacionalidad, EstacionalidadMatriz } from '../models';

const SIN_DATOS: Estacionalidad = { promedio: [], matriz: [] };

@Component({
  selector: 'app-estacionalidad',
  imports: [ChartComponent, Ficha],
  templateUrl: './estacionalidad.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstacionalidadPagina {
  private readonly datos = inject(DataService);

  protected readonly estacionalidad = toSignal(this.datos.getSeasonality(), {
    initialValue: SIN_DATOS,
  });
  protected readonly codigoSeleccionado = signal(0);

  protected readonly promedio = computed(() => this.estacionalidad().promedio);
  protected readonly matriz = computed(() => this.estacionalidad().matriz);

  protected readonly indicadores = computed(() => listarIndicadores(this.promedio()));

  protected readonly codigo = computed(() => {
    const lista = this.indicadores();
    const seleccionado = this.codigoSeleccionado();
    return lista.some((indicador) => indicador.codigo === seleccionado)
      ? seleccionado
      : (lista[0]?.codigo ?? 0);
  });

  protected readonly indicador = computed(
    () => this.indicadores().find((opcion) => opcion.codigo === this.codigo()) ?? null,
  );

  protected readonly promedios = computed(() =>
    this.promedio()
      .filter((fila) => fila.codigo === this.codigo())
      .slice()
      .sort((a, b) => a.mes - b.mes),
  );

  protected readonly filasMatriz = computed(() =>
    this.matriz().filter((fila) => fila.codigo === this.codigo()),
  );

  protected readonly anios = computed(() => {
    const anios = new Set<string>();
    for (const fila of this.filasMatriz()) {
      for (const columna of Object.keys(fila)) {
        if (/^\d{4}$/.test(columna)) {
          anios.add(columna);
        }
      }
    }
    return [...anios].sort();
  });

  protected readonly columnasCalor = computed(() => [...this.anios(), 'Promedio']);

  protected readonly hayDatos = computed(() => this.promedios().length > 0);

  protected readonly filasTablaCalor = computed(() =>
    this.promedios().map((fila) => {
      const matriz = this.filasMatriz().find((registro) => registro.mes === fila.mes);
      return {
        mes: capitalizar(nombreMes(fila.mes)),
        valores: this.columnasCalor().map((columna) =>
          this.valorMatriz(matriz, columna === 'Promedio' ? 'promedio_var_mensual_pct' : columna),
        ),
      };
    }),
  );

  protected readonly perfilSeries = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Variación promedio',
      data: this.promedios().map((fila) => fila.promedio_var_mensual_pct),
    },
  ]);

  protected readonly perfilColores = computed(() =>
    this.promedios().map((fila) => (fila.promedio_var_mensual_pct >= 0 ? '#0f766e' : '#be123c')),
  );

  protected readonly perfilChart: ApexChart = {
    type: 'bar',
    height: 350,
    fontFamily: 'inherit',
    toolbar: { show: false },
    animations: { enabled: false },
  };

  protected readonly perfilPlot: ApexPlotOptions = {
    bar: {
      distributed: true,
      columnWidth: '62%',
      borderRadius: 4,
      borderRadiusApplication: 'end',
    },
  };

  protected readonly perfilX: ApexXAxis = {
    categories: MESES_LARGOS.map((mes) => capitalizar(mes)),
    title: {
      text: 'Mes',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '11px' },
      rotate: 0,
    },
    axisBorder: { color: '#cbd5e1' },
    axisTicks: { color: '#cbd5e1' },
  };

  protected readonly perfilY: ApexYAxis = {
    title: {
      text: 'Variación mensual (%)',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '12px' },
      formatter: (valor: number) => `${formatearNumero(valor, 1)} %`,
    },
  };

  protected readonly perfilTooltip: ApexTooltip = {
    y: {
      formatter: (valor: number) => formatearPorcentaje(valor),
    },
  };

  protected readonly perfilDataLabels: ApexDataLabels = { enabled: false };

  protected readonly perfilGrid: ApexGrid = {
    borderColor: '#e2e8f0',
    strokeDashArray: 4,
  };

  protected readonly sinLeyenda: ApexLegend = { show: false };

  protected readonly noData: ApexNoData = { text: 'Sin datos' };

  protected readonly calorSeries = computed<ApexAxisChartSeries>(() =>
    this.promedios().map((fila) => {
      const matriz = this.filasMatriz().find((registro) => registro.mes === fila.mes);
      const datos = this.anios()
        .map((anio) => ({
          x: anio,
          y: this.valorMatriz(matriz, anio),
        }))
        .filter((punto): punto is { x: string; y: number } => punto.y !== null);

      const promedio = this.valorMatriz(matriz, 'promedio_var_mensual_pct');
      if (promedio !== null) {
        datos.push({ x: 'Promedio', y: promedio });
      }

      return {
        name: capitalizar(MESES_LARGOS[fila.mes - 1] ?? String(fila.mes)),
        data: datos,
      };
    }),
  );

  protected readonly calorChart: ApexChart = {
    type: 'heatmap',
    height: 500,
    fontFamily: 'inherit',
    toolbar: { show: false },
    animations: { enabled: false },
  };

  protected readonly calorPlot: ApexPlotOptions = {
    heatmap: {
      radius: 2,
      enableShades: false,
      shadeIntensity: 0.4,
      colorScale: {
        ranges: [
          { from: -999, to: -2, color: '#f87171', name: 'Menor a -2 %' },
          { from: -2, to: -1, color: '#fca5a5', name: '-2 % a -1 %' },
          { from: -1, to: -0.5, color: '#fecaca', name: '-1 % a -0,5 %' },
          { from: -0.5, to: 0.5, color: '#e2e8f0', name: '-0,5 % a 0,5 %' },
          { from: 0.5, to: 1, color: '#bbf7d0', name: '0,5 % a 1 %' },
          { from: 1, to: 2, color: '#6ee7b7', name: '1 % a 2 %' },
          { from: 2, to: 999, color: '#34d399', name: 'Mayor a 2 %' },
        ],
      },
    },
  };

  protected readonly calorDataLabels: ApexDataLabels = {
    enabled: true,
    style: { fontSize: '10px', colors: ['#0f172a'] },
    formatter: (valor: number) => formatearNumero(valor, 1),
  };

  protected readonly calorX = computed<ApexXAxis>(() => ({
    type: 'category',
    categories: this.columnasCalor(),
    title: {
      text: 'Año',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '11px' },
      rotate: 0,
    },
    axisBorder: { color: '#cbd5e1' },
    axisTicks: { color: '#cbd5e1' },
  }));

  protected readonly calorY: ApexYAxis = {
    title: {
      text: 'Mes',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: { style: { colors: '#64748b', fontSize: '11px' } },
  };

  protected readonly calorTooltip: ApexTooltip = {
    y: {
      formatter: (valor: number) => formatearPorcentaje(valor),
    },
  };

  protected cambiarIndicador(evento: Event): void {
    this.codigoSeleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  protected readonly formatearNumero = formatearNumero;
  protected readonly formatearPorcentaje = formatearPorcentaje;
  protected readonly nombreMes = nombreMes;

  private valorMatriz(fila: EstacionalidadMatriz | undefined, columna: string): number | null {
    const valor = fila?.[columna];
    return typeof valor === 'number' ? valor : null;
  }
}
