'use client';

import { Suspense, useEffect, useMemo, useRef, useState, type FocusEvent } from 'react';
import { isAxiosError } from 'axios';
import {
  Bold,
  CalendarDays,
  Check,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImageIcon,
  Italic,
  Link2,
  List,
  Minus,
  Quote,
  Search,
  Strikethrough,
  UserRound,
  X,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import {
  useAllConnectionMembersQuery,
  useConnectionMembersQuery,
  useConnectionsQuery,
  useContentPermissionsQuery,
  useCreateContentMutation,
  useStoryDetailQuery,
} from '@/hooks/queries/story';
import { renderMarkdown } from '@/lib/markdown';
import { contentService } from '@/services/content.service';
import type { ConnectionMember } from '@/types/connection';
import type {
  ContentDetail,
  ContentPermission,
  ContentRole,
  ContentType,
  ContentVisibility,
  CreateContentPayload,
} from '@/types/content';
import { writeOptionMap, type WriteMode } from '../writeOptions';
import * as S from './write.style';

type VisibilityMode = 'all' | 'private' | 'partial';
type EditorTab = 'edit' | 'preview';

type SelectableMember = {
  userId: string;
  nickname: string;
  groups: string[];
};

type PendingImage = {
  file: File;
  previewUrl: string;
  alt: string;
  width: string;
  height: string;
};

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;

const IMAGE_FILE_ACCEPT = ALLOWED_IMAGE_TYPES.join(',');
const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_UPLOAD_SIZE = 25 * 1024 * 1024;
const todayDate = new Date().toISOString().slice(0, 10);

const visibilityOptions: Array<{ key: VisibilityMode; label: string }> = [
  { key: 'all', label: '전체공개' },
  { key: 'private', label: '비공개' },
  { key: 'partial', label: '일부공개' },
];

const toolbarActions = [
  { label: 'H1', syntax: '# ', icon: Heading1 },
  { label: 'H2', syntax: '## ', icon: Heading2 },
  { label: 'H3', syntax: '### ', icon: Heading3 },
  { label: 'H4', syntax: '#### ', icon: Heading4 },
  { label: 'Bold', syntax: '**강조 텍스트**', icon: Bold },
  { label: 'Italic', syntax: '_기울임 텍스트_', icon: Italic },
  { label: 'Strike', syntax: '~~취소선 텍스트~~', icon: Strikethrough },
  { label: 'List', syntax: '- 목록 항목', icon: List },
  { label: 'Quote', syntax: '> 인용문', icon: Quote },
  { label: 'Link', syntax: '[링크 텍스트](https://example.com)', icon: Link2 },
  {
    label: 'Image',
    syntax: '![이미지 설명|320x180](https://example.com/image.jpg)',
    icon: ImageIcon,
  },
  { label: 'Divider', syntax: '---', icon: Minus },
  { label: 'Code', syntax: '`코드`', icon: Code2 },
] as const;

const toolbarGroupBreaks = new Set([4, 7, 9, 11]);

const buildImageMeta = (alt: string, width: string, height: string) => {
  const metaParts = [alt.trim() || '?대?吏'];

  if (width.trim() && height.trim()) {
    metaParts.push(`${width.trim()}x${height.trim()}`);
  } else {
    if (width.trim()) {
      metaParts.push(`w=${width.trim()}`);
    }

    if (height.trim()) {
      metaParts.push(`h=${height.trim()}`);
    }
  }

  return metaParts.join('|');
};

const buildImageMarkdown = (image: Pick<PendingImage, 'alt' | 'width' | 'height' | 'previewUrl'>) =>
  `![${buildImageMeta(image.alt, image.width, image.height)}](${image.previewUrl})`;

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const isRetryableSubmitError = (error: unknown) => {
  if (!isAxiosError(error)) {
    return false;
  }

  const status = error.response?.status;
  return status === 502 || status === 503 || status === 504 || error.code === 'ECONNABORTED';
};

const retrySubmitStep = async <T,>(
  run: () => Promise<T>,
  retries = 2,
  delayMs = 700,
): Promise<T> => {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      lastError = error;

      if (attempt === retries || !isRetryableSubmitError(error)) {
        throw error;
      }

      await sleep(delayMs * (attempt + 1));
    }
  }

  throw lastError;
};

