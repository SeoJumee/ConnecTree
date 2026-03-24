import styled from 'styled-components';

export const Inner = styled.div`
  width: 100%;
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
  margin-top: 2.2rem;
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
  min-height: 136px;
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
  font-size: 1.95rem;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.03em;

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
  font-weight: 700;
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
  font-weight: 600;

  &::placeholder {
    color: #9ca3af;
  }
`;

export const GhostAction = styled.button`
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
  font-weight: 800;
  cursor: pointer;
`;

export const PrimaryAction = styled.button`
  height: 54px;
  border: 0;
  border-radius: 1rem;
  background: linear-gradient(180deg, #1fae34 0%, #158f28 100%);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 800;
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
  padding: 1.55rem 1.6rem 1.55rem 1.85rem;
  border-radius: 2rem;
  border: 1px solid rgba(229, 231, 235, 0.9);
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.05);
  backdrop-filter: blur(10px);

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
  justify-content: space-between;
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
  font-weight: 800;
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
  font-size: 1.9rem;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: -0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StoryExcerpt = styled.p`
  margin: 0;
  color: #6b7280;
  font-size: 1rem;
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
  font-weight: 800;
  cursor: pointer;
`;

export const StorySide = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;

  @media (max-width: 900px) {
    align-items: flex-start;
    gap: 1rem;
  }
`;

export const StarButton = styled.button<{ $filled?: boolean }>`
  border: 0;
  background: transparent;
  color: ${({ $filled }) => ($filled ? '#fbbf24' : '#c7ccd5')};
  cursor: pointer;
  padding: 0.15rem;
`;

export const Thumbnail = styled.div`
  width: 120px;
  height: 104px;
  border-radius: 1rem;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(17, 24, 39, 0.08)),
    linear-gradient(135deg, #f59e0b 0%, #f97316 32%, #f3f4f6 32%, #f8fafc 100%);
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 22% 22%, rgba(255, 255, 255, 0.75), transparent 18%),
      radial-gradient(circle at 74% 76%, rgba(255, 255, 255, 0.78), transparent 16%),
      linear-gradient(180deg, transparent 0%, rgba(17, 24, 39, 0.18) 100%);
  }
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
