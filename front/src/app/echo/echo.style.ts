import styled from 'styled-components';

export const Container = styled.div`
  width: 100%;
  margin: 0 auto;
`;

export const PageHeader = styled.header`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1.5rem;
`;

export const PageTitle = styled.h1`
  ${({ theme }) => theme.typography.h3}
  color: ${({ theme }) => theme.colors.gray900};
  ${({ theme }) => theme.util.truncate()}
`;

export const PageDescription = styled.p`
  color: ${({ theme }) => theme.colors.gray400};
  font-size: 14px;
  margin-top: 0.125rem;
  ${({ theme }) => theme.util.truncate()}
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 1.5rem;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const Sidebar = styled.aside`
  background-color: #ffffff;
  border-radius: 1rem;
  padding: 1rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
`;

export const SearchWrapper = styled.div`
  position: relative;
  margin-bottom: 0.25rem;
`;

export const SearchIconWrapper = styled.div`
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: ${({ theme }) => theme.colors.gray400};
`;

export const SearchInput = styled.input`
  width: 100%;
  background-color: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  ${({ theme }) => theme.typography.caption}
  outline: none;
  transition: all 150ms;

  &:focus {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.colors.green100};
  }

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

export const Divider = styled.hr`
  border: none;
  border-top: 1px solid ${({ theme }) => theme.colors.gray100};
  margin: 0;
`;

export const UserList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  overflow-y: auto;
  max-height: 450px;
  padding-right: 0.25rem;
`;

export const EmptyStateText = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
  text-align: center;
  padding: 1.5rem 0.75rem;
`;

export const UserItem = styled.div<{ $isMe?: boolean; $isSelected: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 0.75rem;
  cursor: pointer;
  transition: all 150ms;
  border: 1px solid
    ${({ $isSelected, theme }) => ($isSelected ? theme.colors.green300 : 'transparent')};
  background: ${({ $isSelected, theme }) =>
    $isSelected ? `linear-gradient(135deg, ${theme.colors.green50} 0%, #eef9f2 100%)` : '#ffffff'};

  &:hover {
    background: ${({ $isMe, $isSelected, theme }) => {
      if ($isSelected) {
        return `linear-gradient(135deg, ${theme.colors.green50} 0%, #eef9f2 100%)`;
      }

      if ($isMe) {
        return `linear-gradient(135deg, #f2fbf6 0%, ${theme.colors.green50} 100%)`;
      }

      return theme.colors.gray50;
    }};
  }
`;

export const UserAvatar = styled.div<{ $isMe?: boolean }>`
  width: 2.25rem;
  height: 2.25rem;
  background: ${({ $isMe, theme }) =>
    $isMe
      ? `linear-gradient(135deg, ${theme.colors.green200} 0%, ${theme.colors.green100} 100%)`
      : theme.colors.gray200};
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ $isMe, theme }) => ($isMe ? theme.colors.green900 : theme.colors.gray400)};
  flex-shrink: 0;
`;

export const UserInfo = styled.div`
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  min-width: 0;
`;

export const UserMetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
`;

export const UserName = styled.span<{ $isSelected: boolean }>`
  ${({ theme }) => theme.typography.button}
  color: ${({ $isSelected, theme }) =>
    $isSelected ? theme.colors.green900 : theme.colors.gray700};
  ${({ theme }) => theme.util.truncate()}
`;

export const UserTag = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.colors.gray400};
  ${({ theme }) => theme.util.truncate()}
`;

export const UserStatus = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.colors.green900};
  margin-top: 0.25rem;
`;

export const MeBadge = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.125rem 0.375rem;
  border-radius: 9999px;
  background-color: #e8f6ee;
  color: ${({ theme }) => theme.colors.green900};
  font-size: 10px;
  font-weight: ${({ theme }) => theme.fontWeight.bold};
  letter-spacing: 0.04em;
  white-space: nowrap;
  flex-shrink: 0;
  border: 1px solid ${({ theme }) => theme.colors.green100};
`;

export const MainContent = styled.main`
  background-color: #ffffff;
  border-radius: 1rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  position: relative;
  overflow: hidden;
  min-width: 0;
