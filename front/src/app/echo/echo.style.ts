import styled from 'styled-components';

export const Container = styled.div`
  max-width: 64rem;
  margin: 0 auto;
  padding: 1.5rem;
  font-family: sans-serif;
`;

export const PageHeader = styled.header`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1.5rem;
`;

export const PageTitle = styled.h1`
  ${({ theme }) => theme.typography.h4}
  color: ${({ theme }) => theme.colors.gray900};
`;

export const PageDescription = styled.p`
  color: ${({ theme }) => theme.colors.gray400};
  font-size: 14px;
  margin-top: 0.125rem;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 1.5rem;
`;

export const Sidebar = styled.aside`
  grid-column: span 3;
  background-color: #ffffff;
  border-radius: 1rem;
  padding: 1rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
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
  background-color: ${({ theme }) => theme.colors.gray50};
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  ${({ theme }) => theme.typography.caption}
  outline: none;
  transition: all 150ms;

  &:focus {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.colors.green100};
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

export const UserItem = styled.div<{ $isSelected: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 0.75rem;
  cursor: pointer;
  transition: all 150ms;
  border: 1px solid
    ${({ $isSelected, theme }) => ($isSelected ? theme.colors.green200 : 'transparent')};
  background-color: ${({ $isSelected, theme }) =>
    $isSelected ? theme.colors.green50 : theme.colors.gray50};

  &:hover {
    background-color: ${({ $isSelected, theme }) =>
      $isSelected ? theme.colors.green50 : theme.colors.gray100};
  }
`;

export const UserAvatar = styled.div`
  width: 2.25rem;
  height: 2.25rem;
  background-color: ${({ theme }) => theme.colors.gray200};
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.gray400};
`;

export const UserInfo = styled.div`
  display: flex;
  flex-direction: column;
  line-height: 1.25;
`;

export const UserName = styled.span<{ $isSelected: boolean }>`
  ${({ theme }) => theme.typography.button}
  color: ${({ $isSelected, theme }) =>
    $isSelected ? theme.colors.green900 : theme.colors.gray700};
`;

export const UserTag = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.colors.gray400};
`;

export const MainContent = styled.main`
  grid-column: span 9;
  background-color: #ffffff;
  border-radius: 1rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  position: relative;
  overflow: hidden;
`;

export const ProfileArea = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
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
  font-weight: 800;
  color: ${({ theme }) => theme.colors.gray900};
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

export const PlayButtonWrapper = styled.div`
  margin-top: 1.5rem;
`;

export const PlayButton = styled.button`
  width: 100%;
  padding: 1rem 0;
  background-color: ${({ theme }) => theme.colors.gray200};
  color: ${({ theme }) => theme.colors.gray400};
  font-weight: 700;
  border-radius: 0.75rem;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: background-color 150ms;
  cursor: not-allowed;
  ${({ theme }) => theme.typography.button}
`;
