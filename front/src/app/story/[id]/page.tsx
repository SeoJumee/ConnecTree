'use client';

import { ArrowLeft, Mic, MoreVertical, Star, User } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useStoryDetailQuery, useToggleFavoriteMutation } from '@/hooks/queries/story';
import type { ContentType, ContentVisibility } from '@/types/content';
import * as S from './styles';

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));

const typeLabelMap: Record<ContentType, string> = {
  RECORD: '기록',
  MESSAGE: '마음 전하기',
  CAPSULE: '타임캡슐',
  NFT: 'NFT',
};

const visibilityLabelMap: Record<ContentVisibility, string> = {
  PUBLIC: '전체공개',
  PRIVATE: '비공개',
  RELATIONSHIP: '모임공개',
  SPECIFIC: '일부공개',
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const renderMarkdown = (value: string) => {
  const escaped = escapeHtml(value);
  return escaped
    .split('\n')
    .filter(Boolean)
    .map((line) => `<p>${line}</p>`)
    .join('');
};

const StoryDetailPage = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const params = useParams<{ id: string }>();
  const storyId = params?.id ?? '';
  const { data: story, isLoading, isError } = useStoryDetailQuery(storyId);
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  if (isLoading) {
    return (
      <S.Page>
        <S.Inner>
          <S.Card>이야기를 불러오는 중입니다.</S.Card>
        </S.Inner>
      </S.Page>
    );
  }

  if (isError || !story) {
    return (
      <S.Page>
        <S.Inner>
          <S.BackLink href="/story">
            <ArrowLeft size={18} />
            목록으로
          </S.BackLink>
          <S.Card>이야기를 불러오지 못했습니다.</S.Card>
        </S.Inner>
      </S.Page>
    );
  }

  const handlePlayVoice = async () => {
    if (!story.voice_url || typeof window === 'undefined') {
      return;
    }

    const audio = new Audio(story.voice_url);
    try {
      setIsPlaying(true);
      await audio.play();
      audio.onended = () => setIsPlaying(false);
    } catch {
      setIsPlaying(false);
    }
  };

  return (
    <S.Page>
      <S.Inner>
        <S.BackLink href="/story">
          <ArrowLeft size={18} />
          목록으로
        </S.BackLink>

        <S.Card>
          <S.Header>
            <S.AuthorSection>
              <S.AuthorRow>
                <S.Avatar>
                  <User size={18} />
                </S.Avatar>
                <S.AuthorName>{story.author.nickname}</S.AuthorName>
                <S.Role>{story.connection_name ?? '개인 기록'}</S.Role>
                <S.Category>{typeLabelMap[story.type]}</S.Category>
              </S.AuthorRow>
              <S.Date>{formatDate(story.created_at)}</S.Date>
            </S.AuthorSection>

            <S.Actions>
              <S.IconButton
                type="button"
                aria-label="즐겨찾기"
                $favorite={story.is_favorited}
                onClick={() => toggleFavoriteMutation.mutate(story.id)}
              >
                <Star size={16} fill={story.is_favorited ? 'currentColor' : 'none'} />
              </S.IconButton>
              <S.IconButton type="button" aria-label="더보기">
                <MoreVertical size={16} />
              </S.IconButton>
              <S.VisibilityPill type="button">
                {visibilityLabelMap[story.visibility]}
              </S.VisibilityPill>
            </S.Actions>
          </S.Header>

          <S.Title>{story.title}</S.Title>
          <S.Body
            dangerouslySetInnerHTML={{
              __html: story.body_md ? renderMarkdown(story.body_md) : '<p>아직 공개되지 않은 이야기입니다.</p>',
            }}
          />
          {story.media[0]?.file_url ? (
            <S.Photo aria-label="기록 대표 이미지">
              <S.PhotoImage src={story.media[0].file_url} alt={story.title} />
            </S.Photo>
          ) : null}

          <S.VoiceBanner>
            <S.VoiceLabel>
              <S.VoiceIcon>
                <Mic size={14} />
              </S.VoiceIcon>
              {story.has_tts ? '음성 기록이 준비되어 있습니다.' : '음성 기록이 아직 없습니다.'}
            </S.VoiceLabel>
            <S.PlayButton type="button" disabled={!story.voice_url || isPlaying} onClick={handlePlayVoice}>
              {isPlaying ? '재생 중...' : '재생하기'}
            </S.PlayButton>
          </S.VoiceBanner>
        </S.Card>
      </S.Inner>
    </S.Page>
  );
};

export default StoryDetailPage;
