import type { LucideIcon } from 'lucide-react';
import { Box, Heart, Pencil } from 'lucide-react';

export type WriteMode = 'diary' | 'message' | 'capsule';
export type WriteTone = 'violet' | 'pink' | 'blue';

export type WriteOption = {
  key: WriteMode;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: WriteTone;
  headingColor: string;
  accentGradient: string;
};

export const writeOptions: WriteOption[] = [
  {
    key: 'diary',
    title: '기록 남기기',
    description: '자유롭게 일상을 기록해 보세요.',
    icon: Pencil,
    tone: 'violet',
    headingColor: '#6d3ccf',
    accentGradient: 'linear-gradient(90deg, #dcc0ff 0%, #ba7df6 100%)',
  },
  {
    key: 'message',
    title: '마음 전하기',
    description: '소중한 사람에게 따뜻한 마음을 전해 보세요.',
    icon: Heart,
    tone: 'pink',
    headingColor: '#d63f8c',
    accentGradient: 'linear-gradient(90deg, #ffd0e6 0%, #f472b6 100%)',
  },
  {
    key: 'capsule',
    title: '타임캡슐',
    description: '미래의 나 또는 소중한 사람에게 메시지를 남겨 보세요.',
    icon: Box,
    tone: 'blue',
    headingColor: '#2563eb',
    accentGradient: 'linear-gradient(90deg, #bfdbfe 0%, #60a5fa 100%)',
  },
];

export const writeOptionMap = Object.fromEntries(
  writeOptions.map((option) => [option.key, option]),
) as Record<WriteMode, WriteOption>;
