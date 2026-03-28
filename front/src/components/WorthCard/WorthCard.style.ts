import styled from 'styled-components';

export const Card = styled.div<{ $isDisabled?: boolean }>`
  background-color: #ffffff;
  border-radius: 1rem;
  padding: 1.5rem;
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  opacity: ${({ $isDisabled }) => ($isDisabled ? 0.6 : 1)};
  display: flex;
  flex-direction: column;
  transition: all 150ms;
  cursor: pointer;

  &:hover {
    transform: ${({ $isDisabled }) => ($isDisabled ? 'none' : 'translateY(-4px)')};
    box-shadow: ${({ $isDisabled }) => ($isDisabled ? 'none' : '0 4px 12px rgba(0,0,0,0.08)')};
  }
`;

export const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 1rem;
  align-items: center;
`;

export const BadgeGroup = styled.div`
  display: flex;
  gap: 0.375rem;
`;

export const TypeBadge = styled.span<{ $bg: string; $color: string }>`
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 700;
  color: ${({ $color }) => $color};
  background-color: ${({ $bg }) => $bg};
`;

export const GroupBadge = styled.span`
  padding: 0.25rem 0.5rem;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const StatusText = styled.span<{ $color?: string }>`
  font-size: 12px;
  font-weight: 700;
  color: ${({ $color }) => $color || '#999'};
`;

export const NftActionButton = styled.button`
  border: none;
  border-radius: 999px;
  padding: 0.5rem 0.875rem;
  background: linear-gradient(135deg, #1f8f43 0%, #5cb85c 100%);
  color: #ffffff;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 8px 18px rgba(47, 158, 68, 0.2);
  transition:
    transform 150ms ease,
    box-shadow 150ms ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 20px rgba(47, 158, 68, 0.24);
  }
`;

export const CardTitle = styled.h3<{ $isTerminated?: boolean }>`
  ${({ theme }) => theme.typography.h6}
  text-decoration: ${({ $isTerminated }) => ($isTerminated ? 'line-through' : 'none')};
  color: ${({ theme, $isTerminated }) =>
    $isTerminated ? theme.colors.gray400 : theme.colors.gray900};
  margin-bottom: 1.5rem;
  ${({ theme }) => theme.util.truncate()}
`;

export const BalanceSection = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 0.75rem;
`;

export const BalanceLabel = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
`;

export const BalanceAmount = styled.span`
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.02em;
`;

export const ProgressBarTrack = styled.div`
  width: 100%;
  height: 6px;
  background: ${({ theme }) => theme.colors.gray100};
  border-radius: 3px;
  margin-bottom: 0.5rem;
  overflow: hidden;
`;

export const ProgressBarFill = styled.div<{ $gradient: string; $progress: number }>`
  width: ${({ $progress }) => $progress}%;
  height: 100%;
  background: ${({ $gradient }) => $gradient};
  border-radius: 3px;
  transition: width 0.3s ease-out;
`;

export const ProgressDetails = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 1.5rem;
`;

export const DetailText = styled.span<{ $color: string }>`
  font-weight: 700;
  color: ${({ $color }) => $color};
`;

export const CardFooter = styled.div`
  border-top: 1px solid ${({ theme }) => theme.colors.gray100};
  padding-top: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
`;

export const AvatarGroup = styled.div`
  display: flex;
  align-items: center;
`;

export const Avatar = styled.div`
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.gray200};
  border: 2px solid white;
`;

export const AvatarCount = styled.span`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray500};
  margin-left: 0.5rem;
  font-weight: 600;
`;

export const ArrowIcon = styled.span`
  color: ${({ theme }) => theme.colors.gray400};
  font-size: 1.25rem;
`;