const getSubmitErrorMessage = (error: unknown, stage: 'create' | 'upload' | 'finalize') => {
  if (isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 504) {
      if (stage === 'create') {
        return '등록 요청이 오래 걸리고 있습니다. 서버 처리 시간을 확인해 주세요.';
      }

      if (stage === 'upload') {
        return '이미지 업로드 단계에서 시간이 초과됐습니다. 이미지 용량을 줄여 다시 시도해 주세요.';
      }

      return '글 생성은 됐지만 후속 저장 중 시간이 초과됐습니다.';
    }

    if (status) {
      return `등록 중 오류가 발생했습니다. (${status})`;
    }
  }

  return '이야기 등록에 실패했습니다.';
};

const toContentType = (mode: WriteMode): ContentType => {
  switch (mode) {
    case 'message':
      return 'MESSAGE';
    case 'capsule':
      return 'CAPSULE';
    default:
      return 'RECORD';
  }
};

const toWriteMode = (type: ContentType): WriteMode => {
  switch (type) {
    case 'MESSAGE':
      return 'message';
    case 'CAPSULE':
      return 'capsule';
    default:
      return 'diary';
  }
};

const toVisibility = (mode: WriteMode, visibilityMode: VisibilityMode): ContentVisibility => {
  if (mode === 'message' || mode === 'capsule') {
    return 'SPECIFIC';
  }

  switch (visibilityMode) {
    case 'private':
      return 'PRIVATE';
    case 'partial':
      return 'SPECIFIC';
    default:
      return 'PUBLIC';
  }
};

const toVisibilityMode = (story: ContentDetail): VisibilityMode => {
  if (story.visibility === 'PRIVATE') {
    return 'private';
  }

  if (story.visibility === 'PUBLIC') {
    return 'all';
  }

  return 'partial';
};

const mapMembers = (members: ConnectionMember[], groupName: string): SelectableMember[] =>
  members.map((member) => ({
    userId: member.user_id,
    nickname: member.nickname,
    groups: [groupName],
  }));

