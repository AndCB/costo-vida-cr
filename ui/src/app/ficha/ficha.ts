import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  input,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-ficha',
  templateUrl: './ficha.html',
  styleUrl: './ficha.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ficha implements OnDestroy {
  private static contador = 0;

  readonly titulo = input.required<string>();
  readonly variante = input<'explicacion' | 'datos'>('explicacion');

  protected readonly tituloId = `ficha-titulo-${(Ficha.contador += 1)}`;

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected abrir(): void {
    const dialogo = this.dialogo().nativeElement;
    if (!dialogo.open) {
      dialogo.showModal();
    }
    this.bloquearDesplazamiento(true);
  }

  protected cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  protected alCerrar(): void {
    this.bloquearDesplazamiento(false);
  }

  protected alClicDialogo(evento: MouseEvent): void {
    if (evento.target === this.dialogo().nativeElement) {
      this.cerrar();
    }
  }

  ngOnDestroy(): void {
    this.bloquearDesplazamiento(false);
  }

  private bloquearDesplazamiento(activo: boolean): void {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.classList.toggle('ficha-abierta', activo);
  }
}
