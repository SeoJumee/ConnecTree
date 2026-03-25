'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  Filter,
  Mic,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useStoryListQuery, useToggleFavoriteMutation } from '@/hooks/queries/story';
import type {
  ContentListItem,
  ContentType,
  ContentVisibility,
} from '@/types/content';
import * as S from './story.style';
import { writeOptions } from './writeOptions';

type FilterKey = 'all' | 'title_content' | 'author';

const filterOptions: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '통합검색' },
  { key: 'title_content', label: '제목 + 내용' },
  { key: 'author', label: '작성자' },
];

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));

const typeLabelMap: Record<ContentType, { label: string; tone: 'violet' | 'pink' | 'blue' | 'coral' | 'gray' }> =
  {
    RECORD: { label: '기록', tone: 'violet' },
    MESSAGE: { label: '마음 전하기', tone: 'pink' },
    CAPSULE: { label: '타임캡슐', tone: 'blue' },
    NFT: { label: 'NFT', tone: 'coral' },
  };

const visibilityLabelMap: Record<ContentVisibility, string> = {
  PUBLIC: '전체공개',
  PRIVATE: '비공개',
  RELATIONSHIP: '모임공개',
  SPECIFIC: '일부공개',
};

const getStoryExcerpt = (story: ContentListItem) => {
  if (story.connection_name) {
    return `${story.connection_name} 모임에 연결된 이야기입니다.`;
  }

  return `${story.author.nickname}님의 기록을 열어 자세히 확인해 보세요.`;
};

const StoryPage = () => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterKey>('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);

  const { data, isLoading, isError } = useStoryListQuery();
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const filteredStories = useMemo(() => {
    const items = data?.items ?? [];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return items;
    }

    return items.filter((item) => {
      const author = item.author.nickname.toLowerCase();
      const title = item.title.toLowerCase();
      const connectionName = item.connection_name?.toLowerCase() ?? '';

      if (selectedFilter === 'author') {
        return author.includes(normalizedQuery);
      }

      if (selectedFilter === 'title_content') {
        return title.includes(normalizedQuery) || connectionName.includes(normalizedQuery);
      }

      return (
        author.includes(normalizedQuery) ||
        title.includes(normalizedQuery) ||
        connectionName.includes(normalizedQuery)
      );
    });
  }, [data?.items, searchQuery, selectedFilter]);

  const selectedFilterLabel =
    filterOptions.find((option) => option.key === selectedFilter)?.label ?? '통합검색';

  return (
    <CenteredPageWrapper>
      <S.Inner>
        <S.PageHeader>
          <S.HeroTitle>우리의 이야기</S.HeroTitle>
          <S.HeroDescription>우리의 순간들을 기록하고 다시 꺼내 보세요.</S.HeroDescription>
        </S.PageHeader>

        <S.PromptBanner type="button" onClick={() => setIsWriteModalOpen(true)}>
          <S.PromptBannerInner>
            <S.PromptTextArea>
              <S.PromptText>오늘의 순간, 우리의 이야기로 남겨볼까요?</S.PromptText>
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
            {isFilterOpen ? (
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
            ) : null}
          </S.FilterWrap>

          <S.SearchBar>
            <Search size={22} color="#9ca3af" />
            <S.SearchInput
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="검색어를 입력해 주세요"
            />
          </S.SearchBar>

          <S.CategoryFilter type="button">
            <Filter size={18} />
            필터
          </S.CategoryFilter>

          <S.PrimaryAction type="button" onClick={() => setIsWriteModalOpen(true)}>
            기록 남기기
          </S.PrimaryAction>
        </S.ControlsRow>

        <S.Divider />

        <S.CardList>
          {isLoading ? (
            <S.StoryCard>
              <S.StoryMain>이야기 목록을 불러오는 중입니다.</S.StoryMain>
            </S.StoryCard>
          ) : null}

          {isError ? (
            <S.StoryCard>
              <S.StoryMain>이야기 목록을 불러오지 못했습니다.</S.StoryMain>
            </S.StoryCard>
          ) : null}

          {!isLoading && !isError && filteredStories.length === 0 ? (
            <S.StoryCard>
              <S.StoryMain>조건에 맞는 이야기가 없습니다.</S.StoryMain>
            </S.StoryCard>
          ) : null}

          {filteredStories.map((story) => {
            const typeTag = typeLabelMap[story.type];

            return (
              <S.StoryCard key={story.id}>
                <S.StoryMain>
                  <S.StoryMetaRow>
                    <S.AuthorRow>
                      <User size={17} color="#9ca3af" />
                      <S.AuthorName>{story.author.nickname}</S.AuthorName>
                      <S.Tag $tone={typeTag.tone}>{typeTag.label}</S.Tag>
                      <S.Tag $tone="gray">{visibilityLabelMap[story.visibility]}</S.Tag>
                    </S.AuthorRow>

                    <S.DateRow>
                      <span>{formatDate(story.created_at)}</span>
                      <Star size={16} fill={story.is_favorited ? 'currentColor' : 'none'} />
                    </S.DateRow>
                  </S.StoryMetaRow>

                  <S.StoryTitleLink href={`/story/${story.id}`}>
                    <S.StoryTitle>{story.title}</S.StoryTitle>
                  </S.StoryTitleLink>
                  <S.StoryExcerpt>{getStoryExcerpt(story)}</S.StoryExcerpt>

                  <S.VoiceButton type="button">
                    <Mic size={16} />
                    음성 기록 준비 중
                  </S.VoiceButton>
                </S.StoryMain>

                <S.StorySide>
                  <S.StarButton
                    type="button"
                    $filled={story.is_favorited}
                    onClick={() => toggleFavoriteMutation.mutate(story.id)}
                  >
                    <Star size={18} fill={story.is_favorited ? 'currentColor' : 'none'} />
                  </S.StarButton>
                  <div>
                    <S.Thumbnail>
                      <S.ThumbnailBadge>
                        <Camera size={14} />
                      </S.ThumbnailBadge>
                    </S.Thumbnail>
                  </div>
                </S.StorySide>
              </S.StoryCard>
            );
          })}
        </S.CardList>
      </S.Inner>

      {isWriteModalOpen ? (
        <S.ModalOverlay onClick={() => setIsWriteModalOpen(false)}>
          <S.ModalCard onClick={(event) => event.stopPropagation()}>
            <S.ModalHeader>
              <S.ModalTitle>작성 방법 선택</S.ModalTitle>
              <S.ModalCloseButton
                type="button"
                onClick={() => setIsWriteModalOpen(false)}
              >
                <X size={18} />
              </S.ModalCloseButton>
            </S.ModalHeader>

            <S.ModalBody>
              {writeOptions.map((option) => {
                const Icon = option.icon;

                return (
                  <S.WriteOption
                    key={option.key}
                    type="button"
                    onClick={() => {
                      setIsWriteModalOpen(false);
                      router.push(`/story/write?mode=${option.key}`);
                    }}
                  >
                    <S.WriteOptionIcon $tone={option.tone}>
                      <Icon size={20} />
                    </S.WriteOptionIcon>
                    <S.WriteOptionText>
                      <S.WriteOptionTitle>{option.title}</S.WriteOptionTitle>
                      <S.WriteOptionDescription>
                        {option.description}
                      </S.WriteOptionDescription>
                    </S.WriteOptionText>
                  </S.WriteOption>
                );
              })}
            </S.ModalBody>
          </S.ModalCard>
        </S.ModalOverlay>
      ) : null}
    </CenteredPageWrapper>
  );
};

export default StoryPage;
