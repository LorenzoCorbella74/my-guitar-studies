import { Note } from 'tonal';

// Labels indexed by semitones from the tonic
const INTERVAL_LABELS = ['1', 'b9', '9', '3m', '3M', '4', '#4', '5', '#5', '6', 'b7', '7M'];

/** Interval label between two notes, ignoring octaves (e.g. 'A' -> 'C#' is '3M'). */
export function getIntervalLabel(tonic: string, note: string): string | null {
  // Note.midi() returns null for notes without an octave, chroma works for both
  const semitones = (Note.chroma(note) - Note.chroma(tonic) + 12) % 12;
  return INTERVAL_LABELS[semitones] ?? null;
}
