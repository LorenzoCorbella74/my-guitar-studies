import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CHORD_NOTE_DEGREE_CYCLE,
  CHORD_NOTE_DEGREE_LABELS,
  ChordNoteDegree,
  FretboardPositionDefinition,
  FretboardPositionNote,
  getChordNoteDegreeColor
} from '../../models/session.model';

@Component({
  selector: 'app-fretboard-position-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @if (isOpen()) {
      <div
        class="modal modal-open"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fretboard-position-modal-title"
        (keydown.escape)="cancel()"
      >
        <div class="modal-box max-w-2xl">
          <h3 id="fretboard-position-modal-title" class="mb-4 text-lg font-bold">
            {{ editingPosition() ? 'Modifica posizione tastiera' : 'Nuova posizione tastiera' }}
          </h3>

          <form (submit)="savePosition($event)">
            <div class="mb-4 grid grid-cols-2 gap-4">
              <label class="form-control">
                <span class="label-text mb-1">Nome posizione</span>
                <input
                  type="text"
                  class="input input-bordered"
                  [(ngModel)]="tempName"
                  name="positionName"
                  placeholder="es. Posizione 3"
                  required
                />
              </label>
              <label class="form-control">
                <span class="label-text mb-1">Tasto iniziale</span>
                <input
                  type="number"
                  class="input input-bordered"
                  [(ngModel)]="tempStartFret"
                  name="startFret"
                  min="1"
                  max="24"
                  required
                />
              </label>
            </div>

            <div class="mb-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Colore delle note">
              @for (degree of degrees; track degree) {
                <button
                  type="button"
                  class="btn btn-sm gap-2"
                  [class.btn-primary]="selectedDegree() === degree"
                  [class.btn-ghost]="selectedDegree() !== degree"
                  [attr.aria-pressed]="selectedDegree() === degree"
                  (click)="selectedDegree.set(degree)"
                >
                  <span
                    class="h-4 w-4 rounded-full border border-black"
                    [style.background-color]="getChordNoteDegreeColor(degree)"
                    aria-hidden="true"
                  ></span>
                  {{ degreeLabels[degree] }}
                </button>
              }
            </div>

            <p class="mb-2 text-center text-xs text-base-content/60">
              Clicca per aggiungere o rimuovere una nota. Alt/Option + click cambia il colore.
            </p>

            <div class="flex justify-center rounded-lg bg-base-200 p-4">
              <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" class="w-full max-w-xl">
                @for (label of stringLabels; track $index; let string = $index) {
                  <text
                    [attr.x]="getStringX(string)"
                    y="20"
                    text-anchor="middle"
                    class="fill-base-content text-sm font-semibold"
                  >{{ label }}</text>
                }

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
                    stroke-width="2"
                  />
                }

                @for (fret of fretsWithoutNut; track fret) {
                  <text
                    [attr.x]="stringStartX - 28"
                    [attr.y]="fretStartY + (fret - 0.5) * fretSpacing"
                    text-anchor="middle"
                    dominant-baseline="middle"
                    class="fill-base-content text-xs"
                  >{{ tempStartFret() + fret - 1 }}</text>
                }

                @for (string of strings; track string) {
                  @for (fret of fretsWithoutNut; track fret) {
                    <g
                      role="button"
                      tabindex="0"
                      class="cursor-pointer"
                      [attr.aria-label]="'Nota corda ' + stringLabels[string] + ', tasto ' + (tempStartFret() + fret - 1)"
                      (click)="handleFretClick($event, string, fret)"
                      (keydown.enter)="toggleNote(string, fret)"
                      (keydown.space)="$event.preventDefault(); toggleNote(string, fret)"
                    >
                      <rect
                        [attr.x]="getStringX(string) - fretSpacing / 2"
                        [attr.y]="fretStartY + (fret - 1) * fretSpacing"
                        [attr.width]="fretSpacing"
                        [attr.height]="fretSpacing"
                        class="fill-transparent hover:fill-primary/10"
                      />
                      @if (findNote(string, fret); as note) {
                        <circle
                          [attr.cx]="getStringX(string)"
                          [attr.cy]="fretStartY + (fret - 0.5) * fretSpacing"
                          [attr.fill]="getChordNoteDegreeColor(note.degree)"
                          r="15"
                          stroke="black"
                          stroke-width="1.5"
                          class="pointer-events-none"
                        />
                      }
                    </g>
                  }
                }
              </svg>
            </div>

            <div class="modal-action items-center">
              <span class="mr-auto text-sm text-base-content/60">{{ tempNotes().length }} note</span>
              <button type="button" class="btn btn-sm" (click)="cancel()">Annulla</button>
              <button type="submit" class="btn btn-primary btn-sm btn-dash" [disabled]="!canSave()">
                {{ editingPosition() ? 'Aggiorna' : 'Aggiungi' }}
              </button>
            </div>
          </form>
        </div>
        <button class="modal-backdrop" type="button" aria-label="Chiudi modale" (click)="cancel()"></button>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
  `
})
export class FretboardPositionModalComponent {
  isOpen = input.required<boolean>();
  editingPosition = input<FretboardPositionDefinition | null>(null);
  save = output<FretboardPositionDefinition>();
  close = output<void>();

  tempName = signal('');
  tempStartFret = signal(1);
  tempNotes = signal<FretboardPositionNote[]>([]);
  selectedDegree = signal<ChordNoteDegree>('default');
  canSave = computed(() => this.tempName().trim().length > 0 && this.tempNotes().length > 0);

  readonly width = 550;
  readonly height = 335;
  readonly stringStartX = 80;
  readonly stringEndX = 480;
  readonly fretStartY = 40;
  readonly fretSpacing = 45;
  readonly stringLabels = ['E', 'A', 'D', 'G', 'B', 'E'];
  readonly strings = [0, 1, 2, 3, 4, 5];
  readonly frets = [0, 1, 2, 3, 4, 5, 6];
  readonly fretsWithoutNut = [1, 2, 3, 4, 5, 6];
  readonly degrees = CHORD_NOTE_DEGREE_CYCLE.filter(
    (degree): degree is ChordNoteDegree => degree !== undefined
  );
  readonly degreeLabels = CHORD_NOTE_DEGREE_LABELS;
  readonly getChordNoteDegreeColor = getChordNoteDegreeColor;

  constructor() {
    effect(() => {
      const position = this.editingPosition();
      if (position) {
        this.tempName.set(position.name);
        this.tempStartFret.set(position.startFret);
        this.tempNotes.set(position.notes.map(note => ({ ...note })));
      } else if (this.isOpen()) {
        this.resetForm();
      }
    });
  }

  getStringX(stringIndex: number): number {
    return this.stringStartX + stringIndex * 80;
  }

  findNote(stringIndex: number, fret: number): FretboardPositionNote | undefined {
    return this.tempNotes().find(note => note.string === stringIndex && note.fret === fret);
  }

  handleFretClick(event: MouseEvent, stringIndex: number, fret: number): void {
    const note = this.findNote(stringIndex, fret);
    if (event.altKey && note) {
      this.cycleNoteDegree(stringIndex, fret);
      return;
    }
    this.toggleNote(stringIndex, fret);
  }

  toggleNote(stringIndex: number, fret: number): void {
    const existing = this.findNote(stringIndex, fret);
    this.tempNotes.update(notes =>
      existing
        ? notes.filter(note => note.string !== stringIndex || note.fret !== fret)
        : [...notes, { string: stringIndex, fret, degree: this.selectedDegree() }]
    );
  }

  cycleNoteDegree(stringIndex: number, fret: number): void {
    this.tempNotes.update(notes =>
      notes.map(note => {
        if (note.string !== stringIndex || note.fret !== fret) return note;
        const nextIndex = (this.degrees.indexOf(note.degree) + 1) % this.degrees.length;
        return { ...note, degree: this.degrees[nextIndex] };
      })
    );
  }

  savePosition(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    this.save.emit({
      name: this.tempName().trim(),
      startFret: this.tempStartFret(),
      notes: this.tempNotes().map(note => ({ ...note }))
    });
    this.resetForm();
  }

  cancel(): void {
    this.resetForm();
    this.close.emit();
  }

  private resetForm(): void {
    this.tempName.set('');
    this.tempStartFret.set(1);
    this.tempNotes.set([]);
    this.selectedDegree.set('default');
  }
}
