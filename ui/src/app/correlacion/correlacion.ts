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
import { etiquetaIndicador, formatearNumero, fuerzaCorrelacion } from '../formato';
import type { Correlacion as CorrelacionDato } from '../models';

@Component({
  selector: 'app-correlacion',
  imports: [ChartComponent, Ficha],
  templateUrl: './correlacion.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Correlacion {
  private readonly datos = inject(DataService);

  protected readonly correlaciones = toSignal(this.datos.getCorrelations(), {
    initialValue: [] as CorrelacionDato[],
  });
  protected readonly codigoSeleccionado = signal(0);

  protected readonly pares = computed(() => {
    const vistos = new Map<number, { codigo: number; etiqueta: string; indicadorIpc: string }>();
    for (const fila of this.correlaciones()) {
      if (!vistos.has(fila.codigo_tc)) {
        vistos.set(fila.codigo_tc, {
          codigo: fila.codigo_tc,
          etiqueta: etiquetaIndicador(fila.codigo_tc, fila.indicador_tc),
          indicadorIpc: fila.indicador_ipc,
        });
      }
    }
    return [...vistos.values()].sort((a, b) => a.codigo - b.codigo);
  });

  protected readonly codigo = computed(() => {
    const lista = this.pares();
    const seleccionado = this.codigoSeleccionado();
    return lista.some((par) => par.codigo === seleccionado)
      ? seleccionado
      : (lista[0]?.codigo ?? 0);
  });

  protected readonly par = computed(
    () => this.pares().find((opcion) => opcion.codigo === this.codigo()) ?? null,
  );

  protected readonly filas = computed(() =>
    this.correlaciones()
      .filter((fila) => fila.codigo_tc === this.codigo())
      .slice()
      .sort((a, b) => a.rezago_meses - b.rezago_meses),
  );

  protected readonly hayDatos = computed(() => this.filas().length > 0);

  protected readonly rezagoMasFuerte = computed(
    () =>
      this.filas()
        .slice()
        .sort((a, b) => Math.abs(b.correlacion) - Math.abs(a.correlacion))[0] ?? null,
  );

  protected readonly serieGrafica = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Correlación',
      data: this.filas().map((fila) => fila.correlacion),
    },
  ]);

  protected readonly chart: ApexChart = {
    type: 'bar',
    height: 360,
    fontFamily: 'inherit',
    toolbar: { show: false },
    animations: { enabled: false },
  };

  protected readonly plotOptions: ApexPlotOptions = {
    bar: {
      distributed: true,
      columnWidth: '55%',
      borderRadius: 4,
      borderRadiusApplication: 'end',
    },
  };

  protected readonly coloresBarras = computed(() =>
    this.filas().map((fila) => (fila.correlacion >= 0 ? '#0c5c4b' : '#a3342a')),
  );

  protected readonly sinLeyenda: ApexLegend = { show: false };

  protected readonly opcionesX = computed<ApexXAxis>(() => ({
    categories: this.filas().map((fila) => String(fila.rezago_meses)),
    title: {
      text: 'Rezago (meses)',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '12px' },
      formatter: (valor: string) => `${valor} meses`,
    },
    axisBorder: { color: '#cbd5e1' },
    axisTicks: { color: '#cbd5e1' },
  }));

  protected readonly opcionesY: ApexYAxis = {
    min: -1,
    max: 1,
    title: {
      text: 'Coeficiente de correlación',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '12px' },
      formatter: (valor: number) => formatearNumero(valor, 1),
    },
  };

  protected readonly tooltip: ApexTooltip = {
    y: {
      formatter: (valor: number) => formatearNumero(valor, 2),
    },
  };

  protected readonly dataLabels: ApexDataLabels = { enabled: false };

  protected readonly grid: ApexGrid = {
    borderColor: '#e2e8f0',
    strokeDashArray: 4,
  };

  protected readonly colors = ['#0f766e'];

  protected readonly noData: ApexNoData = { text: 'Sin datos' };

  protected cambiarIndicador(evento: Event): void {
    this.codigoSeleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  protected readonly formatearNumero = formatearNumero;
  protected readonly fuerzaCorrelacion = fuerzaCorrelacion;
}
