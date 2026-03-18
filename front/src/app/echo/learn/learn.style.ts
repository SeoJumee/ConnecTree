import styled, { css, keyframes } from 'styled-components';

export const Container = styled.div`
  max-width: 48rem;
  margin: 0 auto;
  padding: 1.5rem;
  font-family: sans-serif;
`;

export const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray500};
  ${({ theme }) => theme.typography.body2};
  padding: 0;
  margin-bottom: 1rem;

  &:hover {
    color: ${({ theme }) => theme.colors.gray700};
  }
`;

export const PageTitle = styled.h1`
  ${({ theme }) => theme.typography.h3};
  color: ${({ theme }) => theme.colors.gray900};
  margin-bottom: 0.25rem;
`;

export const PageDescription = styled.p`
  ${({ theme }) => theme.typography.body2};
  color: ${({ theme }) => theme.colors.gray400};
  margin-bottom: 1rem;
`;

export const ProgressWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  position: sticky;
  top: 4.25rem;
  z-index: 10;
  background-color: ${({ theme }) => theme.colors.white ?? '#ffffff'};
  padding: 0.75rem 0;
`;

export const ProgressBarTrack = styled.div`
  flex: 1;
  height: 0.5rem;
  border-radius: 0.25rem;
  background-color: ${({ theme }) => theme.colors.gray100};
  overflow: hidden;
`;

export const ProgressBarFill = styled.div<{ $percent: number }>`
  height: 100%;
  border-radius: 0.25rem;
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.success500},
    ${({ theme }) => theme.colors.success300}
  );
  width: ${({ $percent }) => $percent}%;
  transition: width 300ms ease;
`;

export const ProgressLabel = styled.span`
  ${({ theme }) => theme.typography.caption};
  color: ${({ theme }) => theme.colors.gray500};
  white-space: nowrap;
`;

export const Section = styled.section`
  margin-bottom: 2.5rem;
`;

export const SectionTitle = styled.h2`
  ${({ theme }) => theme.typography.h5};
  color: ${({ theme }) => theme.colors.gray900};
  margin-bottom: 0.25rem;
`;

export const SectionDescription = styled.p`
  ${({ theme }) => theme.typography.caption};
  color: ${({ theme }) => theme.colors.gray400};
  margin-bottom: 1rem;
`;

export const SentenceList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const SentenceCard = styled.div<{ $status: 'idle' | 'recording' | 'recorded' | 'playing' }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-radius: 0.75rem;
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  background-color: #ffffff;
  transition: all 150ms;

  ${({ $status, theme }) =>
    $status === 'recording' &&
    css`
      background-color: ${theme.colors.error50};
      border-color: ${theme.colors.error200};
    `}

  ${({ $status, theme }) =>
    $status === 'recorded' &&
    css`
      background-color: #ffffff;
      border-color: ${theme.colors.gray100};
    `}

  ${({ $status, theme }) =>
    $status === 'playing' &&
    css`
      background-color: #ffffff;
      border-color: ${theme.colors.gray100};
    `}
`;

export const SentenceLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
`;

export const StatusIcon = styled.div<{ $status: 'idle' | 'recording' | 'recorded' | 'playing' }>`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  ${({ $status, theme }) =>
    $status === 'recorded' &&
    css`
      color: ${theme.colors.green900};
    `}

  ${({ $status, theme }) =>
    $status === 'playing' &&
    css`
      color: ${theme.colors.green900};
    `}

  ${({ $status, theme }) =>
    $status === 'recording' &&
    css`
      color: ${theme.colors.error500};
    `}
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`;

export const RecordingDot = styled.div`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.colors.error500};
  animation: ${pulse} 1.5s ease-in-out infinite;
`;

export const SentenceText = styled.span`
  ${({ theme }) => theme.typography.body2};
  color: ${({ theme }) => theme.colors.gray700};
`;

export const Controls = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  margin-left: 1rem;
`;

export const IconButton = styled.button<{ $variant?: 'default' | 'recording' | 'success' }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  transition: all 150ms;

  ${({ $variant, theme }) => {
    switch ($variant) {
      case 'recording':
        return css`
          background-color: ${theme.colors.error500};
          color: #ffffff;

          &:hover {
            background-color: ${theme.colors.error600};
          }
        `;
      case 'success':
        return css`
          background-color: ${theme.colors.green900};
          color: #ffffff;

          &:hover {
            background-color: ${theme.colors.green950};
          }
        `;
      default:
        return css`
          background-color: ${theme.colors.gray100};
          color: ${theme.colors.gray500};

          &:hover {
            background-color: ${theme.colors.gray200};
          }
        `;
    }
  }}
`;

export const MicButton = styled.button<{ $isActive?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  transition: all 150ms;

  ${({ $isActive, theme }) =>
    $isActive
      ? css`
          background-color: ${theme.colors.success500};
          color: #ffffff;

          &:hover {
            background-color: ${theme.colors.success600};
          }
        `
      : css`
          background-color: ${theme.colors.gray100};
          color: ${theme.colors.gray400};

          &:hover {
            background-color: ${theme.colors.gray200};
          }
        `}
`;

export const BottomBar = styled.div`
  background-color: #ffffff;
  border-top: 1px solid ${({ theme }) => theme.colors.gray100};
  padding: 1rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem;
`;

export const CancelButton = styled.button`
  padding: 0.75rem 1.5rem;
  border: none;
  background: none;
  color: ${({ theme }) => theme.colors.error600};
  ${({ theme }) => theme.typography.body2};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  cursor: pointer;
  border-radius: 0.5rem;
  transition: all 150ms;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

export const CompleteButton = styled.button<{ $isActive?: boolean }>`
  padding: 0.75rem 2rem;
  border: none;
  border-radius: 0.5rem;
  ${({ theme }) => theme.typography.body2};
  font-weight: ${({ theme }) => theme.fontWeight.bold};
  cursor: pointer;
  transition: all 150ms;

  ${({ $isActive, theme }) =>
    $isActive
      ? css`
          background-color: ${theme.colors.green900};
          color: #ffffff;

          &:hover {
            background-color: ${theme.colors.green950};
          }
        `
      : css`
          background-color: ${theme.colors.gray200};
          color: ${theme.colors.gray400};
          cursor: not-allowed;
        `}
`;