const mergeMembers = (
  memberLists: Array<{ groupName: string; members: ConnectionMember[] }>,
): SelectableMember[] => {
  const memberMap = new Map<string, SelectableMember>();

  memberLists.forEach(({ groupName, members }) => {
    members.forEach((member) => {
      const existing = memberMap.get(member.user_id);

      if (!existing) {
        memberMap.set(member.user_id, {
          userId: member.user_id,
          nickname: member.nickname,
          groups: [groupName],
        });
        return;
      }

      if (!existing.groups.includes(groupName)) {
        existing.groups.push(groupName);
      }
    });
  });

  return Array.from(memberMap.values());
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

const StoryWriteContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lineColumnRef = useRef<HTMLDivElement | null>(null);
  const memberSearchAreaRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pendingImagesRef = useRef<PendingImage[]>([]);
  const selectedImagePreviewUrlRef = useRef<string | null>(null);
  const initializedEditRef = useRef(false);

  const rawMode = searchParams.get('mode');
  const initialOpening = searchParams.get('opening');
  const editContentId = searchParams.get('contentId');
  const { data: editingStory, isLoading: isEditStoryLoading } = useStoryDetailQuery(
    editContentId ?? '',
  );
  const { data: editingPermissions = [], isLoading: isEditPermissionsLoading } =
    useContentPermissionsQuery(editContentId ?? '');
  const selectedMode: WriteMode = editingStory
    ? toWriteMode(editingStory.type)
    : rawMode === 'message' || rawMode === 'capsule'
      ? rawMode
      : 'diary';
  const isEditMode = Boolean(editContentId);
  const selectedWriteOption = writeOptionMap[selectedMode];
  const isCapsuleMode = selectedMode === 'capsule';
  const isMessageMode = selectedMode === 'message';

  const { data: myProfile } = useMyProfileQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const allMembersQuery = useAllConnectionMembersQuery(
    connections.map((connection) => connection.id),
  );
  const createContentMutation = useCreateContentMutation();

  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>('all');
  const [activeTab, setActiveTab] = useState<EditorTab>('edit');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [isMemberSearchOpen, setIsMemberSearchOpen] = useState(false);
  const [releaseDate, setReleaseDate] = useState(todayDate);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImagePreviewUrl, setSelectedImagePreviewUrl] = useState<string | null>(null);
  const [imageAlt, setImageAlt] = useState('');
  const [imageWidth, setImageWidth] = useState('320');
  const [imageHeight, setImageHeight] = useState('180');
  const [isImageDragActive, setIsImageDragActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const effectiveConnectionId = selectedConnectionId ?? connections[0]?.id ?? null;
  const currentConnectionMembersQuery = useConnectionMembersQuery(effectiveConnectionId);

  const currentConnectionName =
    connections.find((connection) => connection.id === effectiveConnectionId)?.name ?? '모임';

  const allSelectableMembers = useMemo(
    () =>
      mergeMembers(
        connections.map((connection) => ({
          groupName: connection.name,
          members: allMembersQuery.itemsByConnection[connection.id]?.items ?? [],
        })),
      ),
    [allMembersQuery.itemsByConnection, connections],
  );

  const selectedConnectionMembers = useMemo(
    () => mapMembers(currentConnectionMembersQuery.data?.items ?? [], currentConnectionName),
    [currentConnectionMembersQuery.data?.items, currentConnectionName],
  );

  const sourceMembers =
    isCapsuleMode || isMessageMode ? allSelectableMembers : selectedConnectionMembers;
  const availableMembers = useMemo(
    () => sourceMembers.filter((member) => member.userId !== myProfile?.id),
    [myProfile?.id, sourceMembers],
  );

  const visibleMembers = useMemo(() => {
    const query = memberQuery.trim().toLowerCase();

    return availableMembers.filter((member) => {
      if (!query) {
        return true;
      }

      return (
        member.nickname.toLowerCase().includes(query) ||
        member.groups.some((group) => group.toLowerCase().includes(query))
      );
    });
  }, [availableMembers, memberQuery]);

  const selectedMembers = useMemo(
    () => availableMembers.filter((member) => selectedMemberIds.includes(member.userId)),
    [availableMembers, selectedMemberIds],
  );
  const originalReleaseDate = editingStory?.open_at?.slice(0, 10) ?? null;
  const minimumReleaseDate =
    originalReleaseDate && originalReleaseDate < todayDate ? originalReleaseDate : todayDate;

  const lineCount = Math.max(content.split('\n').length, 1);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );
  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

  useEffect(() => {
    if (isEditMode || !initialOpening || title || content) {
      return;
    }

    setContent(initialOpening);
  }, [content, initialOpening, isEditMode, title]);

  useEffect(() => {
    if (!isEditMode) {
      initializedEditRef.current = false;
      return;
    }

    if (!editingStory || initializedEditRef.current) {
      return;
    }

    const requiresPermissions =
      editingStory.type === 'MESSAGE' ||
      editingStory.type === 'CAPSULE' ||
      toVisibilityMode(editingStory) === 'partial';
    if (requiresPermissions && isEditPermissionsLoading) {
      return;
    }

    initializedEditRef.current = true;
    setTitle(editingStory.title);
    setContent(editingStory.body_md ?? '');
    setVisibilityMode(toVisibilityMode(editingStory));
    setReleaseDate(editingStory.open_at ? editingStory.open_at.slice(0, 10) : '2026-01-01');
    setSelectedMemberIds(
      editingPermissions
        .map((permission) => permission.user_id)
        .filter((userId) => userId && userId !== myProfile?.id),
    );
  }, [
    editContentId,
    editingPermissions,
    editingStory,
    isEditMode,
    isEditPermissionsLoading,
    myProfile?.id,
  ]);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea || activeTab !== 'edit') {
      return;
    }

    textarea.style.height = 'auto';
    const viewportHeight = textarea.parentElement?.clientHeight ?? 0;
    textarea.style.height = `${Math.max(textarea.scrollHeight, viewportHeight)}px`;
  }, [activeTab, content]);

  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(() => {
    if (!myProfile?.id) {
      return;
    }

    setSelectedMemberIds((prev) => prev.filter((userId) => userId !== myProfile.id));
  }, [myProfile?.id]);

  useEffect(() => {
    selectedImagePreviewUrlRef.current = selectedImagePreviewUrl;
  }, [selectedImagePreviewUrl]);

  useEffect(() => {
    return () => {
      pendingImagesRef.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
      if (selectedImagePreviewUrlRef.current) {
        URL.revokeObjectURL(selectedImagePreviewUrlRef.current);
      }
    };
  }, []);

  const insertSyntax = (syntax: string) => {
    const textarea = textareaRef.current;

    if (!textarea) {
      setContent((prev) => `${prev}${prev ? '\n' : ''}${syntax}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const nextValue = `${before}${syntax}${after}`;

    setContent(nextValue);
    setActiveTab('edit');

    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + syntax.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const syncLineColumn = (scrollTop: number) => {
    if (lineColumnRef.current) {
      lineColumnRef.current.scrollTop = scrollTop;
    }
  };

  const resetImageDialog = () => {
    if (selectedImagePreviewUrl) {
      URL.revokeObjectURL(selectedImagePreviewUrl);
    }

    setSelectedImageFile(null);
    setSelectedImagePreviewUrl(null);
    setImageAlt('');
    setImageWidth('320');
    setImageHeight('180');
    setIsImageDragActive(false);
  };

  const closeImageDialog = () => {
    resetImageDialog();
    setIsImageDialogOpen(false);
  };

  const handleImageFileSelected = (file: File | null) => {
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      toast.error('이미지 파일만 선택할 수 있습니다.');
      return;
    }

    if (file.size > MAX_IMAGE_FILE_SIZE) {
      toast.error('Image files must be 10MB or smaller.');
      return;
    }

    if (selectedImagePreviewUrl) {
      URL.revokeObjectURL(selectedImagePreviewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImageFile(file);
    setSelectedImagePreviewUrl(previewUrl);
    setImageAlt(file.name.replace(/\.[^.]+$/, ''));
  };

  const openImageDialog = () => {
    setIsImageDialogOpen(true);
  };

  const confirmImageInsert = () => {
    if (!selectedImageFile || !selectedImagePreviewUrl) {
      toast.error('업로드할 이미지를 선택해 주세요');
      return;
    }

    const nextImage: PendingImage = {
      file: selectedImageFile,
      previewUrl: selectedImagePreviewUrl,
      alt: imageAlt,
      width: imageWidth,
      height: imageHeight,
    };

    setPendingImages((prev) => [...prev, nextImage]);
    insertSyntax(buildImageMarkdown(nextImage));
    setIsImageDialogOpen(false);
    setSelectedImageFile(null);
    setSelectedImagePreviewUrl(null);
    setImageAlt('');
    setImageWidth('320');
    setImageHeight('180');
    setIsImageDragActive(false);
  };

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleMemberSearchBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;

    if (
      memberSearchAreaRef.current &&
      nextTarget &&
      memberSearchAreaRef.current.contains(nextTarget)
    ) {
      return;
    }

    setIsMemberSearchOpen(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      toast.error('제목을 입력해 주세요.');
      return;
    }

    if (
      (isMessageMode || isCapsuleMode || visibilityMode === 'partial') &&
      selectedMemberIds.length === 0
    ) {
      toast.error('대상을 한 명 이상 선택해 주세요.');
      return;
    }

    if (isCapsuleMode && !releaseDate) {
      toast.error('공개 날짜를 선택해 주세요.');
      return;
    }

    if (isCapsuleMode && releaseDate < todayDate && releaseDate !== originalReleaseDate) {
      toast.error('타임캡슐 공개 날짜는 오늘보다 이전으로 설정할 수 없습니다.');
      return;
    }

    const role: ContentRole = isMessageMode || isCapsuleMode ? 'RECEIVER' : 'VIEWER';
    const permissions =
      isMessageMode || isCapsuleMode || visibilityMode === 'partial'
        ? Array.from(
            new Map(
              [
                ...selectedMemberIds.map((userId) => ({
                  user_id: userId,
                  role,
                })),
                ...(myProfile?.id
                  ? [
                      {
                        user_id: myProfile.id,
                        role: 'OWNER' as ContentRole,
                      },
                    ]
                  : []),
              ].map((permission) => [permission.user_id, permission]),
            ).values(),
          )
        : [];
    const referencedPendingImages = pendingImages.filter((image) =>
      content.includes(image.previewUrl),
    );
    const totalUploadSize = referencedPendingImages.reduce(
      (sum, image) => sum + image.file.size,
      0,
    );

    if (totalUploadSize > MAX_TOTAL_UPLOAD_SIZE) {
      toast.error('첨부 이미지 총합은 25MB 이하로 맞춰 주세요.');
      return;
    }

    setIsSubmitting(true);
    let createdId: string | null = null;
    let failedStage: 'create' | 'upload' | 'finalize' = 'create';

    try {
      const contentType = toContentType(selectedMode);
      const nextVisibility = toVisibility(selectedMode, visibilityMode);
      const nextOpenAt = isCapsuleMode ? `${releaseDate}T00:00:00+09:00` : null;
      const createPayload: CreateContentPayload =
        contentType === 'MESSAGE'
          ? {
              type: 'MESSAGE',
              title: trimmedTitle,
              body_md: content,
              receiver_ids: selectedMemberIds,
            }
          : contentType === 'CAPSULE'
            ? {
                type: 'CAPSULE',
                title: trimmedTitle,
                body_md: content,
                open_at: nextOpenAt,
              }
            : {
                type: 'RECORD',
                title: trimmedTitle,
                body_md: content,
                visibility: nextVisibility,
                connection_id: visibilityMode === 'partial' ? effectiveConnectionId : null,
              };

      const contentId =
        isEditMode && editContentId
          ? editContentId
          : String(
              (
                await createContentMutation.mutateAsync(createPayload)
              ).id,
            );

      if (!isEditMode) {
        createdId = contentId;
      }

      let finalBody = content;

      if (referencedPendingImages.length > 0) {
        failedStage = 'upload';
        const uploads = await contentService.uploadMedia(
          contentId,
          referencedPendingImages.map((image) => image.file),
          referencedPendingImages.map((_image, index) => index),
        );

        const uploadedByOrder = new Map(uploads.map((item) => [item.sort_order, item.file_url]));

        finalBody = referencedPendingImages.reduce((nextBody, image, index) => {
          const uploadedUrl = uploadedByOrder.get(index);
          return uploadedUrl ? nextBody.split(image.previewUrl).join(uploadedUrl) : nextBody;
        }, content);
      }

      failedStage = 'finalize';
      await Promise.all([
        retrySubmitStep(
          () =>
            contentService.update(contentId, {
              title: trimmedTitle,
              body_md: finalBody,
              visibility: nextVisibility,
              open_at: nextOpenAt,
            }),
          2,
          900,
        ),
        retrySubmitStep(() => syncPermissions(contentId, permissions, editingPermissions), 2, 900),
      ]);

      toast.success(isEditMode ? '게시글을 수정했습니다.' : '이야기가 등록되었습니다.');
      router.replace(isEditMode ? `/story/${contentId}` : '/story');
      router.refresh();
    } catch (error) {
      if (createdId && failedStage !== 'create') {
        toast.warn(
          '글은 생성되었지만 일부 이미지 전송이 완료되지 않았습니다. 목록으로 이동합니다.',
        );
        router.replace('/story');
        router.refresh();
        return;
      }

      toast.error(getSubmitErrorMessage(error, failedStage));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderRecipientSelector = () => (
    <S.MemberSearchArea
      ref={memberSearchAreaRef}
      onFocusCapture={() => setIsMemberSearchOpen(true)}
      onBlurCapture={handleMemberSearchBlur}
    >
      <S.SelectedMemberInputShell>
        <S.SearchIconWrap>
          <Search size={20} strokeWidth={2} />
        </S.SearchIconWrap>
        <S.SelectedMemberTokenScroller>
          <S.SelectedMemberTokenList>
            {selectedMembers.map((member) => (
              <S.SelectedMemberToken key={member.userId}>
                <span>{member.nickname}</span>
                <button
                  type="button"
                  onClick={() => toggleMember(member.userId)}
                  aria-label={`${member.nickname} 선택 해제`}
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </S.SelectedMemberToken>
            ))}
            <S.MemberSearchInput
              value={memberQuery}
              onChange={(event) => setMemberQuery(event.target.value)}
              onFocus={() => setIsMemberSearchOpen(true)}
              placeholder="이름으로 검색"
              aria-label="이름으로 검색"
            />
          </S.SelectedMemberTokenList>
        </S.SelectedMemberTokenScroller>
      </S.SelectedMemberInputShell>

      {isMemberSearchOpen ? (
        <S.MemberListPanel>
          {visibleMembers.length > 0 ? (
            visibleMembers.map((member) => {
              const isSelected = selectedMemberIds.includes(member.userId);

              return (
                <S.MemberRow
                  key={member.userId}
                  type="button"
                  $selected={isSelected}
                  onClick={() => toggleMember(member.userId)}
                >
                  <S.MemberCheckBox $selected={isSelected}>
                    {isSelected ? <Check size={20} strokeWidth={3} /> : null}
                  </S.MemberCheckBox>
                  <S.MemberAvatar>
                    <UserRound size={20} strokeWidth={2.5} />
                  </S.MemberAvatar>
                  <S.MemberName>{member.nickname}</S.MemberName>
                  <S.MemberTagList>
                    {member.groups.map((group) => (
                      <S.MemberTag key={`${member.userId}-${group}`}>{group}</S.MemberTag>
                    ))}
                  </S.MemberTagList>
                </S.MemberRow>
              );
            })
          ) : (
            <S.MemberEmptyState>검색 결과가 없습니다.</S.MemberEmptyState>
          )}
        </S.MemberListPanel>
      ) : null}
    </S.MemberSearchArea>
  );

  return (
    <S.ScrollFrame>
      <S.Inner>
        <S.Shell>
          <S.HeadingGroup>
            <S.Heading>{selectedWriteOption.title}</S.Heading>
            <S.Accent $background={selectedWriteOption.accentGradient} />
          </S.HeadingGroup>

          {isCapsuleMode ? (
            <S.CapsuleMetaSection>
              <S.CapsuleMetaRow>
                <S.CapsuleMetaLabel>공개 날짜</S.CapsuleMetaLabel>
                <S.DateField>
                  <CalendarDays size={18} strokeWidth={2} />
                  <S.DateFieldValue>{releaseDate}</S.DateFieldValue>
                  <S.DateInput
                    type="date"
                    value={releaseDate}
                    min={minimumReleaseDate}
                    onChange={(event) => setReleaseDate(event.target.value)}
                    aria-label="공개 날짜"
                  />
                </S.DateField>
              </S.CapsuleMetaRow>

              <S.CapsuleMetaRow>
                <S.CapsuleMetaLabel>받는 사람</S.CapsuleMetaLabel>
                <S.CapsuleRecipientField>{renderRecipientSelector()}</S.CapsuleRecipientField>
              </S.CapsuleMetaRow>
            </S.CapsuleMetaSection>
          ) : isMessageMode ? (
            <S.CapsuleMetaSection>
              <S.CapsuleMetaRow>
                <S.CapsuleMetaLabel>받는 사람</S.CapsuleMetaLabel>
                <S.CapsuleRecipientField>{renderRecipientSelector()}</S.CapsuleRecipientField>
              </S.CapsuleMetaRow>
            </S.CapsuleMetaSection>
          ) : (
            <S.VisibilitySection>
              <S.VisibilityRow>
                <S.VisibilityLabel>공개 범위</S.VisibilityLabel>
                <S.VisibilityChipGroup>
                  {visibilityOptions.map((option) => (
                    <S.VisibilityChip
                      key={option.key}
                      type="button"
                      $active={visibilityMode === option.key}
                      onClick={() => setVisibilityMode(option.key)}
                    >
                      {option.label}
                    </S.VisibilityChip>
                  ))}
                </S.VisibilityChipGroup>
              </S.VisibilityRow>

              {visibilityMode === 'partial' ? (
                <S.PartialSharePanel>
                  <S.PartialSection>
                    <S.PartialSectionTitle>그룹으로 선택</S.PartialSectionTitle>
                    <S.GroupChipGroup>
                      {connections.map((connection) => (
                        <S.GroupChip
                          key={connection.id}
                          type="button"
                          $active={effectiveConnectionId === connection.id}
                          onClick={() => setSelectedConnectionId(connection.id)}
                        >
                          {connection.name}
                        </S.GroupChip>
                      ))}
                    </S.GroupChipGroup>
                  </S.PartialSection>

                  <S.PartialSection>
                    <S.PartialSectionTitle>이름으로 검색</S.PartialSectionTitle>
                    {renderRecipientSelector()}
                  </S.PartialSection>
                </S.PartialSharePanel>
              ) : null}
            </S.VisibilitySection>
          )}

          <S.EditorFrame>
            <S.AboveEditorRow>
              <S.TabRow>
                <S.TabButton
                  type="button"
                  $active={activeTab === 'edit'}
                  onClick={() => setActiveTab('edit')}
                >
                  편집
                </S.TabButton>
                <S.TabButton
                  type="button"
                  $active={activeTab === 'preview'}
                  onClick={() => setActiveTab('preview')}
                >
                  미리보기
                </S.TabButton>
              </S.TabRow>
              <S.ToolbarBox>
                {toolbarActions.map((action, index) => (
                  <S.ToolbarGroup key={action.label}>
                    {toolbarGroupBreaks.has(index) ? <S.ToolbarDivider /> : null}
                    <S.ToolbarButton
                      type="button"
                      aria-label={action.label}
                      title={action.label}
                      onClick={() =>
                        action.label === 'Image' ? openImageDialog() : insertSyntax(action.syntax)
                      }
                    >
                      <action.icon size={18} strokeWidth={2} />
                    </S.ToolbarButton>
                  </S.ToolbarGroup>
                ))}
              </S.ToolbarBox>
            </S.AboveEditorRow>

            {activeTab === 'edit' ? (
              <S.BodyArea>
                <S.TitleRow>
                  <S.TitleLabel>제목</S.TitleLabel>
                  <S.TitleInput
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="제목을 입력해 주세요."
                    aria-label="제목"
                  />
                </S.TitleRow>

                <S.EditorRow>
                  <S.LineGutter ref={lineColumnRef} aria-hidden="true">
                    <S.LineColumn>
                      {lineNumbers.map((lineNumber) => (
                        <S.LineNumber key={lineNumber}>{lineNumber}</S.LineNumber>
                      ))}
                    </S.LineColumn>
                  </S.LineGutter>

                  <S.EditorPanel>
                    <S.EditorScrollArea
                      onScroll={(event) => syncLineColumn(event.currentTarget.scrollTop)}
                    >
                      <S.MarkdownTextarea
                        ref={textareaRef}
                        value={content}
                        onChange={(event) => setContent(event.target.value)}
                        placeholder="본문을 Markdown으로 작성해 주세요."
                        aria-label="본문"
                        spellCheck={false}
                      />
                    </S.EditorScrollArea>
                  </S.EditorPanel>
                </S.EditorRow>
              </S.BodyArea>
            ) : (
              <S.PreviewBodyArea>
                <S.PreviewOnlyPanel
                  dangerouslySetInnerHTML={{
                    __html: previewHtml || '<p>미리보기 내용이 여기에 표시됩니다.</p>',
                  }}
                />
              </S.PreviewBodyArea>
            )}
          </S.EditorFrame>

          <input
            ref={imageInputRef}
            type="file"
            accept={IMAGE_FILE_ACCEPT}
            hidden
            onChange={(event) => {
              handleImageFileSelected(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />

          {isImageDialogOpen ? (
            <S.ImageDialogOverlay onClick={closeImageDialog}>
              <S.ImageDialog
                onClick={(event) => event.stopPropagation()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsImageDragActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    return;
                  }
                  setIsImageDragActive(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsImageDragActive(false);
                  handleImageFileSelected(event.dataTransfer.files?.[0] ?? null);
                }}
              >
                <S.ImageDialogHeader>
                  <S.ImageDialogTitle>이미지 추가</S.ImageDialogTitle>
                  <S.ImageDialogClose type="button" onClick={closeImageDialog}>
                    <X size={18} strokeWidth={2.2} />
                  </S.ImageDialogClose>
                </S.ImageDialogHeader>

                <S.ImageDropZone
                  $active={isImageDragActive}
                  onClick={() => imageInputRef.current?.click()}
                >
                  {selectedImagePreviewUrl ? (
                    <S.ImageDropPreview
                      src={selectedImagePreviewUrl}
                      alt={imageAlt || '미리보기'}
                    />
                  ) : (
                    <>
                      <ImageIcon size={28} strokeWidth={1.8} />
                      <strong>이미지를 올려놓거나 선택해 주세요.</strong>
                      <span>클릭해서 파일을 고르거나 드래그 앤 드롭할 수 있습니다.</span>
                    </>
                  )}
                </S.ImageDropZone>

                <S.ImageFieldGrid>
                  <S.ImageField>
                    <S.ImageFieldLabel>?ㅻ챸</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      value={imageAlt}
                      onChange={(event) => setImageAlt(event.target.value)}
                      placeholder="이미지 설명"
                    />
                  </S.ImageField>
                  <S.ImageField>
                    <S.ImageFieldLabel>너비</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      inputMode="numeric"
                      value={imageWidth}
                      onChange={(event) => setImageWidth(event.target.value.replace(/\D/g, ''))}
                      placeholder="320"
                    />
                  </S.ImageField>
                  <S.ImageField>
                    <S.ImageFieldLabel>높이</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      inputMode="numeric"
                      value={imageHeight}
                      onChange={(event) => setImageHeight(event.target.value.replace(/\D/g, ''))}
                      placeholder="180"
                    />
                  </S.ImageField>
                </S.ImageFieldGrid>

                <S.ImageDialogHint>
                  본문에는 `![설명|320x180](이미지URL)` 형식으로 들어가고 저장 시 업로드 URL로
                  교체됩니다.
                </S.ImageDialogHint>
                <S.ImageDialogHint>지원 형식: JPG, JPEG, PNG, GIF, WebP</S.ImageDialogHint>

                <S.ImageDialogActions>
                  <S.ImageDialogSecondary type="button" onClick={closeImageDialog}>
                    취소
                  </S.ImageDialogSecondary>
                  <S.ImageDialogPrimary type="button" onClick={confirmImageInsert}>
                    본문에 추가
                  </S.ImageDialogPrimary>
                </S.ImageDialogActions>
              </S.ImageDialog>
            </S.ImageDialogOverlay>
          ) : null}

          {activeTab === 'edit' ? (
            <S.Hint>
              <span>*</span> 엔터나 스페이스바를 두 번 입력해야 줄바꿈이 됩니다.
            </S.Hint>
          ) : null}

          <S.Footer>
            <S.CancelButton
              type="button"
              onClick={() =>
                router.push(isEditMode && editContentId ? `/story/${editContentId}` : '/story')
              }
            >
              취소하기
            </S.CancelButton>
            <S.SubmitButton
              type="button"
              onClick={handleSubmit}
              disabled={createContentMutation.isPending || isSubmitting || isEditStoryLoading}
            >
              {isSubmitting ? '저장 중...' : isEditMode ? '수정하기' : '등록하기'}
            </S.SubmitButton>
          </S.Footer>
        </S.Shell>
      </S.Inner>
    </S.ScrollFrame>
  );
};

const StoryWriteFallback = () => (
  <CenteredPageWrapper>
    <S.ScrollFrame>
      <S.Inner>
        <S.Shell />
      </S.Inner>
    </S.ScrollFrame>
  </CenteredPageWrapper>
);

export default function StoryWritePage() {
  return (
    <Suspense fallback={<StoryWriteFallback />}>
      <StoryWriteContent />
    </Suspense>
  );
}
