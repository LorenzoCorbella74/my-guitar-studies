import { describe, expect, it } from 'vitest';
import { getIntervalLabel } from './interval-label';

describe('getIntervalLabel', () => {
  it('labels every semitone from the tonic, wrapping past the octave', () => {
    const notes = ['A', 'Bb', 'B', 'C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab'];

    expect(notes.map((note) => getIntervalLabel('A', note))).toEqual([
      '1', 'b9', '9', '3m', '3M', '4', '#4', '5', '#5', '6', 'b7', '7M',
    ]);
  });
});
