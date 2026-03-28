import styled from 'styled-components';

export const ScrollFrame = styled.div`
  width: 100%;
  margin: 0 auto;
  min-width: 850px;
  max-width: 1200px;
  padding: 20px 6rem;
  display: flex;
  justify-content: center;

  overflow-x: auto;
  overflow-y: visible;
`;

export const Inner = styled.div`
  width: 100%;
  padding-bottom: 0.25rem;
`;

export const Shell = styled.section`
  width: 100%;
  min-width: 768px;
  background: #ffffff;
  border: 1px solid #edf0f3;
  border-radius: 1.15rem;
  box-shadow: 0 14px 40px rgba(15, 23, 42, 0.05);
  padding: 1.8rem 2rem 1.5rem;
`;

export const HeadingGroup = styled.div`
  display: inline-flex;
  flex-direction: column;
  align-items: stretch;
`;

export const Heading = styled.h1`
  color: #24292f;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.03em;
`;

export const Accent = styled.div<{ $background: string }>`
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: ${({ $background }) => $background};
  margin-top: 0.35rem;
`;

export const VisibilityRow = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

export const VisibilitySection = styled.section`
  margin-top: 1.8rem;
`;

export const CapsuleMetaSection = styled.section`
  margin-top: 1.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
`;

export const CapsuleMetaRow = styled.div`
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
`;

export const CapsuleMetaLabel = styled.span`
  color: #1f2937;
  font-size: 1rem;
  font-weight: 700;
  line-height: 2.8rem;
`;

export const DateField = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  width: min(100%, 320px);
  min-height: 2.8rem;
  border: 1px solid #aeb4bb;
  border-radius: 1rem;
  background: #ffffff;
  color: #9aa0a8;
  padding: 0 0.75rem;
  cursor: pointer;

  svg {
    pointer-events: none;
    flex-shrink: 0;
  }
`;

export const DateFieldValue = styled.span`
  color: #6b7280;
  font-size: 0.92rem;
  font-weight: 500;
  pointer-events: none;
`;

export const DateInput = styled.input`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  outline: none;
  opacity: 0;
  background: transparent;
  cursor: pointer;
  z-index: 1;

  &::-webkit-calendar-picker-indicator {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    cursor: pointer;
  }
`;

export const CapsuleRecipientField = styled.div`
  min-width: 0;
`;

export const VisibilityLabel = styled.span`
  color: #1f2937;
  font-size: 1rem;
  font-weight: 700;
