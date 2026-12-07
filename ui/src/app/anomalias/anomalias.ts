import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DataService } from '../data.service';
import { Ficha } from '../ficha/ficha';
import { formatearMes, formatearNumero, formatearPorcentaje, listarIndicadores } from '../formato';
import type { Anomalia } from '../models';

const CRITERIO_PREDETERMINADO =
  'puntaje z contra la media y la desviación típica muestral de los meses calendario dentro de la ventana; se marca si |z| supera el umbral';

@Component({
  selector: 'app-anomalias',
  imports: [Ficha],
  templateUrl: './anomalias.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Anomalias {
  private readonly datos = inject(DataService);

  protected readonly anomalias = toSignal(this.datos.getAnomalies(), {
    initialValue: [] as Anomalia[],
  });
  protected readonly meta = toSignal(this.datos.getMeta(), {
    initialValue: null,
  });
  protected readonly codigoSeleccionado = signal(0);

  protected readonly indicadores = computed(() => listarIndicadores(this.anomalias()));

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

  protected readonly filas = computed(() =>
    this.anomalias()
      .filter((fila) => fila.codigo === this.codigo())
      .slice()
      .sort((a, b) => b.mes.localeCompare(a.mes)),
  );

  protected readonly marcadas = computed(() =>
    this.filas().filter((fila) => fila.es_anomalia === true),
  );

  protected readonly total = computed(() => this.filas().length);

  protected readonly evaluadas = computed(
    () => this.filas().filter((fila) => fila.es_anomalia !== null).length,
  );

  protected readonly sinEvaluar = computed(() => this.total() - this.evaluadas());

  protected readonly umbral = computed(
    () => this.meta()?.criterios.anomalias.umbral ?? this.filas()[0]?.umbral ?? 2,
  );

  protected readonly ventana = computed(
    () => this.meta()?.criterios.anomalias.ventana_meses ?? this.filas()[0]?.ventana_meses ?? 24,
  );

  protected readonly criterio = computed(
    () => this.meta()?.criterios.anomalias.detalle ?? CRITERIO_PREDETERMINADO,
  );

  protected cambiarIndicador(evento: Event): void {
    this.codigoSeleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  protected readonly formatearMes = formatearMes;
  protected readonly formatearNumero = formatearNumero;
  protected readonly formatearPorcentaje = formatearPorcentaje;
}
