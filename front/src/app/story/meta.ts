import type { ContentType, ContentVisibility } from '@/types/content';

export type StoryTypeTone = 'violet' | 'pink' | 'blue' | 'coral' | 'gray';

export const storyTypeMeta: Record<ContentType, { label: string; tone: StoryTypeTone }> = {
  RECORD: { label: '기록', tone: 'violet' },
  MESSAGE: { label: '마음 전하기', tone: 'pink' },
  CAPSULE: { label: '타임캡슐', tone: 'blue' },
  NFT: { label: '가치증표 (NFT)', tone: 'coral' },
};

export const storyVisibilityLabelMap: Record<ContentVisibility, string> = {
  PUBLIC: '전체공개',
  PRIVATE: '비공개',
  RELATIONSHIP: '모임공개',
  SPECIFIC: '일부공개',
};