`;

export const VisibilityChipGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

export const VisibilityChip = styled.button<{ $active?: boolean }>`
  border-radius: 999px;
  border: 1px solid ${({ $active }) => ($active ? '#98d6a3' : '#ccd2da')};
  background: ${({ $active }) => ($active ? '#eaf8ec' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#2f9c44' : '#666f7a')};
  padding: 0.35rem 0.88rem;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
`;

export const PartialSharePanel = styled.section`
  position: relative;
  margin-top: 1.15rem;
  border: 1px solid #e2e7ec;
  border-radius: 1.45rem;
  background: #ffffff;
  padding: 1.45rem 1.45rem;
`;

export const PartialSection = styled.div`
  & + & {
    margin-top: 1.35rem;
  }
`;

export const MemberSearchArea = styled.div`
  position: relative;
`;

export const PartialSectionTitle = styled.h3`
  color: #2c3138;
  font-size: 0.98rem;
  font-weight: 700;
  margin-bottom: 0.85rem;
`;

export const GroupChipGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 0.65rem;
`;

export const GroupChip = styled.button<{ $active?: boolean }>`
  border-radius: 999px;
  border: 1px solid ${({ $active }) => ($active ? '#9aefab' : '#aeb4bb')};
  background: ${({ $active }) => ($active ? '#edfff0' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#16902b' : '#8f969d')};
  min-width: 80px;
  padding: 0.42rem 1rem;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
`;

export const SelectedMemberInputShell = styled.div`
  display: flex;
  align-items: center;
  gap: 0.85rem;
  border: 1px solid #aeb4bb;

  border-radius: 1.25rem;
  background: #ffffff;
  padding: 0.5rem 0.75rem;
`;

export const SearchIconWrap = styled.div`
  color: #999ea5;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const SelectedMemberTokenScroller = styled.div`
  flex: 1 1 auto;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
`;

export const SelectedMemberTokenList = styled.div`
  display: flex;
  align-items: center;
  gap: 0.7rem;
  min-width: max-content;
  width: max-content;
  padding-bottom: 0.15rem;
`;

export const SelectedMemberToken = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border-radius: 999px;
  border: 1px solid #93f0a3;
  background: #ffffff;
  color: #1d952f;
  padding: 0.45rem 0.8rem 0.45rem 1rem;
  font-size: 0.8rem;
  font-weight: 700;

  button {
    border: 0;
    background: transparent;
    color: inherit;
    padding: 0;
    display: inline-flex;
    align-items: center;
    cursor: pointer;
  }
`;

export const MemberSearchInput = styled.input`
  flex: 0 0 160px;
  min-width: 160px;
  border: 0;
  outline: none;
  background: transparent;
  color: #3d434b;
  font-size: 0.86rem;
  padding: 0.4rem 0;

  &::placeholder {
    color: #c3c8cf;
  }
`;

export const MemberListPanel = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 0.6rem);
  border-radius: 1.3rem;
  background: #ffffff;
  box-shadow: 0 10px 24px rgba(32, 37, 45, 0.22);
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  z-index: 2;
`;

export const MemberEmptyState = styled.div`
  border-radius: 1rem;
  background: #f8f8f8;
  color: #7b838c;
  font-size: 0.92rem;
  font-weight: 600;
  text-align: center;
  padding: 1.4rem 1rem;
`;

export const MemberRow = styled.button<{ $selected?: boolean }>`
  width: 100%;
  border: 1px solid ${({ $selected }) => ($selected ? '#97f1a7' : 'transparent')};
  border-radius: 1rem;
  background: ${({ $selected }) => ($selected ? '#ecfbef' : '#f8f8f8')};
  padding: 0.5rem 0.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
  text-align: left;
`;

export const MemberCheckBox = styled.div<{ $selected?: boolean }>`
  width: 30px;
  height: 30px;
  border-radius: 0.7rem;
  border: 1px solid ${({ $selected }) => ($selected ? '#0fce00' : '#ced4db')};
  background: ${({ $selected }) => ($selected ? '#0fce00' : '#ffffff')};
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
`;

export const MemberAvatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: #ebedf0;
  color: #666b73;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
`;

export const MemberName = styled.span`
  color: #363b42;
  font-size: 0.85rem;
  font-weight: 700;
  flex: 0 0 auto;
`;

export const MemberTagList = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

export const MemberTag = styled.span`
  border-radius: 0.7rem;
  background: #f4f4f4;
  color: #6d7279;
  padding: 0.36rem 0.62rem;
  font-size: 0.82rem;
  font-weight: 700;
`;

export const AboveEditorRow = styled.section`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  border-bottom: 1px solid #e2e7ec;
`;

export const ToolbarBox = styled.div`
  display: flex;
  align-items: center;
  gap: 0.15rem;
  border: 1px solid #e2e7ec;
  background: #ffffff;
  color: #c6ccd3;
  padding: 0.4rem 0.6rem;
  margin-bottom: -1px;
`;

export const ToolbarGroup = styled.div`
  display: flex;
  align-items: center;
`;

export const ToolbarDivider = styled.div`
  width: 1px;
  height: 1.3rem;
  margin: 0 0.45rem;
  background: #dfe4ea;
`;

export const ToolbarButton = styled.button`
  border: 0;
  background: transparent;
  color: #c6ccd3;
  padding: 0.28rem 0.4rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    color: #7a828d;
  }
`;

export const EditorFrame = styled.section`
  width: 100%;
  margin-top: 1.5rem;
  background: #ffffff;
`;

export const TabRow = styled.div`
  display: flex;
  align-items: flex-end;
  flex: 1 1 auto;
`;

export const TabButton = styled.button<{ $active?: boolean }>`
  border: 1px solid ${({ $active }) => ($active ? '#e2e7ec' : 'transparent')};
  border-bottom-color: ${({ $active }) => ($active ? '#ffffff' : 'transparent')};
  background: ${({ $active }) => ($active ? '#ffffff' : 'transparent')};
  color: ${({ $active }) => ($active ? '#159f2f' : '#98a1ab')};
  font-size: 0.84rem;
  font-weight: ${({ $active }) => ($active ? 700 : 500)};
  min-width: 92px;
  padding: 0.92rem 1.35rem 0.86rem;
  cursor: pointer;
  margin-left: ${({ $active }) => ($active ? '0' : '0.2rem')};
  margin-bottom: -1px;
  position: relative;
  z-index: ${({ $active }) => ($active ? 1 : 0)};

  &:first-child {
    margin-left: 0;
  }
`;

export const PreviewButton = styled(TabButton)``;

export const BodyArea = styled.div`
  --editor-line-height: 2.25rem;
  --editor-top-padding: 0.4rem;
  --editor-bottom-padding: 0.9rem;
  --editor-gutter-width: 54px;
  --editor-column-gap: 1.1rem;

  border: 1px solid #e2e7ec;
  border-top: 0;
  padding: 1.1rem 1.2rem 1.1rem;
`;

export const PreviewBodyArea = styled.div`
  --editor-line-height: 2.25rem;
  --editor-top-padding: 0.4rem;
  --editor-bottom-padding: 0.9rem;

  border: 1px solid #e2e7ec;
  border-top: 0;
  padding: 0;
`;

export const TitleRow = styled.div`
  display: grid;
  grid-template-columns: var(--editor-gutter-width) minmax(0, 1fr);
  gap: var(--editor-column-gap);
  align-items: start;
`;

export const TitleLabel = styled.div`
  width: var(--editor-gutter-width);
  height: 2.3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9198a1;
  font-size: 0.92rem;
  font-weight: 700;
`;

export const TitleInput = styled.input`
  width: 100%;
  height: 2.3rem;
  border: 1px solid #edf0f4;
  padding: 0 0.8rem;
  font-size: 0.92rem;
  color: #374151;
  outline: none;

  &::placeholder {
    color: #c5cbd3;
  }
`;

export const EditorRow = styled.div`
  display: grid;
  grid-template-columns: var(--editor-gutter-width) minmax(0, 1fr);
  gap: var(--editor-column-gap);
  align-items: start;
  margin-top: 1rem;
`;

export const LineGutter = styled.div`
  height: 360px;
  overflow: hidden;
`;

export const LineColumn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: var(--editor-top-padding) 0 var(--editor-bottom-padding);
`;

export const LineNumber = styled.span`
  display: block;
  width: 100%;
  height: var(--editor-line-height);
  color: #9aa0a8;
  font-size: 0.92rem;
  font-weight: 500;
  line-height: var(--editor-line-height);
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

export const EditorPanel = styled.div`
  min-height: 360px;
  height: 360px;
  border: 1px solid #edf0f4;
  background: #ffffff;
  overflow: hidden;
`;

export const EditorScrollArea = styled.div`
  height: 100%;
  overflow: auto;
`;

export const MarkdownTextarea = styled.textarea.attrs({ wrap: 'off' })`
  width: 100%;
  min-height: 100%;
  border: 0;
  resize: none;
  outline: none;
  overflow-x: auto;
  overflow-y: hidden;
  padding: var(--editor-top-padding) 0.8rem var(--editor-bottom-padding);
  font-family: inherit;
  font-size: 0.98rem;
  line-height: var(--editor-line-height);
  color: #2c3440;
  background: transparent;
  display: block;
  white-space: pre;
  word-break: normal;
  overflow-wrap: normal;

  &::placeholder {
    color: #bcc3cc;
  }
`;

export const PreviewPanel = styled.div`
  height: 100%;
  padding: var(--editor-top-padding) 0.8rem var(--editor-bottom-padding);
  color: #2c3440;
  line-height: var(--editor-line-height);
  overflow-x: auto;
  overflow-y: auto;

  h1,
  h2,
  h3,
  h4 {
    margin: 0 0 0.65rem;
    color: #1f2937;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  h1 {
    font-size: 1.75rem;
  }

  h2 {
    font-size: 1.45rem;
  }

  h3 {
    font-size: 1.2rem;
  }

  h4 {
    font-size: 1.05rem;
  }

  p {
    margin: 0;
    min-height: var(--editor-line-height);
  }

  h1,
  h2,
  h3,
  h4,
  p,
  li,
  blockquote {
    width: max-content;
    min-width: 100%;
    white-space: nowrap;
    word-break: normal;
    overflow-wrap: normal;
  }

  strong {
    font-weight: 700;
  }

  em {
    font-style: italic;
  }

  del {
    text-decoration: line-through;
  }

  code {
    background: #f3f4f6;
    border-radius: 0.35rem;
    padding: 0.12rem 0.35rem;
    font-family: Consolas, monospace;
    font-size: 0.92em;
  }

  a {
    color: #2f9c44;
    text-decoration: underline;
  }

  img {
    display: block;
    max-width: min(100%, 720px);
    height: auto;
    border-radius: 0.8rem;
    margin: 0.7rem 0 1rem;
    object-fit: cover;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
  }

  ul {
    margin: 0 0 0.85rem 1.2rem;
    list-style: disc;
  }

  li {
    margin-bottom: 0.25rem;
  }

  blockquote {
    margin: 0 0 0.9rem;
    border-left: 3px solid #d1d5db;
    padding-left: 0.8rem;
    color: #6b7280;
  }

  hr {
    border: 0;
    border-top: 1px solid #e5e7eb;
    margin: 1rem 0;
  }
`;

export const PreviewOnlyPanel = styled(PreviewPanel)`
  min-height: 360px;
  height: 360px;
  border: 0;
  background: #ffffff;
  padding: 1.1rem 1.2rem;
`;

export const Hint = styled.p`
  margin: 1rem 0 0 69px;
  color: #69707b;
  font-size: 0.78rem;
  font-weight: 500;

  span {
    color: #ef4444;
    margin-right: 0.2rem;
  }
`;

export const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.45rem;
  margin-top: 0.95rem;
`;

export const CancelButton = styled.button`
  border-radius: 0.85rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  color: #4b5563;
  font-size: 0.92rem;
  font-weight: 700;
  padding: 0.78rem 1.45rem;
  cursor: pointer;
`;

export const SubmitButton = styled.button`
  border-radius: 0.85rem;
  border: 0;
  background: linear-gradient(180deg, #1a952d 0%, #117620 100%);
  color: #ffffff;
  font-size: 0.92rem;
  font-weight: 700;
  padding: 0.78rem 1.55rem;
  cursor: pointer;
`;

export const ImageDialogOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(17, 24, 39, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  z-index: 50;
`;

export const ImageDialog = styled.div`
  width: min(560px, 100%);
  border-radius: 1.3rem;
  background: #ffffff;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
  padding: 1.35rem;
`;

export const ImageDialogHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

export const ImageDialogTitle = styled.h3`
  color: #20262d;
  font-size: 1.05rem;
  font-weight: 700;
`;

export const ImageDialogClose = styled.button`
  border: 0;
  background: transparent;
  color: #7b8490;
  padding: 0.2rem;
  display: inline-flex;
  cursor: pointer;
`;

export const ImageDropZone = styled.button<{ $active?: boolean }>`
  width: 100%;
  min-height: 220px;
  margin-top: 1rem;
  border: 1px dashed ${({ $active }) => ($active ? '#18a130' : '#cbd5df')};
  border-radius: 1rem;
  background: ${({ $active }) => ($active ? '#f1fdf3' : '#f8fafc')};
  color: #6b7280;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 1rem;
  cursor: pointer;

  strong {
    color: #1f2937;
    font-size: 0.98rem;
  }

  span {
    font-size: 0.84rem;
  }
`;

export const ImageDropPreview = styled.img`
  max-width: 100%;
  max-height: 280px;
  border-radius: 0.9rem;
  display: block;
  object-fit: contain;
`;

export const ImageFieldGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 110px 110px;
  gap: 0.8rem;
  margin-top: 1rem;
`;

export const ImageField = styled.label`
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
`;

export const ImageFieldLabel = styled.span`
  color: #475467;
  font-size: 0.82rem;
  font-weight: 700;
`;

export const ImageFieldInput = styled.input`
  height: 2.8rem;
  border: 1px solid #d7dde5;
  border-radius: 0.85rem;
  padding: 0 0.85rem;
  color: #1f2937;
  font-size: 0.92rem;
  outline: none;
`;

export const ImageDialogHint = styled.p`
  margin-top: 0.85rem;
  color: #667085;
  font-size: 0.82rem;
  line-height: 1.5;
`;

export const ImageDialogActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.55rem;
  margin-top: 1rem;
`;

export const ImageDialogSecondary = styled.button`
  border: 1px solid #e5e7eb;
  border-radius: 0.8rem;
  background: #ffffff;
  color: #475467;
  padding: 0.72rem 1.1rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
`;

export const ImageDialogPrimary = styled.button`
  border: 0;
  border-radius: 0.8rem;
  background: linear-gradient(180deg, #1a952d 0%, #117620 100%);
  color: #ffffff;
  padding: 0.72rem 1.15rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
`;
