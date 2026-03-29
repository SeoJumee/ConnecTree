import Link from 'next/link';
import styled, { keyframes } from 'styled-components';

const fadeInOverlay = keyframes`
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
`;

const popInCard = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

export const Inner = styled.div`
  width: 100%;
`;

export const PageHeader = styled.header`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1.5rem;
`;

export const HeroTitle = styled.h1`
  ${({ theme }) => theme.typography.h3}
  color: ${({ theme }) => theme.colors.gray900};
  ${({ theme }) => theme.util.truncate()}
`;

export const HeroDescription = styled.p`
  color: ${({ theme }) => theme.colors.gray400};
  font-size: 14px;
  margin-top: 0.125rem;
  ${({ theme }) => theme.util.truncate()}
`;

export const PromptBanner = styled.button`
  width: 100%;
  border: 0;
  border-radius: 1.15rem;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 18px 44px rgba(34, 197, 94, 0.22);
  background: transparent;
`;

export const PromptBannerInner = styled.div`
  display: flex;
  align-items: stretch;
  min-height: 100px;
  background: linear-gradient(90deg, #49e15a 0%, #42c94b 62%, #28a335 100%);
`;

export const PromptTextArea = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  padding: 0 2rem;
`;

export const PromptText = styled.span`
  color: #ffffff;
  font-size: 1.25rem;
  font-weight: 700;

  @media (max-width: 900px) {
    font-size: 1.45rem;
  }
`;

export const PromptArrowArea = styled.div`
  width: 172px;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    linear-gradient(145deg, rgba(19, 126, 37, 0.16), rgba(10, 106, 27, 0.52)),
    linear-gradient(
      135deg,
      transparent 0%,
      transparent 28%,
      rgba(20, 126, 35, 0.92) 28%,
      rgba(17, 127, 32, 0.98) 100%
    );

  @media (max-width: 900px) {
    width: 112px;
  }
`;

export const ControlsRow = styled.div`
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) 96px 124px;
  gap: 0.9rem;
  align-items: center;
  margin-top: 1.55rem;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const FilterWrap = styled.div`
  position: relative;
`;

export const FilterButton = styled.button<{ $isOpen: boolean }>`
  width: 100%;
  height: 54px;
  border-radius: 1rem;
  border: 1px solid ${({ $isOpen }) => ($isOpen ? '#86efac' : '#d1d5db')};
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1rem;
  color: #6b7280;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
`;

export const FilterMenu = styled.div`
  position: absolute;
  top: calc(100% + 0.55rem);
  left: 0;
  min-width: 100%;
  border-radius: 0.95rem;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.12);
  z-index: 20;
`;

export const FilterOption = styled.button<{ $isActive: boolean }>`
  width: 100%;
  border: 0;
  background: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#ffffff')};
  color: ${({ $isActive }) => ($isActive ? '#15803d' : '#6b7280')};
  padding: 0.82rem 1rem;
  text-align: left;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;

  &:not(:last-child) {
    border-bottom: 1px solid #f3f4f6;
  }
`;

export const SearchBar = styled.label`
  height: 54px;
  border-radius: 1rem;
  border: 1px solid #d1d5db;
  background: #ffffff;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0 1rem;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
`;

export const SearchInput = styled.input`
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #374151;
  font-size: 0.98rem;
  font-weight: 500;

  &::placeholder {
    color: #9ca3af;
  }
`;

export const CategoryFilter = styled.button`
  height: 54px;
  border: 0;
  border-radius: 1rem;
  background: #effcf2;
  color: #16a34a;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
`;

export const PrimaryAction = styled.button`
  height: 54px;
  border: 0;
  border-radius: 1rem;
  background: linear-gradient(180deg, #1fae34 0%, #158f28 100%);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 12px 24px rgba(22, 163, 74, 0.2);
`;

export const Divider = styled.div`
  height: 1px;
  margin: 1.2rem 0 1rem;
  background: #d6dbe3;
`;

export const CardList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
`;

export const StoryCard = styled.article`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 136px;
  gap: 1.2rem;
  padding: 1.5rem;
  border-radius: 2rem;
  border: 1px solid rgba(229, 231, 235, 0.9);
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.05);
  backdrop-filter: blur(10px);
  cursor: pointer;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const StoryMain = styled.div`
  min-width: 0;
`;

export const StoryMetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

