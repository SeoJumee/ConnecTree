'use client';

import { ArrowLeft, CalendarDays, Mic, MoreVertical, Star, User } from 'lucide-react';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { VisibilityModal } from '@/components/common';
import type { GroupInfo, PersonInfo, VisibilitySettings, VisibilityType } from '@/components/common';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import {
  useAllConnectionMembersQuery,
  useConnectionsQuery,
  useContentPermissionsQuery,
  useStoryDetailQuery,
  useToggleFavoriteMutation,
  useUpdateContentMutation,
} from '@/hooks/queries/story';
import { AUTH_SESSION_EVENT } from '@/lib/auth-session';
import { renderMarkdown } from '@/lib/markdown';
import { contentService } from '@/services/content.service';
import type { ContentPermission, ContentRole, ContentVisibility } from '@/types/content';
import { storyTypeMeta, storyVisibilityLabelMap } from '../meta';
import * as S from './styles';

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));

const toVisibilityType = (visibility: ContentVisibility): VisibilityType => {
  if (visibility === 'PRIVATE') {
    return 'private';
  }

  if (visibility === 'PUBLIC') {
    return 'public';
  }

  return 'partial';
};

const toContentVisibility = (visibilityType: VisibilityType): ContentVisibility => {
  switch (visibilityType) {
    case 'private':
      return 'PRIVATE';
    case 'partial':
      return 'SPECIFIC';
    default:
      return 'PUBLIC';
  }
};

const syncPermissions = async (
  contentId: string,
  nextPermissions: Array<{ user_id: string; role: ContentRole }>,
  currentPermissions: ContentPermission[],
) => {
  const nextUserIds = new Set(nextPermissions.map((permission) => permission.user_id));
  const removablePermissions = currentPermissions.filter(
    (permission) => permission.user_id && !nextUserIds.has(permission.user_id),
  );

  await Promise.all([
    ...removablePermissions.map((permission) =>
      contentService.removePermission(contentId, permission.user_id),
    ),
    ...(nextPermissions.length > 0
      ? [contentService.upsertPermissions(contentId, nextPermissions)]
      : []),
  ]);
};

