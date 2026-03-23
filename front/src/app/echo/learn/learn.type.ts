export type SentenceStatus = 'idle' | 'recording' | 'recorded' | 'playing';

export interface Sentence {
  text: string;
  status: SentenceStatus;
  audioUrl?: string;
}

export interface SentenceSection {
  title: string;
  description: string;
  sentences: Sentence[];
}
