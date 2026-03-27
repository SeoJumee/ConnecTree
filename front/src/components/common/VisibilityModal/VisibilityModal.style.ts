import styled, { css, keyframes } from 'styled-components';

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

export const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: ${fadeInOverlay} 0.22s ease-out;
`;

export const ModalContainer = styled.div`
  background: #ffffff;
  border-radius: 1.25rem;
  padding: 1.25rem;
  width: 100%;
  max-width: 440px;
  max-height: 80vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  animation: ${popInCard} 0.24s ease-out;
`;

export const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
`;

export const ModalTitle = styled.h2`
  ${({ theme }) => theme.typography.h4}
  color: ${({ theme }) => theme.colors.gray900};
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray500};
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.25rem;
  transition: color 150ms;

  &:hover {
    color: ${({ theme }) => theme.colors.gray700};
  }
`;

/* Visibility option buttons row */
export const OptionRow = styled.div`
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
`;

export const OptionButton = styled.button<{ $isSelected: boolean }>`
  flex: 1;
  padding: 0.5rem 1.25rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 150ms;
  font-size: 14px;
  font-weight: ${({ theme }) => theme.fontWeight.medium};

  ${({ $isSelected, theme }) =>
    $isSelected
      ? css`
          border: 1.5px solid ${theme.colors.green700};
          color: ${theme.colors.green700};
          background-color: ${theme.colors.green50};
        `
      : css`
          border: 1.5px solid ${theme.colors.gray200};
          color: ${theme.colors.gray500};
          background-color: #ffffff;
        `}

  &:hover {
    ${({ $isSelected, theme }) =>
      !$isSelected &&
      css`
        border-color: ${theme.colors.gray300};
        color: ${theme.colors.gray700};
      `}
  }
`;

/* Selected targets section (일부공개) */
export const SectionLabel = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
  margin-bottom: 0.5rem;
`;

export const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
`;

export const Tag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  border: 1.5px solid ${({ theme }) => theme.colors.green700};
  color: ${({ theme }) => theme.colors.green700};
  border-radius: 9999px;
  ${({ theme }) => theme.typography.caption}
  font-weight: ${({ theme }) => theme.fontWeight.medium};
`;

export const TagRemoveButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.green700};
  padding: 0;
  display: flex;
  align-items: center;
  font-size: 0.75rem;
  line-height: 1;

  &:hover {
    color: ${({ theme }) => theme.colors.green900};
  }
`;

/* Group selection */
export const GroupRow = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
`;

export const GroupChip = styled.button<{ $isSelected: boolean }>`
  padding: 0.375rem 1rem;
  border-radius: 9999px;
  cursor: pointer;
  transition: all 150ms;
  ${({ theme }) => theme.typography.caption}
  font-weight: ${({ theme }) => theme.fontWeight.medium};

  ${({ $isSelected, theme }) =>
    $isSelected
      ? css`
          background-color: ${theme.colors.green700};
          color: #ffffff;
          border: 1.5px solid ${theme.colors.green700};
        `
      : css`
          background-color: #ffffff;
          color: ${theme.colors.gray500};
          border: 1.5px solid ${theme.colors.gray200};
        `}

  &:hover {
    ${({ $isSelected, theme }) =>
      !$isSelected &&
      css`
        border-color: ${theme.colors.gray300};
      `}
  }
`;

/* Search input */
export const SearchWrapper = styled.div`
  position: relative;
  margin-bottom: 0.75rem;
`;

export const SearchIconWrapper = styled.div`
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: ${({ theme }) => theme.colors.gray400};
  display: flex;
  align-items: center;
`;

export const SearchInput = styled.input`
  width: 100%;
  padding: 0.625rem 0.75rem 0.625rem 2.5rem;
  border: 1.5px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 0.5rem;
  ${({ theme }) => theme.typography.body2}
  outline: none;
  transition: all 150ms;

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray300};
  }

  &:focus {
    border-color: ${({ theme }) => theme.colors.green700};
  }
`;

/* User list for search results */
export const UserListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: 160px;
  overflow-y: auto;
  margin-bottom: 1.5rem;
`;

export const UserRow = styled.div<{ $isSelected: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 0.75rem;
  cursor: pointer;
  transition: all 150ms;
  border: 1.5px solid
    ${({ $isSelected, theme }) => ($isSelected ? theme.colors.green700 : 'transparent')};
  background-color: ${({ $isSelected, theme }) =>
    $isSelected ? theme.colors.green50 : 'transparent'};

  &:hover {
    background-color: ${({ $isSelected, theme }) =>
      $isSelected ? theme.colors.green50 : theme.colors.gray50};
  }
`;

export const Checkbox = styled.div<{ $checked: boolean }>`
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.375rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 150ms;

  ${({ $checked, theme }) =>
    $checked
      ? css`
          background-color: ${theme.colors.green700};
          border: 1.5px solid ${theme.colors.green700};
          color: #ffffff;
        `
      : css`
          background-color: #ffffff;
          border: 1.5px solid ${theme.colors.gray300};
          color: transparent;
        `}
`;

export const UserAvatar = styled.div`
  width: 2rem;
  height: 2rem;
  background-color: ${({ theme }) => theme.colors.gray200};
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.gray400};
  flex-shrink: 0;
`;

export const UserName = styled.span<{ $isSelected: boolean }>`
  ${({ theme }) => theme.typography.body2}
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  color: ${({ $isSelected, theme }) =>
    $isSelected ? theme.colors.green700 : theme.colors.gray700};
`;

export const EmptyMessage = styled.p`
  text-align: center;
  padding: 1.5rem 0;
  color: ${({ theme }) => theme.colors.gray400};
  ${({ theme }) => theme.typography.body2}
`;

/* Add button (+ 추가하기) */
export const AddButton = styled.button`
  width: 100%;
  padding: 0.75rem;
  border: 1.5px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 0.5rem;
  background: #ffffff;
  color: ${({ theme }) => theme.colors.gray400};
  ${({ theme }) => theme.typography.body2}
  cursor: pointer;
  transition: all 150ms;
  margin-bottom: 1.5rem;

  &:hover {
    border-color: ${({ theme }) => theme.colors.gray300};
    color: ${({ theme }) => theme.colors.gray500};
  }
`;

/* Partial content area */
export const PartialContent = styled.div`
  margin-bottom: 0.5rem;
`;

/* Footer buttons */
export const Divider = styled.hr`
  border: none;
  border-top: 1px solid ${({ theme }) => theme.colors.gray100};
  margin: 0 0 1.5rem 0;
`;

export const FooterButtons = styled.div`
  display: flex;
  gap: 0.75rem;
`;

export const CancelButton = styled.button`
  flex: 1;
  padding: 0.5rem;
  border: 1.5px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 0.75rem;
  background: #ffffff;
  color: ${({ theme }) => theme.colors.gray700};
  font-size: 14px;
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  cursor: pointer;
  transition: all 150ms;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

export const SaveButton = styled.button`
  flex: 1;
  padding: 0.5rem;
  border: none;
  border-radius: 0.75rem;
  background-color: ${({ theme }) => theme.colors.green900};
  color: #ffffff;
  font-size: 14px;
  font-weight: ${({ theme }) => theme.fontWeight.bold};
  cursor: pointer;
  transition: all 150ms;

  &:hover {
    background-color: ${({ theme }) => theme.colors.green950};
  }
`;
