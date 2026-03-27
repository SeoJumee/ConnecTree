'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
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
import {
  useConnectionsQuery,
  useStoryListQuery,
  useStoryPreviewDetailsQuery,
  useToggleFavoriteMutation,
} from '@/hooks/queries/story';
import { stripMarkdownToText } from '@/lib/markdown';
import type { ContentListItem, ContentType, ContentVisibility } from '@/types/content';

import * as S from './story.style';
import { writeOptions } from './writeOptions';

type FilterKey = 'all' | 'title_content' | 'author';
type SortOrder = 'latest' | 'oldest';

type StoryFilterState = {
  sortOrder: SortOrder;
  selectedTypes: Array<ContentType | 'FAVORITE'>;
  selectedConnectionId: string | null;
  startDate: string;
  endDate: string;
};

const filterOptions: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '통합검색' },
  { key: 'title_content', label: '제목 + 내용' },
  { key: 'author', label: '작성자' },
];

const storyTypeFilterOptions: Array<{ key: ContentType | 'FAVORITE'; label: string }> = [
  { key: 'RECORD', label: '기록 & 일기' },
  { key: 'MESSAGE', label: '마음 나누기' },
  { key: 'CAPSULE', label: '타임캡슐' },
  { key: 'NFT', label: '가치 증표 (NFT)' },
  { key: 'FAVORITE', label: '즐겨찾기' },
];

const createInitialStoryFilterState = (): StoryFilterState => ({
  sortOrder: 'latest',
  selectedTypes: [],
  selectedConnectionId: null,
  startDate: '',
  endDate: '',
});

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));

const typeLabelMap: Record<
  ContentType,
  { label: string; tone: 'violet' | 'pink' | 'blue' | 'coral' | 'gray' }
> = {
  RECORD: { label: '기록', tone: 'violet' },
  MESSAGE: { label: '마음 나누기', tone: 'pink' },
  CAPSULE: { label: '타임캡슐', tone: 'blue' },
  NFT: { label: 'NFT', tone: 'coral' },
};

const visibilityLabelMap: Record<ContentVisibility, string> = {
  PUBLIC: '전체공개',
  PRIVATE: '비공개',
  RELATIONSHIP: '모임공개',
  SPECIFIC: '일부공개',
};

const getStoryExcerpt = (story: ContentListItem, bodyMd?: string | null) => {
  const previewText = stripMarkdownToText(bodyMd ?? '');

  if (previewText) {
    return previewText;
  }

  if (story.connection_name) {
    return `${story.connection_name} 모임의 이야기입니다.`;
  }

  return `${story.author.nickname}님의 기록입니다.`;
};

