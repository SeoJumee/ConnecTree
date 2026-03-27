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
import type { ContentDetail, ContentPermission, ContentRole, ContentType, ContentVisibility } from '@/types/content';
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
    syntax: '![?대?吏 ?ㅻ챸|320x180](https://example.com/image.jpg)',
    icon: ImageIcon,
  },
  { label: 'Divider', syntax: '---', icon: Minus },
  { label: 'Code', syntax: '`肄붾뱶`', icon: Code2 },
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
        return '?깅줉 ?붿껌???ㅻ옒 嫄몃━怨??덉뒿?덈떎. ?쒕쾭 泥섎━ ?쒓컙???뺤씤??二쇱꽭??';
      }

      if (stage === 'upload') {
        return '?대?吏 ?낅줈???④퀎?먯꽌 ?쒓컙??珥덇낵?먯뒿?덈떎. ?대?吏 ?⑸웾??以꾩뿬???ㅼ떆 ?쒕룄??二쇱꽭??';
      }

      return '湲? ?앹꽦?먯?留??꾩냽 ???以??쒓컙??珥덇낵?먯뒿?덈떎.';
    }

    if (status) {
      return `?깅줉 以??ㅻ쪟媛 諛쒖깮?덉뒿?덈떎. (${status})`;
    }
  }

  return '?댁빞湲??깅줉???ㅽ뙣?덉뒿?덈떎.';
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
  const [releaseDate, setReleaseDate] = useState('2026-01-01');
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
    connections.find((connection) => connection.id === effectiveConnectionId)?.name ?? '紐⑥엫';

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

  const lineCount = Math.max(content.split('\n').length, 1);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );
  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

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
      toast.error('?대?吏 ?뚯씪留??좏깮?????덉뒿?덈떎.');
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
      toast.error('?낅줈?쒗븷 ?대?吏瑜??좏깮??二쇱꽭??');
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
      toast.error('?쒕ぉ???낅젰??二쇱꽭??');
      return;
    }

    if (
      (isMessageMode || isCapsuleMode || visibilityMode === 'partial') &&
      selectedMemberIds.length === 0
    ) {
      toast.error('??곸쓣 ??紐??댁긽 ?좏깮??二쇱꽭??');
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
      toast.error('泥⑤? ?대?吏 珥앺빀? 25MB ?댄븯濡?留욎떠 二쇱꽭??');
      return;
    }

    setIsSubmitting(true);
    let createdId: string | null = null;
    let failedStage: 'create' | 'upload' | 'finalize' = 'create';

    try {
      const contentId = isEditMode && editContentId
        ? editContentId
        : String(
            (
              await createContentMutation.mutateAsync({
                type: toContentType(selectedMode),
                title: trimmedTitle,
                body_md: '',
                visibility: toVisibility(selectedMode, visibilityMode),
                connection_id:
                  !isMessageMode && !isCapsuleMode && visibilityMode === 'partial'
                    ? effectiveConnectionId
                    : null,
                open_at: isCapsuleMode ? `${releaseDate}T00:00:00+09:00` : null,
              })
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
              visibility: toVisibility(selectedMode, visibilityMode),
              open_at: isCapsuleMode ? `${releaseDate}T00:00:00+09:00` : null,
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
        toast.warn('湲? ?앹꽦?먯?留??쇰? ?꾩냽 ??μ씠 ?꾨즺?섏? ?딆븯?듬땲?? 紐⑸줉?쇰줈 ?대룞?⑸땲??');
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
                  aria-label={`${member.nickname} ?좏깮 ?댁젣`}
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
            <S.MemberEmptyState>寃??寃곌낵媛 ?놁뒿?덈떎.</S.MemberEmptyState>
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
                <S.CapsuleMetaLabel>怨듦컻 ?좎쭨</S.CapsuleMetaLabel>
                <S.DateField>
                  <CalendarDays size={18} strokeWidth={2} />
                  <S.DateInput
                    type="date"
                    value={releaseDate}
                    onChange={(event) => setReleaseDate(event.target.value)}
                    aria-label="怨듦컻 ?좎쭨"
                  />
                </S.DateField>
              </S.CapsuleMetaRow>

              <S.CapsuleMetaRow>
                <S.CapsuleMetaLabel>諛쏅뒗 ?щ엺</S.CapsuleMetaLabel>
                <S.CapsuleRecipientField>{renderRecipientSelector()}</S.CapsuleRecipientField>
              </S.CapsuleMetaRow>
            </S.CapsuleMetaSection>
          ) : isMessageMode ? (
            <S.CapsuleMetaSection>
              <S.CapsuleMetaRow>
                <S.CapsuleMetaLabel>諛쏅뒗 ?щ엺</S.CapsuleMetaLabel>
                <S.CapsuleRecipientField>{renderRecipientSelector()}</S.CapsuleRecipientField>
              </S.CapsuleMetaRow>
            </S.CapsuleMetaSection>
          ) : (
            <S.VisibilitySection>
              <S.VisibilityRow>
                <S.VisibilityLabel>怨듦컻 踰붿쐞</S.VisibilityLabel>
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
                    <S.PartialSectionTitle>洹몃９?쇰줈 ?좏깮</S.PartialSectionTitle>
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
                  ?몄쭛
                </S.TabButton>
                <S.TabButton
                  type="button"
                  $active={activeTab === 'preview'}
                  onClick={() => setActiveTab('preview')}
                >
                  誘몃━蹂닿린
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
                  <S.TitleLabel>?쒕ぉ</S.TitleLabel>
                  <S.TitleInput
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="제목을 입력해 주세요."
                    aria-label="?쒕ぉ"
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
                        placeholder="蹂몃Ц??Markdown?쇰줈 ?묒꽦??二쇱꽭??"
                        aria-label="蹂몃Ц"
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
                    __html: previewHtml || '<p>誘몃━蹂닿린 ?댁슜???ш린???쒖떆?⑸땲??</p>',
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
                  <S.ImageDialogTitle>?대?吏 異붽?</S.ImageDialogTitle>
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
                      alt={imageAlt || '誘몃━蹂닿린'}
                    />
                  ) : (
                    <>
                      <ImageIcon size={28} strokeWidth={1.8} />
                      <strong>?대?吏瑜??щ젮?볤굅???좏깮?섏꽭??</strong>
                      <span>?대┃?댁꽌 ?뚯씪??怨좊Ⅴ嫄곕굹 ?쒕옒洹????쒕∼?????덉뒿?덈떎.</span>
                    </>
                  )}
                </S.ImageDropZone>

                <S.ImageFieldGrid>
                  <S.ImageField>
                    <S.ImageFieldLabel>?ㅻ챸</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      value={imageAlt}
                      onChange={(event) => setImageAlt(event.target.value)}
                      placeholder="?대?吏 ?ㅻ챸"
                    />
                  </S.ImageField>
                  <S.ImageField>
                    <S.ImageFieldLabel>?덈퉬</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      inputMode="numeric"
                      value={imageWidth}
                      onChange={(event) => setImageWidth(event.target.value.replace(/\D/g, ''))}
                      placeholder="320"
                    />
                  </S.ImageField>
                  <S.ImageField>
                    <S.ImageFieldLabel>?믪씠</S.ImageFieldLabel>
                    <S.ImageFieldInput
                      inputMode="numeric"
                      value={imageHeight}
                      onChange={(event) => setImageHeight(event.target.value.replace(/\D/g, ''))}
                      placeholder="180"
                    />
                  </S.ImageField>
                </S.ImageFieldGrid>

                <S.ImageDialogHint>
                  蹂몃Ц?먮뒗 `![?ㅻ챸|320x180](?대?吏URL)` ?뺤떇?쇰줈 ?ㅼ뼱媛怨???????낅줈??URL濡?
                  援먯껜?⑸땲??
                </S.ImageDialogHint>
                <S.ImageDialogHint>吏???щ㎎: JPG, JPEG, PNG, GIF, WebP</S.ImageDialogHint>

                <S.ImageDialogActions>
                  <S.ImageDialogSecondary type="button" onClick={closeImageDialog}>
                    痍⑥냼
                  </S.ImageDialogSecondary>
                  <S.ImageDialogPrimary type="button" onClick={confirmImageInsert}>
                    蹂몃Ц??異붽?
                  </S.ImageDialogPrimary>
                </S.ImageDialogActions>
              </S.ImageDialog>
            </S.ImageDialogOverlay>
          ) : null}

          {activeTab === 'edit' ? (
            <S.Hint>
              <span>*</span> ?뷀꽣??/ ?ㅽ럹?댁뒪諛붾? ??踰??묒꽦?댁빞 以꾨컮轅덉씠 ?⑸땲??
            </S.Hint>
          ) : null}

          <S.Footer>
            <S.CancelButton
              type="button"
              onClick={() => router.push(isEditMode && editContentId ? `/story/${editContentId}` : '/story')}
            >
              취소하기
            </S.CancelButton>
            <S.SubmitButton
              type="button"
              onClick={handleSubmit}
              disabled={createContentMutation.isPending || isSubmitting || isEditStoryLoading}
            >
              {isSubmitting ? '???以?..' : isEditMode ? '?섏젙?섍린' : '?깅줉?섍린'}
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
