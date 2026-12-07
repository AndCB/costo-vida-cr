import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Inicio | Costo de vida y tipo de cambio',
    loadComponent: () => import('./dashboard/dashboard').then((modulo) => modulo.Dashboard),
  },
  {
    path: 'variaciones',
    title: 'Variaciones | Costo de vida y tipo de cambio',
    loadComponent: () => import('./variaciones/variaciones').then((modulo) => modulo.Variaciones),
  },
  {
    path: 'estacionalidad',
    title: 'Estacionalidad | Costo de vida y tipo de cambio',
    loadComponent: () =>
      import('./estacionalidad/estacionalidad').then((modulo) => modulo.EstacionalidadPagina),
  },
  {
    path: 'anomalias',
    title: 'Cambios significativos | Costo de vida y tipo de cambio',
    loadComponent: () => import('./anomalias/anomalias').then((modulo) => modulo.Anomalias),
  },
  {
    path: 'correlacion',
    title: 'Correlación | Costo de vida y tipo de cambio',
    loadComponent: () => import('./correlacion/correlacion').then((modulo) => modulo.Correlacion),
  },
  {
    path: 'descarga',
    title: 'Descarga | Costo de vida y tipo de cambio',
    loadComponent: () => import('./descarga/descarga').then((modulo) => modulo.Descarga),
  },
  { path: '**', redirectTo: '' },
];