`;

export const ProfileArea = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;

  @media (max-width: 640px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
`;

export const ProfileLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

export const ProfileAvatar = styled.div`
  width: 3rem;
  height: 3rem;
  background-color: ${({ theme }) => theme.colors.gray200};
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const ProfileInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

export const ProfileNameRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

export const ProfileName = styled.h2`
  font-size: ${({ theme }) => theme.fontSize.h4};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray900};
  ${({ theme }) => theme.util.truncate()}
`;

export const ProfileMeta = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  margin-top: 0.25rem;
`;

export const SettingsButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.125rem 0.5rem;
  background-color: ${({ theme }) => theme.colors.gray100};
  border: none;
  border-radius: 0.25rem;
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.colors.gray500};
  cursor: pointer;
  transition: background-color 150ms;
  white-space: nowrap;
  flex-shrink: 0;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray200};
  }
`;

export const LearnVoiceButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 1rem;
  border: 1px solid ${({ theme }) => theme.colors.green900};
  color: ${({ theme }) => theme.colors.green900};
  font-weight: 700;
  border-radius: 9999px;
  background: transparent;
  cursor: pointer;
  transition: background-color 150ms;
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: ${({ theme }) => theme.fontWeight.bold};
  white-space: nowrap;
  flex-shrink: 0;

  &:hover {
    background-color: ${({ theme }) => theme.colors.green50};
  }
`;

export const ContentSection = styled.div`
  border-top: 1px solid ${({ theme }) => theme.colors.gray100};
  padding-top: 1.5rem;
`;

export const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
`;

export const SectionTitle = styled.h3`
  ${({ theme }) => theme.typography.h6}
  color: ${({ theme }) => theme.colors.gray900};
  ${({ theme }) => theme.util.truncate()}
`;

export const TextareaWrapper = styled.div`
  position: relative;
`;

export const StyledTextarea = styled.textarea`
  width: 100%;
  height: 16rem;
  background-color: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  border-radius: 0.75rem;
  padding: 1rem;
  ${({ theme }) => theme.typography.body2}
  font-family: 'Pretendard', sans-serif;
  color: #000000;
  outline: none;
  resize: none;
  transition: all 150ms;

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray300};
  }

  &:focus {
    box-shadow: 0 0 0 1px ${({ theme }) => theme.colors.green900};
  }
`;

export const TextareaFooter = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-top: 0.75rem;
`;

export const HelperText = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
`;

export const CharacterCount = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  white-space: nowrap;
`;

export const PlayButtonWrapper = styled.div`
  margin-top: 1.5rem;
`;

export const PlayButton = styled.button<{ $isDisabled?: boolean }>`
  width: 100%;
  padding: 1rem 0;
  background-color: ${({ $isDisabled, theme }) =>
    $isDisabled ? theme.colors.gray200 : theme.colors.green900};
  color: ${({ $isDisabled, theme }) => ($isDisabled ? theme.colors.gray400 : theme.colors.white)};
  font-weight: 700;
  border-radius: 0.75rem;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: background-color 150ms;
  cursor: ${({ $isDisabled }) => ($isDisabled ? 'not-allowed' : 'pointer')};
  ${({ theme }) => theme.typography.button}

  &:hover {
    background-color: ${({ $isDisabled, theme }) =>
      $isDisabled ? theme.colors.gray200 : theme.colors.green950};
  }

  .spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }
`;

export const TestPanel = styled.section`
  margin-top: 1rem;
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  border-radius: 0.75rem;
  background: ${({ theme }) => theme.colors.gray50};
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const TestPanelHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.gray700};
`;

export const TestPanelTitle = styled.h4`
  ${({ theme }) => theme.typography.button}
  color: ${({ theme }) => theme.colors.gray900};
`;

export const TestRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 1rem;

  @media (max-width: 640px) {
    flex-direction: column;
  }
`;

export const TestLabel = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
`;

export const TestValue = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray900};
  word-break: break-all;
  text-align: right;
`;

export const AudioPlayer = styled.audio`
  width: 100%;
`;
