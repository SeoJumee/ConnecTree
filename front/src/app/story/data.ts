export type StoryTagTone = 'violet' | 'pink' | 'blue' | 'coral' | 'gray';

export type StoryItem = {
  id: number;
  author: string;
  role: string;
  category: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  isFavorite: boolean;
  hasImage: boolean;
  imageUrl?: string;
  visibility: '공개 설정' | '비공개';
  voiceLabel: string;
  tags: Array<{ label: string; tone: StoryTagTone }>;
};

export const storyItems: StoryItem[] = [
  {
    id: 1,
    author: '홍길동',
    role: '가족',
    category: '기록 & 일기',
    title: '제주도 푸른 밤의 가족 여행',
    excerpt:
      '성산일출봉에서 본 일출은 평생 잊지 못할 것 같아. 아이들이 좋아하는 모습을 보니 이 하루를 오래 남겨두고 싶다는 생각이 들었다.',
    content:
      '성산일출봉에서 본 일출은 평생 잊지 못할 것 같아. 아이들이 좋아하는 모습을 보니 이 하루를 오래 남겨두고 싶다는 생각이 들었다. 해가 뜨는 순간 모두 말이 없어졌고, 그 조용한 감탄이 오히려 더 또렷하게 기억에 남았다. 숙소로 돌아오는 길에 서로 손을 꼭 잡고 오늘을 다시 이야기했는데, 그 대화까지도 하나의 여행처럼 느껴졌다.',
    date: '2026.03.04.',
    isFavorite: true,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1068/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '기록 & 일기', tone: 'violet' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 2,
    author: '홍길동',
    role: '가족',
    category: '기록 & 일기',
    title: '비 오는 날 베란다에서 나눈 짧은 대화',
    excerpt:
      '창문에 떨어지는 빗소리를 들으며 따뜻한 차를 마셨다. 평소보다 짧은 대화였지만 오히려 더 오래 남는 저녁이었다.',
    content:
      '창문에 떨어지는 빗소리를 들으며 따뜻한 차를 마셨다. 평소보다 짧은 대화였지만 오히려 더 오래 남는 저녁이었다. 오늘은 특별한 계획도 없었고 거창한 사건도 없었지만, 그런 날에야말로 서로의 마음이 더 잘 들리는 것 같았다. 베란다에 나란히 서서 비 냄새를 맡던 순간이 이상할 만큼 평온해서 이 장면을 꼭 기록해 두고 싶었다.',
    date: '2026.03.10.',
    isFavorite: false,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1074/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '기록 & 일기', tone: 'violet' },
      { label: '일상', tone: 'blue' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 3,
    author: '홍길동',
    role: '가족',
    category: '마음 메시지',
    title: '아버지 생신날 함께 본 오래된 사진첩',
    excerpt:
      '사진 속 젊은 아버지의 표정이 낯설면서도 반가웠다. 한 장 한 장 넘길수록 지금의 우리가 어디서 왔는지 조금 더 알게 됐다.',
    content:
      '사진 속 젊은 아버지의 표정이 낯설면서도 반가웠다. 한 장 한 장 넘길수록 지금의 우리가 어디서 왔는지 조금 더 알게 됐다. 생신상을 정리한 뒤 거실에 둘러앉아 사진첩을 펼쳤는데, 그 안에는 설명이 없어도 알아볼 수 있는 웃음과 습관이 그대로 남아 있었다. 오늘은 축하를 전하는 날이기도 했지만, 동시에 우리 가족의 시간을 다시 배우는 날이기도 했다.',
    date: '2026.03.12.',
    isFavorite: true,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1025/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '마음 메시지', tone: 'pink' },
      { label: '추억', tone: 'coral' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 4,
    author: '홍길동',
    role: '가족',
    category: '타임캡슐',
    title: '아이의 첫 자전거 연습을 지켜본 오후',
    excerpt:
      '넘어질까 봐 조마조마했지만 스스로 균형을 잡는 순간 모두가 동시에 웃었다. 오늘의 용기를 미래에도 기억했으면 좋겠다.',
    content:
      '넘어질까 봐 조마조마했지만 스스로 균형을 잡는 순간 모두가 동시에 웃었다. 오늘의 용기를 미래에도 기억했으면 좋겠다. 처음에는 손잡이를 놓지 못했는데, 몇 번의 실패 끝에 아이가 스스로 앞으로 나아가는 장면을 보니 마음이 벅차올랐다. 두려움이 사라진 것이 아니라 두려운 채로도 해낸 날이라는 점에서, 이 기록은 나중에 꼭 다시 꺼내보고 싶은 타임캡슐이 되었다.',
    date: '2026.03.15.',
    isFavorite: false,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1040/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '타임캡슐', tone: 'blue' },
      { label: '성장', tone: 'coral' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 5,
    author: '홍길동',
    role: '가족',
    category: '기록 & 일기',
    title: '주말 아침 함께 만든 김밥 도시락',
    excerpt:
      '주방이 조금 어수선해졌지만 각자 맡은 재료를 준비하며 웃음이 끊이지 않았다. 서툴러도 함께 만든 시간이 더 맛있었다.',
    content:
      '주방이 조금 어수선해졌지만 각자 맡은 재료를 준비하며 웃음이 끊이지 않았다. 서툴러도 함께 만든 시간이 더 맛있었다. 밥을 펴는 손길도, 재료를 나란히 올리는 방식도 모두 제각각이었지만 완성된 김밥을 보니 그것마저 우리답게 느껴졌다. 평범한 주말 아침이었지만, 서로를 돕는 작은 동작들이 하루 전체를 다정하게 바꿔 놓았다.',
    date: '2026.03.18.',
    isFavorite: true,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1080/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '기록 & 일기', tone: 'violet' },
      { label: '일상', tone: 'blue' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 6,
    author: '홍길동',
    role: '가족',
    category: '마음 메시지',
    title: '늦은 밤 엄마에게 들은 어린 시절 이야기',
    excerpt:
      '잠들기 전 짧게 시작한 대화가 한 시간 넘게 이어졌다. 몰랐던 시절의 엄마를 알게 되니 지금의 표정도 새롭게 보였다.',
    content:
      '잠들기 전 짧게 시작한 대화가 한 시간 넘게 이어졌다. 몰랐던 시절의 엄마를 알게 되니 지금의 표정도 새롭게 보였다. 어릴 적 엄마가 좋아하던 음악과 두려워하던 일, 처음 가족을 꾸릴 때의 마음을 들으면서 한 사람의 시간을 천천히 건네받는 기분이 들었다. 오늘은 단순히 이야기를 들은 밤이 아니라, 서로를 조금 더 깊이 이해하게 된 밤으로 기억될 것 같다.',
    date: '2026.03.21.',
    isFavorite: false,
    hasImage: true,
    imageUrl: 'https://picsum.photos/id/1062/800/600',
    visibility: '공개 설정',
    voiceLabel: '홍길동님의 목소리로 이 기록을 들어보세요',
    tags: [
      { label: '마음 메시지', tone: 'pink' },
      { label: '추억', tone: 'coral' },
      { label: '가족', tone: 'gray' },
    ],
  },
];
