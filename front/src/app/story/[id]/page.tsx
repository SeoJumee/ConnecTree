'use client';

import { ArrowLeft, Mic, MoreVertical, Star, User } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { AUTH_SESSION_EVENT } from '@/lib/auth-session';
import {
  useDeleteContentMutation,
  useStoryDetailQuery,
  useToggleFavoriteMutation,
} from '@/hooks/queries/story';
import { renderMarkdown } from '@/lib/markdown';
import type { ContentType } from '@/types/content';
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

const StoryDetailPage = () => {
  const router = useRouter();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const params = useParams<{ id: string }>();
  const storyId = params?.id ?? '';
  const { data: story, isLoading, isError } = useStoryDetailQuery(storyId);
  const { data: profile } = useMyProfileQuery(isMounted && isLoggedIn);
  const toggleFavoriteMutation = useToggleFavoriteMutation();
  const deleteContentMutation = useDeleteContentMutation();

  const syncLoginState = useEffectEvent(() => {
    const token = localStorage.getItem('accessToken');
    const hasToken = !!token && token !== 'undefined' && token !== 'null';
    setIsLoggedIn(hasToken);
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    const timer = setTimeout(() => {
      syncLoginState();
    }, 0);

    return () => clearTimeout(timer);
  }, [isMounted]);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    window.addEventListener(AUTH_SESSION_EVENT, syncLoginState);
    return () => window.removeEventListener(AUTH_SESSION_EVENT, syncLoginState);
  }, [isMounted]);

  useEffect(() => {
    if (!isActionMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setIsActionMenuOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [isActionMenuOpen]);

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

  const unreferencedMedia = story.media.filter((item) => !story.body_md?.includes(item.file_url));
  const isAuthor = profile?.id === story.author.id;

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

  const handleEdit = () => {
    const mode =
      story.type === 'MESSAGE' ? 'message' : story.type === 'CAPSULE' ? 'capsule' : 'diary';
    setIsActionMenuOpen(false);
    router.push(`/story/write?mode=${mode}&contentId=${story.id}`);
  };

  const handleDelete = async () => {
    setIsActionMenuOpen(false);

    if (!window.confirm('이 글을 삭제하시겠습니까?')) {
      return;
    }

    try {
      await deleteContentMutation.mutateAsync(story.id);
      toast.success('게시글을 삭제했습니다.');
      router.replace('/story');
      router.refresh();
    } catch {
      toast.error('게시글 삭제에 실패했습니다.');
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
              {isAuthor ? (
                <div ref={actionMenuRef}>
                  <S.IconButton
                    type="button"
                    aria-label="더보기"
                    onClick={() => setIsActionMenuOpen((prev) => !prev)}
                  >
                    <MoreVertical size={16} />
                  </S.IconButton>
                  {isActionMenuOpen ? (
                    <S.ActionMenu>
                      <S.ActionMenuItem type="button" onClick={handleEdit}>
                        수정
                      </S.ActionMenuItem>
                      <S.ActionMenuItem type="button" $danger onClick={handleDelete}>
                        삭제
                      </S.ActionMenuItem>
                    </S.ActionMenu>
                  ) : null}
                </div>
              ) : (
                <S.IconButton type="button" aria-label="더보기" disabled>
                  <MoreVertical size={16} />
                </S.IconButton>
              )}
            </S.Actions>
          </S.Header>

          <S.Title>{story.title}</S.Title>
          <S.Body
            dangerouslySetInnerHTML={{
              __html: story.body_md ? renderMarkdown(story.body_md) : '<p>아직 공개되지 않은 이야기입니다.</p>',
            }}
          />
          {unreferencedMedia[0]?.file_url ? (
            <S.Photo aria-label="기록 대표 이미지">
              <S.PhotoImage src={unreferencedMedia[0].file_url} alt={story.title} />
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
