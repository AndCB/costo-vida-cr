import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, shareReplay } from 'rxjs';
import type {
  Anomalia,
  Correlacion,
  Estacionalidad,
  Meta,
  SerieMensual,
  VariacionMensual,
} from './models';

const RUTA_DATOS = 'assets/data';

const SIN_ESTACIONALIDAD: Estacionalidad = { promedio: [], matriz: [] };

@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Observable<unknown>>();

  fetchJson<T>(archivo: string): Observable<T> {
    const ruta = `${RUTA_DATOS}/${archivo}`;
    let peticion = this.cache.get(ruta) as Observable<T> | undefined;
    if (!peticion) {
      peticion = this.http.get<T>(ruta).pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.cache.set(ruta, peticion);
    }
    return peticion;
  }

  getSeries(): Observable<SerieMensual[]> {
    return this.leer('series.json', []);
  }

  getVariations(): Observable<VariacionMensual[]> {
    return this.leer('variations.json', []);
  }

  getSeasonality(): Observable<Estacionalidad> {
    return this.leer('seasonality.json', SIN_ESTACIONALIDAD);
  }

  getAnomalies(): Observable<Anomalia[]> {
    return this.leer('anomalies.json', []);
  }

  getCorrelations(): Observable<Correlacion[]> {
    return this.leer('correlations.json', []);
  }

  getMeta(): Observable<Meta | null> {
    return this.leer('meta.json', null);
  }

  private leer<T>(archivo: string, respaldo: T): Observable<T> {
    return this.fetchJson<T>(archivo).pipe(
      catchError((error: unknown) => {
        console.warn(`No se pudo cargar ${archivo}; se muestran datos vacíos.`, error);
        return of(respaldo);
      }),
    );
  }
}
