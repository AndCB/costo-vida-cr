import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DataService } from '../data.service';
import { Ficha } from '../ficha/ficha';
import {
  fechaParaArchivo,
  formatearNumero,
  listarIndicadores,
  slug,
  descargarCsv,
} from '../formato';
import type {
  Anomalia,
  Correlacion,
  Dataset,
  Estacionalidad,
  SerieMensual,
  VariacionMensual,
} from '../models';

interface OpcionDataset {
  valor: Dataset;
  etiqueta: string;
  detalle: string;
}

const SIN_ESTACIONALIDAD: Estacionalidad = { promedio: [], matriz: [] };

@Component({
  selector: 'app-descarga',
  imports: [Ficha],
  templateUrl: './descarga.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Descarga {
  private readonly datos = inject(DataService);

  protected readonly series = toSignal(this.datos.getSeries(), {
    initialValue: [] as SerieMensual[],
  });
  protected readonly variaciones = toSignal(this.datos.getVariations(), {
    initialValue: [] as VariacionMensual[],
  });
  protected readonly estacionalidad = toSignal(this.datos.getSeasonality(), {
    initialValue: SIN_ESTACIONALIDAD,
  });
  protected readonly anomalias = toSignal(this.datos.getAnomalies(), {
    initialValue: [] as Anomalia[],
  });
  protected readonly correlaciones = toSignal(this.datos.getCorrelations(), {
    initialValue: [] as Correlacion[],
  });

  protected readonly dataset = signal<Dataset>('series');
  protected readonly codigoSeleccionado = signal(0);

  protected readonly opcionesDataset: OpcionDataset[] = [
    {
      valor: 'series',
      etiqueta: 'Serie mensual',
      detalle: 'Valor promedio de cada mes.',
    },
    {
      valor: 'variations',
      etiqueta: 'Variaciones',
      detalle: 'Variación mensual e interanual.',
    },
    {
      valor: 'seasonality',
      etiqueta: 'Estacionalidad promedio',
      detalle: 'Promedio por mes del año.',
    },
    {
      valor: 'anomalies',
      etiqueta: 'Cambios significativos',
      detalle: 'Puntajes z y meses marcados.',
    },
    {
      valor: 'correlations',
      etiqueta: 'Correlaciones',
      detalle: 'Tipo de cambio e IPC por rezago.',
    },
  ];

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

  protected readonly opcionActual = computed(
    () =>
      this.opcionesDataset.find((opcion) => opcion.valor === this.dataset()) ??
      this.opcionesDataset[0],
  );

  protected readonly requiereIndicador = computed(() => this.dataset() !== 'correlations');

  protected readonly filas = computed<Record<string, unknown>[]>(() => {
    const codigo = this.codigo();
    let filas: object[];

    switch (this.dataset()) {
      case 'variations':
        filas = this.variaciones().filter((fila) => fila.codigo === codigo);
        break;
      case 'seasonality':
        filas = this.estacionalidad().promedio.filter((fila) => fila.codigo === codigo);
        break;
      case 'anomalies':
        filas = this.anomalias().filter((fila) => fila.codigo === codigo);
        break;
      case 'correlations':
        filas = this.correlaciones();
        break;
      case 'series':
      default:
        filas = this.series().filter((fila) => fila.codigo === codigo);
        break;
    }

    return filas.map((fila) => ({ ...fila }) as Record<string, unknown>);
  });

  protected readonly columnas = computed(() => Object.keys(this.filas()[0] ?? {}));

  protected readonly vistaPrevia = computed(() => this.filas().slice(0, 5));

  protected readonly nombreArchivo = computed(() => {
    const etiqueta =
      this.dataset() === 'correlations' ? 'correlaciones' : (this.indicador()?.etiqueta ?? 'datos');
    return `costo-vida-cr-${slug(etiqueta)}-${fechaParaArchivo()}.csv`;
  });

  protected cambiarDataset(evento: Event): void {
    this.dataset.set((evento.target as HTMLSelectElement).value as Dataset);
  }

  protected cambiarIndicador(evento: Event): void {
    this.codigoSeleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  protected descargar(): void {
    if (this.filas().length === 0) {
      return;
    }
    descargarCsv(this.nombreArchivo(), this.filas());
  }

  protected valorVista(valor: unknown): string {
    if (valor === null || valor === undefined) {
      return '';
    }
    if (typeof valor === 'number') {
      return formatearNumero(valor, 4);
    }
    return String(valor);
  }
}