export const AuthorRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
  flex-wrap: wrap;
`;

export const AuthorName = styled.span`
  color: #4b5563;
  font-size: 1rem;
  font-weight: 700;
`;

export const Tag = styled.span<{ $tone: 'violet' | 'pink' | 'blue' | 'coral' | 'gray' }>`
  padding: 0.28rem 0.52rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 800;
  ${({ $tone }) => {
    const tones = {
      violet: ['#f2eaff', '#7c3aed'],
      pink: ['#ffe8ef', '#ec4899'],
      blue: ['#e9f1ff', '#4f46e5'],
      coral: ['#ffe8e3', '#ef4444'],
      gray: ['#f3f4f6', '#6b7280'],
    } as const;
    const [bg, color] = tones[$tone];
    return `
      background: ${bg};
      color: ${color};
    `;
  }}
`;

export const DateRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: #9ca3af;
  font-size: 0.92rem;
  font-weight: 700;
  white-space: nowrap;
`;

export const StoryTitle = styled.h2`
  margin: 1.35rem 0 0.7rem;
  color: #1f2937;
  font-size: 1.25rem;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

export const StoryTitleLink = styled(Link)`
  text-decoration: none;
`;

export const StoryExcerpt = styled.p`
  margin: 0;
  color: #6b7280;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

export const VoiceButton = styled.button`
  margin-top: 1.35rem;
  border: 0;
  border-radius: 0.8rem;
  padding: 0.7rem 1rem;
  background: #eaf8ea;
  color: #26a245;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
`;

export const StorySide = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  min-width: 136px;

  @media (max-width: 900px) {
    align-items: flex-start;
    gap: 1rem;
    min-width: 0;
  }
`;

export const StorySideTop = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.55rem;
  width: 100%;

  @media (max-width: 900px) {
    align-items: flex-start;
  }
`;

export const StarButton = styled.button<{ $filled?: boolean }>`
  border: 0;
  background: transparent;
  color: ${({ $filled }) => ($filled ? '#fbbf24' : '#c7ccd5')};
  cursor: pointer;
  padding: 0.15rem;
`;

export const ThumbnailSlot = styled.div`
  width: 120px;
  min-height: 104px;

  @media (max-width: 900px) {
    width: 100%;
    min-height: 0;
  }
`;

export const Thumbnail = styled.div`
  width: 120px;
  height: 104px;
  border-radius: 1rem;
  position: relative;
  overflow: hidden;
  background: #eef2f7;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
`;

export const ThumbnailImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
`;

export const ThumbnailBadge = styled.div`
  position: absolute;
  right: 0.55rem;
  bottom: 0.55rem;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 999px;
  background: rgba(17, 24, 39, 0.56);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(8px);
`;

export const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1200;
  padding: 1rem;
  animation: ${fadeInOverlay} 0.22s ease-out;
`;

export const ModalCard = styled.div`
  width: min(100%, 440px);
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.2);
  overflow: hidden;
  animation: ${popInCard} 0.24s ease-out;
`;

export const AiPromptModalCard = styled(ModalCard)`
  width: min(100%, 720px);
`;

export const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1rem 0.7rem;
`;

export const ModalTitle = styled.h2`
  color: #111827;
  font-size: 1rem;
  font-weight: 700;
`;

export const ModalCloseButton = styled.button`
  border: 0;
  background: transparent;
  color: #4b5563;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0.15rem;
`;

export const ModalBody = styled.div`
  padding: 0 0.7rem 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const AiPromptBody = styled.div`
  padding: 0 1rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

export const AiPromptDescription = styled.p`
  margin: 0;
  color: #6b7280;
  font-size: 0.92rem;
  font-weight: 500;
  line-height: 1.5;
`;

export const AiQuestionBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
`;

export const AiQuestionLabel = styled.label`
  color: #1f2937;
  font-size: 0.95rem;
  font-weight: 700;
`;

export const AiQuestionTextarea = styled.textarea`
  width: 100%;
  min-height: 110px;
  border: 1px solid #d1d5db;
  border-radius: 1rem;
  background: #f9fafb;
  padding: 0.95rem 1rem;
  color: #374151;
  font-size: 0.95rem;
  line-height: 1.6;
  resize: vertical;
  outline: none;

  &:focus {
    border-color: #86efac;
    background: #ffffff;
  }
`;

