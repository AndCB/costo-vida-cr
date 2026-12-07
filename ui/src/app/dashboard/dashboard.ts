import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ChartComponent,
  type ApexAxisChartSeries,
  type ApexChart,
  type ApexDataLabels,
  type ApexGrid,
  type ApexMarkers,
  type ApexNoData,
  type ApexStroke,
  type ApexTooltip,
  type ApexXAxis,
  type ApexYAxis,
} from 'ng-apexcharts';
import { DataService } from '../data.service';
import { Ficha } from '../ficha/ficha';
import {
  formatearMes,
  formatearMesDesdeMs,
  formatearNumero,
  formatearPorcentaje,
  formatearValor,
  listarIndicadores,
  unidadIndicador,
} from '../formato';
import type { SerieMensual } from '../models';

@Component({
  selector: 'app-dashboard',
  imports: [ChartComponent, Ficha],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly datos = inject(DataService);

  protected readonly series = toSignal(this.datos.getSeries(), {
    initialValue: [] as SerieMensual[],
  });
  protected readonly codigoSeleccionado = signal(0);
  protected readonly desde = signal('');
  protected readonly hasta = signal('');

  protected readonly indicadores = computed(() => listarIndicadores(this.series()));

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

  protected readonly datosIndicador = computed(() =>
    this.series()
      .filter((fila) => fila.codigo === this.codigo())
      .slice()
      .sort((a, b) => a.mes.localeCompare(b.mes)),
  );

  protected readonly rango = computed(() => ({
    min: this.datosIndicador()[0]?.mes ?? '',
    max: this.datosIndicador().at(-1)?.mes ?? '',
  }));

  protected readonly filtrados = computed(() => {
    const desde = this.desde() || this.rango().min.slice(0, 7);
    const hasta = this.hasta() || this.rango().max.slice(0, 7);
    return this.datosIndicador().filter((fila) => {
      const mes = fila.mes.slice(0, 7);
      return mes >= desde && mes <= hasta;
    });
  });

  protected readonly ultimo = computed(() => this.datosIndicador().at(-1) ?? null);

  protected readonly variacionMensual = computed(() => {
    const ultimo = this.ultimo();
    const anterior = this.datosIndicador().at(-2);
    if (!ultimo || !anterior || anterior.valor === 0) {
      return null;
    }
    return (ultimo.valor / anterior.valor - 1) * 100;
  });

  protected readonly maximo = computed(() =>
    this.filtrados().reduce<SerieMensual | null>(
      (mayor, fila) => (!mayor || fila.valor > mayor.valor ? fila : mayor),
      null,
    ),
  );

  protected readonly minimo = computed(() =>
    this.filtrados().reduce<SerieMensual | null>(
      (menor, fila) => (!menor || fila.valor < menor.valor ? fila : menor),
      null,
    ),
  );

  protected readonly serieGrafica = computed<ApexAxisChartSeries>(() => {
    const indicador = this.indicador();
    return [
      {
        name: indicador?.etiqueta ?? 'Serie',
        data: this.filtrados().map((fila) => ({
          x: Date.parse(`${fila.mes}T00:00:00Z`),
          y: fila.valor,
        })),
      },
    ];
  });

  protected readonly chart: ApexChart = {
    type: 'line',
    height: 390,
    fontFamily: 'inherit',
    toolbar: { show: true },
    zoom: { enabled: true },
    animations: { enabled: false },
  };

  protected readonly stroke: ApexStroke = {
    curve: 'smooth',
    width: 2.5,
  };

  protected readonly markers: ApexMarkers = {
    size: 0,
    hover: { size: 5 },
  };

  protected readonly grid: ApexGrid = {
    borderColor: '#e2e8f0',
    strokeDashArray: 4,
  };

  protected readonly dataLabels: ApexDataLabels = { enabled: false };

  protected readonly colors = ['#0f766e'];

  protected readonly noData: ApexNoData = { text: 'Sin datos' };

  protected readonly opcionesX = computed<ApexXAxis>(() => ({
    type: 'datetime',
    title: {
      text: 'Fecha',
      style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
    },
    labels: {
      style: { colors: '#64748b', fontSize: '12px' },
      formatter: (valor: string, timestamp?: number) =>
        formatearMesDesdeMs(timestamp ?? Number(valor)),
    },
    axisBorder: { color: '#cbd5e1' },
    axisTicks: { color: '#cbd5e1' },
  }));

  protected readonly opcionesY = computed<ApexYAxis>(() => {
    const indicador = this.indicador();
    return {
      title: {
        text: `Valor (${unidadIndicador(indicador?.codigo ?? 0, indicador?.nombre)})`,
        style: { fontSize: '13px', fontWeight: 600, color: '#475569' },
      },
      labels: {
        style: { colors: '#64748b', fontSize: '12px' },
        formatter: (valor: number) => formatearNumero(valor, indicador?.esIpc ? 1 : 0),
      },
    };
  });

  protected readonly opcionesTooltip = computed<ApexTooltip>(() => {
    const indicador = this.indicador();
    return {
      x: {
        formatter: (valor: number) => formatearMesDesdeMs(Number(valor)),
      },
      y: {
        formatter: (valor: number) =>
          formatearValor(valor, indicador?.codigo ?? 0, indicador?.nombre),
      },
    };
  });

  protected cambiarIndicador(evento: Event): void {
    const valor = Number((evento.target as HTMLSelectElement).value);
    this.codigoSeleccionado.set(valor);
    this.desde.set('');
    this.hasta.set('');
  }

  protected cambiarDesde(evento: Event): void {
    this.desde.set((evento.target as HTMLInputElement).value);
  }

  protected cambiarHasta(evento: Event): void {
    this.hasta.set((evento.target as HTMLInputElement).value);
  }

  protected limpiarRango(): void {
    this.desde.set('');
    this.hasta.set('');
  }

  protected readonly formatearMes = formatearMes;
  protected readonly formatearPorcentaje = formatearPorcentaje;
  protected readonly formatearValor = formatearValor;
}
