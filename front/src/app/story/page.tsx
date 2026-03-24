'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Camera, ChevronDown, Filter, Mic, Search, Star, User } from 'lucide-react';
import { CenteredPageWrapper } from '@/components/common/common.style';
import * as S from './page.style';

type FilterKey = 'all' | 'title_content' | 'author';

type StoryItem = {
  id: number;
  author: string;
  title: string;
  excerpt: string;
  date: string;
  isFavorite: boolean;
  hasImage: boolean;
  tags: Array<{ label: string; tone: 'violet' | 'pink' | 'blue' | 'coral' | 'gray' }>;
};

const filterOptions: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '통합검색' },
  { key: 'title_content', label: '제목 + 내용' },
  { key: 'author', label: '작성자' },
];

const storyItems: StoryItem[] = [
  {
    id: 1,
    author: '홍길동',
    title: '제주도 푸른 밤의 가족 여행',
    excerpt:
      '성산일출봉에서 본 일출은 평생 잊지 못할 거야. 아이들이 좋아하는 모습을 보니 블록체인에 영원히 저장하고 싶다.',
    date: '2026.03.04.',
    isFavorite: true,
    hasImage: false,
    tags: [
      { label: '기록 & 일기', tone: 'violet' },
      { label: '마음 메시지', tone: 'pink' },
      { label: '타임캡슐', tone: 'blue' },
      { label: '가치 중도 (NFT)', tone: 'coral' },
      { label: '가족', tone: 'gray' },
    ],
  },
  {
    id: 2,
    author: '홍길동',
    title: '제주도 푸른 밤의 가족 여행에서 남긴 사진 한 장',
    excerpt:
      '성산일출봉에서 본 일출은 평생 잊지 못할 거야. 아이들이 좋아하는 모습을 보니 블록체인에 영원히 저장하고 싶다.',
    date: '2026.03.04.',
    isFavorite: false,
    hasImage: true,
    tags: [
      { label: '기록 & 일기', tone: 'violet' },
      { label: '마음 메시지', tone: 'pink' },
      { label: '타임캡슐', tone: 'blue' },
      { label: '가치 중도 (NFT)', tone: 'coral' },
      { label: '가족', tone: 'gray' },
    ],
  },
];

const StoryPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterKey>('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filteredStories = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) return storyItems;

    return storyItems.filter((item) => {
      if (selectedFilter === 'author') {
        return item.author.toLowerCase().includes(normalizedQuery);
      }

      if (selectedFilter === 'title_content') {
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.excerpt.toLowerCase().includes(normalizedQuery)
        );
      }

      return (
        item.author.toLowerCase().includes(normalizedQuery) ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.excerpt.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [searchQuery, selectedFilter]);

  const selectedFilterLabel =
    filterOptions.find((option) => option.key === selectedFilter)?.label ?? '통합검색';

  return (
    <CenteredPageWrapper>
      <S.Inner>
        <S.HeroTitle>우리의 이야기</S.HeroTitle>
        <S.HeroDescription>우리의 이야기를 자유롭게 기록해 보세요.</S.HeroDescription>

        <S.PromptBanner type="button">
          <S.PromptBannerInner>
            <S.PromptTextArea>
              <S.PromptText>오늘은 주미님의 생일이네요! 오늘을 기록해 볼까요?</S.PromptText>
            </S.PromptTextArea>
            <S.PromptArrowArea>
              <ArrowRight size={40} color="#ffffff" strokeWidth={1.9} />
            </S.PromptArrowArea>
          </S.PromptBannerInner>
        </S.PromptBanner>

        <S.ControlsRow>
          <S.FilterWrap>
            <S.FilterButton
              type="button"
              $isOpen={isFilterOpen}
              onClick={() => setIsFilterOpen((prev) => !prev)}
            >
              <span>{selectedFilterLabel}</span>
              <ChevronDown size={18} />
            </S.FilterButton>
            {isFilterOpen && (
              <S.FilterMenu>
                {filterOptions.map((option) => (
                  <S.FilterOption
                    key={option.key}
                    type="button"
                    $isActive={selectedFilter === option.key}
                    onClick={() => {
                      setSelectedFilter(option.key);
                      setIsFilterOpen(false);
                    }}
                  >
                    {option.label}
                  </S.FilterOption>
                ))}
              </S.FilterMenu>
            )}
          </S.FilterWrap>

          <S.SearchBar>
            <Search size={22} color="#9ca3af" />
            <S.SearchInput
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="검색어를 입력하세요."
            />
          </S.SearchBar>

          <S.GhostAction type="button">
            <Filter size={18} />
            필터
          </S.GhostAction>

          <S.PrimaryAction type="button">기록 남기기</S.PrimaryAction>
        </S.ControlsRow>

        <S.Divider />

        <S.CardList>
          {filteredStories.map((story) => (
            <S.StoryCard key={story.id}>
              <S.StoryMain>
                <S.StoryMetaRow>
                  <S.AuthorRow>
                    <User size={17} color="#9ca3af" />
                    <S.AuthorName>{story.author}</S.AuthorName>
                    {story.tags.map((tag) => (
                      <S.Tag key={tag.label} $tone={tag.tone}>
                        {tag.label}
                      </S.Tag>
                    ))}
                  </S.AuthorRow>

                  <S.DateRow>
                    <span>{story.date}</span>
                    <Star size={16} fill={story.isFavorite ? 'currentColor' : 'none'} />
                  </S.DateRow>
                </S.StoryMetaRow>

                <S.StoryTitle>{story.title}</S.StoryTitle>
                <S.StoryExcerpt>{story.excerpt}</S.StoryExcerpt>

                <S.VoiceButton type="button">
                  <Mic size={16} />
                  홍길동의 목소리로 듣기
                </S.VoiceButton>
              </S.StoryMain>

              <S.StorySide>
                <S.StarButton type="button" $filled={story.isFavorite}>
                  <Star size={18} fill={story.isFavorite ? 'currentColor' : 'none'} />
                </S.StarButton>
                {story.hasImage ? (
                  <S.Thumbnail>
                    <S.ThumbnailBadge>
                      <Camera size={14} />
                    </S.ThumbnailBadge>
                  </S.Thumbnail>
                ) : (
                  <div />
                )}
              </S.StorySide>
            </S.StoryCard>
          ))}
        </S.CardList>
      </S.Inner>
    </CenteredPageWrapper>
  );
};

export default StoryPage;