export const AiOpeningPreview = styled.div`
  border-radius: 1rem;
  background: linear-gradient(180deg, #f0fdf4 0%, #ecfdf5 100%);
  border: 1px solid #bbf7d0;
  padding: 1.1rem 1.15rem;
  color: #166534;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.7;
`;

export const AiPromptFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 0.25rem;

  @media (max-width: 640px) {
    flex-direction: column;
  }
`;

export const FilterModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1250;
  padding: 1rem;
`;

export const FilterModalCard = styled.div`
  width: min(100%, 438px);
  border-radius: 1.3rem;
  background: #ffffff;
  box-shadow: 0 22px 60px rgba(15, 23, 42, 0.16);
  padding: 1.1rem 1.25rem 1.2rem;
`;

export const FilterModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

export const FilterModalTitle = styled.h2`
  color: #21262d;
  font-size: 1.35rem;
  font-weight: 800;
`;

export const FilterSection = styled.section`
  margin-top: 1.15rem;
`;

export const FilterLabel = styled.h3`
  color: #2f343b;
  font-size: 1rem;
  font-weight: 800;
  margin-bottom: 0.75rem;
`;

export const FilterChipRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex-wrap: wrap;
`;

export const FilterOptionGrid = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
`;

export const FilterOrganizationRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
`;

export const FilterChip = styled.button<{ $active?: boolean }>`
  min-height: 2.35rem;
  border-radius: 1rem;
  border: 1px solid ${({ $active }) => ($active ? '#b7efbf' : '#cfd4db')};
  background: ${({ $active }) => ($active ? '#eefdef' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#17962d' : '#8b9198')};
  padding: 0.58rem 1.3rem;
  font-size: 0.92rem;
  font-weight: 800;
  cursor: pointer;
`;

export const FilterSelectWrap = styled.label`
  position: relative;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 0.7rem;
  background: #eef0f3;
  color: #5e636b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  svg {
    pointer-events: none;
  }
`;

export const FilterSelect = styled.select`
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
`;

export const FilterDateRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1fr);
  align-items: center;
  gap: 0.65rem;
`;

export const FilterDateField = styled.label`
  height: 3rem;
  border-radius: 1rem;
  border: 1px solid #cfd4db;
  background: #ffffff;
  padding: 0 0.9rem;
  color: #9aa0a8;
  display: flex;
  align-items: center;
  gap: 0.55rem;
`;

export const FilterDateInput = styled.input`
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #8b9198;
  font-size: 0.92rem;
  font-weight: 600;

  &::-webkit-calendar-picker-indicator {
    opacity: 0;
    width: 0;
    margin: 0;
  }
`;

export const FilterDateDivider = styled.div`
  color: #848b94;
  font-size: 1.15rem;
  font-weight: 700;
  text-align: center;
`;

export const FilterConfirmButton = styled.button`
  width: 100%;
  height: 3rem;
  border: 0;
  border-radius: 0.95rem;
  margin-top: 1.2rem;
  background: linear-gradient(180deg, #1b9329 0%, #198520 100%);
  color: #ffffff;
  font-size: 1.02rem;
  font-weight: 800;
  cursor: pointer;
`;

export const WriteOption = styled.button`
  width: 100%;
  border: 0;
  background: #ffffff;
  border-radius: 1rem;
  padding: 1rem;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  cursor: pointer;
  text-align: left;

  &:hover {
    background: #f8fafc;
  }
`;

export const WriteOptionIcon = styled.div<{ $tone: 'violet' | 'pink' | 'blue' }>`
  width: 3rem;
  height: 3rem;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  ${({ $tone }) => {
    const tones = {
      violet: ['#f3e8ff', '#8b5cf6'],
      pink: ['#fce7f3', '#ec4899'],
      blue: ['#dbeafe', '#3b82f6'],
    } as const;
    const [bg, color] = tones[$tone];
    return `
      background: ${bg};
      color: ${color};
    `;
  }}
`;

export const WriteOptionText = styled.div`
  min-width: 0;
`;

export const WriteOptionTitle = styled.h3`
  color: #1f2937;
  font-size: 1rem;
  font-weight: 700;
  margin-bottom: 0.2rem;
`;

export const WriteOptionDescription = styled.p`
  color: #6b7280;
  font-size: 0.82rem;
  font-weight: 500;
  line-height: 1.35;
`;

export const ComposeOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1250;
  padding: 2rem;
`;

export const ComposeCard = styled.div`
  width: min(100%, 980px);
  min-height: 640px;
  background: #ffffff;
  border-radius: 1.25rem;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.12);
  padding: 2rem 2.6rem 1.6rem;
  display: flex;
  flex-direction: column;