const StoryDetailPage = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingTts, setIsLoadingTts] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isVisibilityModalOpen, setIsVisibilityModalOpen] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const params = useParams<{ id: string }>();
  const storyId = params?.id ?? '';
  const { data: story, isLoading, isError } = useStoryDetailQuery(storyId);
  const { data: profile } = useMyProfileQuery(isMounted && isLoggedIn);
  const { data: connections = [] } = useConnectionsQuery(isMounted && isLoggedIn);
  const { itemsByConnection } = useAllConnectionMembersQuery(
    connections.map((connection) => connection.id),
    isMounted && isLoggedIn,
  );
  const { data: permissions = [] } = useContentPermissionsQuery(storyId, isMounted && isLoggedIn);
  const toggleFavoriteMutation = useToggleFavoriteMutation();
  const updateContentMutation = useUpdateContentMutation(storyId);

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

  const currentPermissions = useMemo(
    () => (permissions.length > 0 ? permissions : story?.permissions ?? []),
    [permissions, story?.permissions],
  );

  const people = useMemo<PersonInfo[]>(() => {
    const peopleMap = new Map<string, PersonInfo>();

    Object.values(itemsByConnection).forEach((group) => {
      group?.items.forEach((member) => {
        if (member.user_id === profile?.id) {
          return;
        }

        peopleMap.set(member.user_id, {
          id: member.user_id,
          name: member.nickname,
        });
      });
    });

    return Array.from(peopleMap.values());
  }, [itemsByConnection, profile?.id]);

  const groups = useMemo<GroupInfo[]>(
    () =>
      connections.map((connection) => ({
        id: connection.id,
        name: connection.name,
        members:
          itemsByConnection[connection.id]?.items
            .filter((member) => member.user_id !== profile?.id)
            .map((member) => ({
              id: member.user_id,
              name: member.nickname,
            })) ?? [],
      })),
    [connections, itemsByConnection, profile?.id],
  );

  const visibilitySettings = useMemo<VisibilitySettings>(() => {
    if (!story) {
      return {
        type: 'public',
        selectedPersonIds: [],
      };
    }

    return {
      type: toVisibilityType(story.visibility),
      selectedPersonIds: currentPermissions
        .map((permission) => permission.user_id)
        .filter((userId) => userId && userId !== profile?.id),
    };
  }, [currentPermissions, profile?.id, story]);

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
  const isVisibilityEditable = story.type !== 'NFT';
  const typeTag = storyTypeMeta[story.type];
  const capsuleOpenDate =
    story.type === 'CAPSULE' && story.open_at ? formatDate(story.open_at) : null;

  const handlePlayVoice = async () => {
    if (typeof window === 'undefined') return;

    // 재생 중이면 정지
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setIsPlaying(false);
      return;
    }

    try {
      setIsLoadingTts(true);
      const blobUrl = await contentService.getTtsAudio(story.id);
      const audio = new Audio(blobUrl);
      audioRef.current = audio;
      setIsLoadingTts(false);
      setIsPlaying(true);
      await audio.play();
      audio.onended = () => {
        URL.revokeObjectURL(blobUrl);
        audioRef.current = null;
        setIsPlaying(false);
      };
    } catch {
      setIsLoadingTts(false);
      setIsPlaying(false);
      toast.error('음성 재생에 실패했습니다.');
    }
  };

  const handleSaveVisibility = async (settings: VisibilitySettings) => {
    if (!isVisibilityEditable) {
      setIsVisibilityModalOpen(false);
      toast.info('가치 증표(NFT)는 공개 범위를 변경할 수 없습니다.');
      return;
    }

    const role: ContentRole = 'VIEWER';
    const nextPermissions =
      settings.type === 'partial'
        ? Array.from(
            new Map(
              settings.selectedPersonIds.map((userId) => [
                userId,
                {
                  user_id: userId,
                  role,
                },
              ]),
            ).values(),
          )
        : [];

    try {
      await Promise.all([
        updateContentMutation.mutateAsync({
          visibility: toContentVisibility(settings.type),
        }),
        syncPermissions(story.id, nextPermissions, currentPermissions),
      ]);

      toast.success('공개 설정을 반영했습니다.');
      setIsVisibilityModalOpen(false);
    } catch {
      toast.error('공개 설정 저장에 실패했습니다.');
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
                <S.Category $tone={typeTag.tone}>{typeTag.label}</S.Category>
                <S.Category $tone="gray">{storyVisibilityLabelMap[story.visibility]}</S.Category>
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
              {isAuthor && isVisibilityEditable ? (
                <div ref={actionMenuRef}>
                  <S.IconButton
                    type="button"
                    aria-label="더보기"
                    onClick={() => setIsActionMenuOpen((prev) => !prev)}
                  >
                    <MoreVertical size={16} />
                  </S.IconButton>
                  {isActionMenuOpen ? (
                    <S.VisibilityPill
                      type="button"
                      onClick={() => {
                        setIsActionMenuOpen(false);
                        setIsVisibilityModalOpen(true);
                      }}
                    >
                      공개 설정
                    </S.VisibilityPill>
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
          {capsuleOpenDate ? (
            <S.CapsuleInfo>
              <CalendarDays size={16} />
              열림 예정일 {capsuleOpenDate}
            </S.CapsuleInfo>
          ) : null}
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

          {story.has_tts && (
            <S.VoiceBanner>
              <S.VoiceLabel>
                <S.VoiceIcon>
                  <Mic size={14} />
                </S.VoiceIcon>
                {isPlaying ? (
                  <S.Waveform>
                    {['0s', '0.1s', '0.2s', '0.15s', '0.05s'].map((delay, i) => (
                      <S.WaveBar key={i} $delay={delay} />
                    ))}
                  </S.Waveform>
                ) : (
                  `${story.author.nickname}님의 목소리로 이 기록을 들어보세요`
                )}
              </S.VoiceLabel>
              <S.PlayButton
                type="button"
                $loading={isLoadingTts}
                disabled={isLoadingTts || !story.body_md}
                onClick={handlePlayVoice}
              >
                {isLoadingTts ? '준비 중...' : isPlaying ? '정지하기' : '재생하기'}
              </S.PlayButton>
            </S.VoiceBanner>
          )}
        </S.Card>
      </S.Inner>

      <VisibilityModal
        isOpen={isVisibilityModalOpen}
        onClose={() => setIsVisibilityModalOpen(false)}
        onSave={handleSaveVisibility}
        initialSettings={visibilitySettings}
        groups={groups}
        people={people}
      />
    </S.Page>
  );
};

export default StoryDetailPage;