export default function StoryPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterKey>('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [isAdvancedFilterOpen, setIsAdvancedFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<StoryFilterState>(createInitialStoryFilterState);
  const [draftFilters, setDraftFilters] = useState<StoryFilterState>(createInitialStoryFilterState);

  const { data, isLoading, isError } = useStoryListQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const filteredStories = useMemo(() => {
    const items = data?.items ?? [];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const searchedItems = !normalizedQuery
      ? items
      : items.filter((item) => {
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

    const typeFilteredItems = searchedItems.filter((item) => {
      if (appliedFilters.selectedTypes.length === 0) {
        return true;
      }

      return appliedFilters.selectedTypes.every((selectedType) => {
        if (selectedType === 'FAVORITE') {
          return item.is_favorited;
        }

        return item.type === selectedType;
      });
    });

    const selectedConnectionName =
      connections.find((connection) => connection.id === appliedFilters.selectedConnectionId)?.name ?? null;

    const connectionFilteredItems = selectedConnectionName
      ? typeFilteredItems.filter((item) => item.connection_name === selectedConnectionName)
      : typeFilteredItems;

    const startTime = appliedFilters.startDate
      ? new Date(`${appliedFilters.startDate}T00:00:00`).getTime()
      : null;
    const endTime = appliedFilters.endDate
      ? new Date(`${appliedFilters.endDate}T23:59:59`).getTime()
      : null;

    const dateFilteredItems = connectionFilteredItems.filter((item) => {
      const createdAt = new Date(item.created_at).getTime();

      if (startTime && createdAt < startTime) {
        return false;
      }

      if (endTime && createdAt > endTime) {
        return false;
      }

      return true;
    });

    return [...dateFilteredItems].sort((a, b) =>
      appliedFilters.sortOrder === 'latest'
        ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        : new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [appliedFilters, connections, data?.items, searchQuery, selectedFilter]);

  const { itemsById: previewDetailsById } = useStoryPreviewDetailsQuery(
    filteredStories.map((story) => story.id),
  );

  const selectedFilterLabel =
    filterOptions.find((option) => option.key === selectedFilter)?.label ?? '통합검색';

  const visibleConnections = connections.slice(0, 4);
  const extraConnections = connections.slice(4);

  const handleTypeToggle = (type: ContentType | 'FAVORITE') => {
    setDraftFilters((prev) => ({
      ...prev,
      selectedTypes: prev.selectedTypes.includes(type)
        ? prev.selectedTypes.filter((item) => item !== type)
        : [...prev.selectedTypes, type],
    }));
  };

  const handleFilterConfirm = () => {
    setAppliedFilters(draftFilters);
    setIsAdvancedFilterOpen(false);
  };

  return (
    <CenteredPageWrapper>
      <S.Inner>
        <S.PageHeader>
          <S.HeroTitle>우리들의 이야기</S.HeroTitle>
          <S.HeroDescription>우리들의 시간들을 기록하고 다시 꺼내 보세요.</S.HeroDescription>
        </S.PageHeader>

        <S.PromptBanner type="button" onClick={() => setIsWriteModalOpen(true)}>
          <S.PromptBannerInner>
            <S.PromptTextArea>
              <S.PromptText>오늘의 순간, 우리들의 이야기로 남겨볼까요?</S.PromptText>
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
              placeholder="검색어를 입력해 주세요."
            />
          </S.SearchBar>

          <S.CategoryFilter
            type="button"
            onClick={() => {
              setDraftFilters(appliedFilters);
              setIsAdvancedFilterOpen(true);
            }}
          >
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
              <S.StoryMain>조회되는 이야기가 없습니다.</S.StoryMain>
            </S.StoryCard>
          ) : null}

          {filteredStories.map((story) => {
            const typeTag = typeLabelMap[story.type];
            const previewBody = previewDetailsById[story.id]?.body_md;

            return (
              <S.StoryCard
                key={story.id}
                $hasThumbnail={Boolean(story.thumbnail_url)}
                onClick={() => router.push(`/story/${story.id}`)}
              >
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
                    </S.DateRow>
                  </S.StoryMetaRow>

                  <S.StoryTitle>{story.title}</S.StoryTitle>
                  <S.StoryExcerpt>{getStoryExcerpt(story, previewBody)}</S.StoryExcerpt>

                  <S.VoiceButton type="button">
                    <Mic size={16} />
                    음성 기록 준비 중
                  </S.VoiceButton>
                </S.StoryMain>

                <S.StorySide>
                  <S.StarButton
                    type="button"
                    $filled={story.is_favorited}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleFavoriteMutation.mutate(story.id);
                    }}
                  >
                    <Star size={18} fill={story.is_favorited ? 'currentColor' : 'none'} />
                  </S.StarButton>

                  {story.thumbnail_url ? (
                    <div>
                      <S.Thumbnail>
                        <S.ThumbnailImage src={story.thumbnail_url} alt={story.title} />
                        <S.ThumbnailBadge>
                          <Camera size={14} />
                        </S.ThumbnailBadge>
                      </S.Thumbnail>
                    </div>
                  ) : null}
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
              <S.ModalCloseButton type="button" onClick={() => setIsWriteModalOpen(false)}>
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
                      <S.WriteOptionDescription>{option.description}</S.WriteOptionDescription>
                    </S.WriteOptionText>
                  </S.WriteOption>
                );
              })}
            </S.ModalBody>
          </S.ModalCard>
        </S.ModalOverlay>
      ) : null}

      {isAdvancedFilterOpen ? (
        <S.FilterModalOverlay onClick={() => setIsAdvancedFilterOpen(false)}>
          <S.FilterModalCard onClick={(event) => event.stopPropagation()}>
            <S.FilterModalHeader>
              <S.FilterModalTitle>필터</S.FilterModalTitle>
              <S.ModalCloseButton type="button" onClick={() => setIsAdvancedFilterOpen(false)}>
                <X size={20} />
              </S.ModalCloseButton>
            </S.FilterModalHeader>

            <S.FilterSection>
              <S.FilterChipRow>
                <S.FilterChip
                  type="button"
                  $active={draftFilters.sortOrder === 'latest'}
                  onClick={() => setDraftFilters((prev) => ({ ...prev, sortOrder: 'latest' }))}
                >
                  최신순
                </S.FilterChip>
                <S.FilterChip
                  type="button"
                  $active={draftFilters.sortOrder === 'oldest'}
                  onClick={() => setDraftFilters((prev) => ({ ...prev, sortOrder: 'oldest' }))}
                >
                  오래된순
                </S.FilterChip>
              </S.FilterChipRow>
            </S.FilterSection>

            <S.FilterSection>
              <S.FilterLabel>유형</S.FilterLabel>
              <S.FilterOptionGrid>
                <S.FilterChip
                  type="button"
                  $active={draftFilters.selectedTypes.length === 0}
                  onClick={() => setDraftFilters((prev) => ({ ...prev, selectedTypes: [] }))}
                >
                  전체
                </S.FilterChip>
                {storyTypeFilterOptions.map((option) => (
                  <S.FilterChip
                    key={option.key}
                    type="button"
                    $active={draftFilters.selectedTypes.includes(option.key)}
                    onClick={() => handleTypeToggle(option.key)}
                  >
                    {option.label}
                  </S.FilterChip>
                ))}
              </S.FilterOptionGrid>
            </S.FilterSection>

            <S.FilterSection>
              <S.FilterLabel>모임명</S.FilterLabel>
              <S.FilterOrganizationRow>
                <S.FilterChip
                  type="button"
                  $active={draftFilters.selectedConnectionId === null}
                  onClick={() => setDraftFilters((prev) => ({ ...prev, selectedConnectionId: null }))}
                >
                  전체
                </S.FilterChip>
                {visibleConnections.map((connection) => (
                  <S.FilterChip
                    key={connection.id}
                    type="button"
                    $active={draftFilters.selectedConnectionId === connection.id}
                    onClick={() =>
                      setDraftFilters((prev) => ({ ...prev, selectedConnectionId: connection.id }))
                    }
                  >
                    {connection.name}
                  </S.FilterChip>
                ))}
                <S.FilterSelectWrap>
                  <S.FilterSelect
                    value={draftFilters.selectedConnectionId ?? ''}
                    onChange={(event) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        selectedConnectionId: event.target.value || null,
                      }))
                    }
                  >
                    <option value="">더보기</option>
                    {extraConnections.map((connection) => (
                      <option key={connection.id} value={connection.id}>
                        {connection.name}
                      </option>
                    ))}
                  </S.FilterSelect>
                  <ChevronDown size={18} />
                </S.FilterSelectWrap>
              </S.FilterOrganizationRow>
            </S.FilterSection>

            <S.FilterSection>
              <S.FilterLabel>작성 기간</S.FilterLabel>
              <S.FilterDateRow>
                <S.FilterDateField>
                  <CalendarDays size={18} />
                  <S.FilterDateInput
                    type="date"
                    value={draftFilters.startDate}
                    onChange={(event) =>
                      setDraftFilters((prev) => ({ ...prev, startDate: event.target.value }))
                    }
                  />
                </S.FilterDateField>
                <S.FilterDateDivider>-</S.FilterDateDivider>
                <S.FilterDateField>
                  <CalendarDays size={18} />
                  <S.FilterDateInput
                    type="date"
                    value={draftFilters.endDate}
                    onChange={(event) =>
                      setDraftFilters((prev) => ({ ...prev, endDate: event.target.value }))
                    }
                  />
                </S.FilterDateField>
              </S.FilterDateRow>
            </S.FilterSection>

            <S.FilterConfirmButton type="button" onClick={handleFilterConfirm}>
              확인
            </S.FilterConfirmButton>
          </S.FilterModalCard>
        </S.FilterModalOverlay>
      ) : null}
    </CenteredPageWrapper>
  );
}