`;

export const ComposeHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
`;

export const ComposeHeadingWrap = styled.div`
  display: inline-flex;
  flex-direction: column;
  gap: 0.35rem;
`;

export const ComposeTitle = styled.h2`
  color: #23272f;
  font-size: 1.95rem;
  font-weight: 700;
  letter-spacing: -0.03em;
`;

export const ComposeAccent = styled.div`
  width: 68px;
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(90deg, #c084fc 0%, #a855f7 100%);
`;

export const ComposeCloseButton = styled.button`
  border: 0;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

export const VisibilitySection = styled.div`
  margin-top: 1.8rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
`;

export const VisibilityLabel = styled.span`
  color: #1f2937;
  font-size: 1rem;
  font-weight: 700;
`;

export const VisibilityChipRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
`;

export const VisibilityChip = styled.button<{ $active?: boolean }>`
  border-radius: 999px;
  border: 1px solid ${({ $active }) => ($active ? '#8ed09a' : '#d1d5db')};
  background: ${({ $active }) => ($active ? '#ebf9ec' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#2fa14a' : '#6b7280')};
  padding: 0.34rem 0.82rem;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
`;

export const EditorShell = styled.div`
  margin-top: 2rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  min-height: 420px;
  display: flex;
  flex-direction: column;
`;

export const EditorTopBar = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 0 0 1rem;
`;

export const EditorTabRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 0.9rem;
`;

export const EditorTab = styled.span<{ $active?: boolean }>`
  margin-top: -1px;
  padding: 0.55rem 0.9rem;
  border: 1px solid #e5e7eb;
  border-top: 0;
  background: #ffffff;
  color: #7b8088;
  font-size: 0.8rem;
  font-weight: 500;
`;

export const EditorPreview = styled.span`
  color: #67b05c;
  font-size: 0.88rem;
  font-weight: 700;
  padding-top: 0.55rem;
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.45rem 0.55rem;
  border-left: 1px solid #eef0f3;
  color: #c0c6ce;
`;

export const ToolbarButton = styled.button`
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.2rem 0.28rem;
  cursor: pointer;
`;

export const EditorBody = styled.div`
  padding: 0.7rem 1rem 1rem;
  display: flex;
  flex-direction: column;
  flex: 1;
`;

export const EditorRow = styled.div`
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.45rem;
`;

export const EditorRowLabel = styled.span`
  color: #8d9198;
  font-size: 0.9rem;
  font-weight: 700;
`;

export const EditorIndex = styled.span`
  color: #8d9198;
  font-size: 0.95rem;
  font-weight: 500;
  text-align: center;
`;

export const EditorInput = styled.input`
  width: 100%;
  height: 2rem;
  border: 1px solid #eceff3;
  background: #ffffff;
  padding: 0 0.7rem;
  color: #374151;
  font-size: 0.92rem;
  outline: none;

  &::placeholder {
    color: #c2c8cf;
  }
`;

export const EditorHint = styled.p`
  margin: 0.2rem 0 0.8rem 64px;
  color: #7b8088;
  font-size: 0.78rem;
  font-weight: 500;

  span {
    color: #ef4444;
    margin-right: 0.2rem;
  }
`;

export const EditorCanvas = styled.div`
  flex: 1;
  border-top: 1px solid transparent;
  background: #ffffff;
`;

export const ComposeFooter = styled.div`
  margin-top: 1rem;
  display: flex;
  justify-content: flex-end;
  gap: 0.45rem;
`;

export const CancelAction = styled.button`
  border-radius: 0.85rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  color: #4b5563;
  font-size: 0.92rem;
  font-weight: 700;
  padding: 0.78rem 1.4rem;
  cursor: pointer;
`;

export const SubmitAction = styled.button`
  border-radius: 0.85rem;
  border: 0;
  background: linear-gradient(180deg, #178d28 0%, #117420 100%);
  color: #ffffff;
  font-size: 0.92rem;
  font-weight: 700;
  padding: 0.78rem 1.5rem;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;
