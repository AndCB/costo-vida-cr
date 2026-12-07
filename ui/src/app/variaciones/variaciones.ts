import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DataService } from '../data.service';
import { Ficha } from '../ficha/ficha';
import { formatearMes, formatearPorcentaje, formatearValor, listarIndicadores } from '../formato';
import type { SerieMensual, VariacionMensual } from '../models';

@Component({
  selector: 'app-variaciones',
  imports: [Ficha],
  templateUrl: './variaciones.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Variaciones {
  private readonly datos = inject(DataService);

  protected readonly series = toSignal(this.datos.getSeries(), {
    initialValue: [] as SerieMensual[],
  });
  protected readonly variaciones = toSignal(this.datos.getVariations(), {
    initialValue: [] as VariacionMensual[],
  });
  protected readonly codigoSeleccionado = signal(0);

  protected readonly indicadores = computed(() => listarIndicadores(this.variaciones()));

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
    this.variaciones()
      .filter((fila) => fila.codigo === this.codigo())
      .slice()
      .sort((a, b) => a.mes.localeCompare(b.mes)),
  );

  protected readonly recientes = computed(() => this.filas().slice(-12).reverse());

  protected readonly ultimo = computed(() => this.filas().at(-1) ?? null);

  protected readonly serieIndicador = computed(() =>
    this.series()
      .filter((fila) => fila.codigo === this.codigo())
      .slice()
      .sort((a, b) => a.mes.localeCompare(b.mes)),
  );

  protected readonly anioBase = computed(() => {
    const anio = Number(this.ultimo()?.mes.slice(0, 4));
    return Number.isFinite(anio) && anio > 1 ? anio - 1 : null;
  });

  protected readonly variacionAnioAnio = computed(() => {
    const serie = this.serieIndicador();
    const ultimo = serie.at(-1);
    if (!ultimo) {
      return null;
    }
    const anio = Number(ultimo.mes.slice(0, 4));
    if (!Number.isFinite(anio) || anio <= 1) {
      return null;
    }
    const base = serie.find((fila) => fila.mes === `${anio - 1}-12-01`);
    if (!base || base.valor === 0) {
      return null;
    }
    return (ultimo.valor / base.valor - 1) * 100;
  });

  protected cambiarIndicador(evento: Event): void {
    this.codigoSeleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  protected readonly formatearMes = formatearMes;
  protected readonly formatearPorcentaje = formatearPorcentaje;
  protected readonly formatearValor = formatearValor;
}
