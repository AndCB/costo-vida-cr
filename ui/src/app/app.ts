import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DataService } from './data.service';
import { formatearFechaHora } from './formato';

interface EnlaceNavegacion {
  ruta: string;
  texto: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly datos = inject(DataService);

  protected readonly titulo = 'Costo de vida y tipo de cambio';
  protected readonly enlaces: EnlaceNavegacion[] = [
    { ruta: '/', texto: 'Inicio' },
    { ruta: '/variaciones', texto: 'Variaciones' },
    { ruta: '/estacionalidad', texto: 'Estacionalidad' },
    { ruta: '/anomalias', texto: 'Cambios significativos' },
    { ruta: '/correlacion', texto: 'Correlación' },
    { ruta: '/descarga', texto: 'Descarga' },
  ];

  private readonly meta = toSignal(this.datos.getMeta(), {
    initialValue: null,
  });

  protected readonly actualizado = computed(() => {
    const meta = this.meta();
    return meta ? formatearFechaHora(meta.generado_en) : 'Sin datos disponibles';
  });
}
