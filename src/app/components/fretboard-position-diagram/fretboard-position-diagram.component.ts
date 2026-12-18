import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FretboardPositionDefinition, getChordNoteDegreeColor } from '../../models/session.model';
import { LucidePencil, LucideTrash2 } from '@lucide/angular';

@Component({
  selector: 'app-fretboard-position-diagram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucidePencil, LucideTrash2],
  template: `
    <div class="flex flex-col items-center rounded-lg border border-base-300 bg-base-100 p-1 hover:shadow-md transition-shadow">
      <h4 class="mb-2 text-lg font-semibold">{{ position().name || 'Senza titolo' }}</h4>

      <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" class="w-32">
        <text x="4" [attr.y]="fretStartY + fretSpacing / 2" class="fill-base-content text-xs">
          {{ position().startFret }}fr
        </text>

        @for (fret of frets; track fret) {
          <line
            [attr.x1]="stringStartX"
            [attr.y1]="fretStartY + fret * fretSpacing"
            [attr.x2]="stringEndX"
            [attr.y2]="fretStartY + fret * fretSpacing"
            class="stroke-base-content"
            [attr.stroke-width]="fret === 0 ? 3 : 1"
          />
        }

        @for (string of strings; track string) {
          <line
            [attr.x1]="getStringX(string)"
            [attr.y1]="fretStartY"
            [attr.x2]="getStringX(string)"
            [attr.y2]="fretStartY + 6 * fretSpacing"
            class="stroke-base-content"
            stroke-width="1"
          />
        }

        @for (note of position().notes; track note.string + '-' + note.fret) {
          <circle
            [attr.cx]="getStringX(note.string)"
            [attr.cy]="fretStartY + (note.fret - 0.5) * fretSpacing"
            [attr.fill]="getChordNoteDegreeColor(note.degree)"
            r="7"
            stroke="black"
            stroke-width="1"
          />
        }
      </svg>

      <div class="mt-2 flex gap-2">
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          (click)="edit.emit()"
          aria-label="Modifica posizione tastiera"
        >
          <svg lucidePencil class="h-3 w-3"></svg>
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square text-error"
          (click)="deletePosition.emit()"
          aria-label="Elimina posizione tastiera"
        >
          <svg lucideTrash2 class="h-3 w-3"></svg>
        </button>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
  `
})
export class FretboardPositionDiagramComponent {
  position = input.required<FretboardPositionDefinition>();
  edit = output<void>();
  deletePosition = output<void>();

  readonly width = 140;
  readonly height = 160;
  readonly stringStartX = 30;
  readonly stringEndX = 110;
  readonly fretStartY = 15;
  readonly fretSpacing = 24;
  readonly strings = [0, 1, 2, 3, 4, 5];
  readonly frets = [0, 1, 2, 3, 4, 5, 6];
  readonly getChordNoteDegreeColor = getChordNoteDegreeColor;

  getStringX(stringIndex: number): number {
    return this.stringStartX + stringIndex * 16;
  }
}
