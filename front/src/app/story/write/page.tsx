'use client';

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
} from 'react';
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
import {
  useAllConnectionMembersQuery,
  useConnectionMembersQuery,
  useConnectionsQuery,
  useCreateContentMutation,
} from '@/hooks/queries/story';
import type { ConnectionMember } from '@/types/connection';
import type { ContentRole, ContentType, ContentVisibility } from '@/types/content';
import { writeOptionMap, type WriteMode } from '../writeOptions';
import * as S from './write.style';

type VisibilityMode = 'all' | 'private' | 'partial';
type EditorTab = 'edit' | 'preview';

type SelectableMember = {
  userId: string;
  nickname: string;
  groups: string[];
};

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
  { label: 'Bold', syntax: '**굵은 텍스트**', icon: Bold },
  { label: 'Italic', syntax: '_기울인 텍스트_', icon: Italic },
  { label: 'Strike', syntax: '~~취소선 텍스트~~', icon: Strikethrough },
  { label: 'List', syntax: '- 목록 항목', icon: List },
  { label: 'Quote', syntax: '> 인용문', icon: Quote },
  { label: 'Link', syntax: '[링크 텍스트](https://example.com)', icon: Link2 },
  {
    label: 'Image',
    syntax: '![이미지 설명](https://example.com/image.jpg)',
    icon: ImageIcon,
  },
  { label: 'Divider', syntax: '---', icon: Minus },
  { label: 'Code', syntax: '`코드`', icon: Code2 },
] as const;

