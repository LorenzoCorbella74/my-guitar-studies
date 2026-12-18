import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { FretboardPositionDefinition } from '../../models/session.model';
import { FretboardPositionModalComponent } from './fretboard-position-modal.component';

describe('FretboardPositionModalComponent', () => {
  it('creates a position with independently colored notes', async () => {
    await TestBed.configureTestingModule({
      imports: [FretboardPositionModalComponent]
    }).compileComponents();
    const fixture: ComponentFixture<FretboardPositionModalComponent> =
      TestBed.createComponent(FretboardPositionModalComponent);
    fixture.componentRef.setInput('isOpen', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const saved: FretboardPositionDefinition[] = [];
    component.save.subscribe(position => saved.push(position));
    component.tempName.set('Posizione 3');
    component.toggleNote(2, 1);
    component.cycleNoteDegree(2, 1);
    component.toggleNote(4, 3);

    component.savePosition({ preventDefault: vi.fn() } as unknown as Event);

    expect(saved).toEqual([
      {
        name: 'Posizione 3',
        startFret: 1,
        notes: [
          { string: 2, fret: 1, degree: 'root' },
          { string: 4, fret: 3, degree: 'default' }
        ]
      }
    ]);
  });
});
