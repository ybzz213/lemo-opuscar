export type Word = { text: string; start: number; end: number; adlib?: boolean; interpolated?: boolean };
export type Line = { id: string; text: string; section?: string | null; start: number; end: number; words: Word[]; locked?: boolean };
export type Beats = {
  bpm: number; beats: number[]; beatStrength: number[]; downbeats: number[]; onsets: number[];
  fps: number; energy: number[]; bass: number[];
};
export type Illustration = { id: string; file: string; at: number; until: number | null };
export type VideoProps = {
  title: string; width: number; height: number; fps: number; theme: string;
  audio: string | null; duration: number; captions: Line[]; captionSource: string;
  beats: Beats | null; illustrations: Illustration[];
};