const toolbarGroupBreaks = new Set([4, 7, 9, 11]);

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const renderMarkdown = (value: string) => {
  const escaped = escapeHtml(value);
  const lines = escaped.split('\n');
  const html: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
  };

  const inline = (line: string) =>
    line
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/_([^_]+)_/g, '<em>$1</em>')
      .replace(
        /\[([^\]]+)\]\(([^)]+)\)/g,
        '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
      )
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      return;
    }

    if (line.startsWith('- ')) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${inline(line.slice(2))}</li>`);
      return;
    }

    closeList();

    if (line.startsWith('#### ')) {
      html.push(`<h4>${inline(line.slice(5))}</h4>`);
      return;
    }

    if (line.startsWith('### ')) {
      html.push(`<h3>${inline(line.slice(4))}</h3>`);
      return;
    }

    if (line.startsWith('## ')) {
      html.push(`<h2>${inline(line.slice(3))}</h2>`);
      return;
    }

    if (line.startsWith('# ')) {
      html.push(`<h1>${inline(line.slice(2))}</h1>`);
      return;
    }

    if (line.startsWith('> ')) {
      html.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      return;
    }

    if (line === '---') {
      html.push('<hr />');
      return;
    }

    html.push(`<p>${inline(line)}</p>`);
  });

  closeList();
  return html.join('');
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

const toVisibility = (
  mode: WriteMode,
  visibilityMode: VisibilityMode,
): ContentVisibility => {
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

const mapMembers = (
  members: ConnectionMember[],
  groupName: string,
): SelectableMember[] =>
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

const StoryWriteContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lineColumnRef = useRef<HTMLDivElement | null>(null);
  const memberSearchAreaRef = useRef<HTMLDivElement | null>(null);

  const rawMode = searchParams.get('mode');
  const selectedMode: WriteMode =
    rawMode === 'message' || rawMode === 'capsule' ? rawMode : 'diary';
  const selectedWriteOption = writeOptionMap[selectedMode];
  const isCapsuleMode = selectedMode === 'capsule';
  const isMessageMode = selectedMode === 'message';

  const { data: connections = [] } = useConnectionsQuery();
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const allMembersQuery = useAllConnectionMembersQuery(connections.map((connection) => connection.id));
  const createContentMutation = useCreateContentMutation();

  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>('all');
  const [activeTab, setActiveTab] = useState<EditorTab>('edit');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [isMemberSearchOpen, setIsMemberSearchOpen] = useState(false);
  const [releaseDate, setReleaseDate] = useState('2026-01-01');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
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
    () =>
      mapMembers(
        currentConnectionMembersQuery.data?.items ?? [],
        currentConnectionName,
      ),
    [currentConnectionMembersQuery.data?.items, currentConnectionName],
  );

  const sourceMembers = isCapsuleMode || isMessageMode
    ? allSelectableMembers
    : selectedConnectionMembers;

  const visibleMembers = useMemo(() => {
    const query = memberQuery.trim().toLowerCase();

    return sourceMembers.filter((member) => {
      if (!query) {
        return true;
      }

      return (
        member.nickname.toLowerCase().includes(query) ||
        member.groups.some((group) => group.toLowerCase().includes(query))
      );
    });
  }, [memberQuery, sourceMembers]);

  const selectedMembers = useMemo(
    () => sourceMembers.filter((member) => selectedMemberIds.includes(member.userId)),
    [selectedMemberIds, sourceMembers],
  );

  const lineCount = Math.max(content.split('\n').length, 1);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );
  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea || activeTab !== 'edit') {
      return;
    }

    textarea.style.height = 'auto';
    const viewportHeight = textarea.parentElement?.clientHeight ?? 0;
    textarea.style.height = `${Math.max(textarea.scrollHeight, viewportHeight)}px`;
  }, [activeTab, content]);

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

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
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
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      toast.error('제목을 입력해 주세요.');
      return;
    }

    if ((isMessageMode || isCapsuleMode || visibilityMode === 'partial') && selectedMemberIds.length === 0) {
      toast.error('대상을 한 명 이상 선택해 주세요.');
      return;
    }

    const role: ContentRole = isMessageMode || isCapsuleMode ? 'RECEIVER' : 'VIEWER';

    try {
      const created = await createContentMutation.mutateAsync({
        type: toContentType(selectedMode),
        title: trimmedTitle,
        body_md: content,
        visibility: toVisibility(selectedMode, visibilityMode),
        open_at: isCapsuleMode ? `${releaseDate}T00:00:00+09:00` : null,
        permissions:
          isMessageMode || isCapsuleMode || visibilityMode === 'partial'
            ? selectedMemberIds.map((userId) => ({
                user_id: userId,
                role,
              }))
            : [],
      });

      toast.success('이야기를 등록했습니다.');
      router.push(`/story/${String(created.id)}`);
    } catch {
      toast.error('이야기 등록에 실패했습니다.');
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
                      <S.MemberTag key={`${member.userId}-${group}`}>
                        {group}
                      </S.MemberTag>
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
    <CenteredPageWrapper>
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
                  <S.DateInput
                    type="date"
                    value={releaseDate}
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
                      onClick={() => insertSyntax(action.syntax)}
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
                    placeholder="제목을 입력해 주세요"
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
                      onScroll={(event) =>
                        syncLineColumn(event.currentTarget.scrollTop)
                      }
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
                    __html:
                      previewHtml || '<p>미리보기 내용이 여기에 표시됩니다.</p>',
                  }}
                />
              </S.PreviewBodyArea>
            )}
          </S.EditorFrame>

          {activeTab === 'edit' ? (
            <S.Hint>
              <span>*</span> 엔터키 / 스페이스바를 두 번 작성해야 줄바꿈이 됩니다.
            </S.Hint>
          ) : null}

          <S.Footer>
            <S.CancelButton type="button" onClick={() => router.push('/story')}>
              취소하기
            </S.CancelButton>
            <S.SubmitButton
              type="button"
              onClick={handleSubmit}
              disabled={createContentMutation.isPending}
            >
              {createContentMutation.isPending ? '등록 중...' : '등록하기'}
            </S.SubmitButton>
          </S.Footer>
        </S.Shell>
      </S.Inner>
    </CenteredPageWrapper>
  );
};

const StoryWriteFallback = () => (
  <CenteredPageWrapper>
    <S.Inner>
      <S.Shell />
    </S.Inner>
  </CenteredPageWrapper>
);

export default function StoryWritePage() {
  return (
    <Suspense fallback={<StoryWriteFallback />}>
      <StoryWriteContent />
    </Suspense>
  );
}
