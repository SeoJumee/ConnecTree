import styled from 'styled-components';

export const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.colors.gray500};
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  margin-bottom: 1.5rem;

  &:hover {
    color: ${({ theme }) => theme.colors.gray900};
  }
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

export const Card = styled.div`
  background: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1rem;
`;

export const HeaderSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const BadgeGroup = styled.div`
  display: flex;
  gap: 0.5rem;
`;

export const Badge = styled.span<{ $isPrimary?: boolean }>`
  padding: 4px 12px;
  border-radius: 100px;
  font-size: 12px;
  font-weight: 600;
  background-color: ${({ $isPrimary }) => ($isPrimary ? '#F3F0FF' : '#F3F4F6')};
  color: ${({ $isPrimary }) => ($isPrimary ? '#6D28D9' : '#4B5563')};
`;

export const Title = styled.h1`
  font-size: 20px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray900};
  margin: 0.25rem 0;
`;

export const BalanceLabel = styled.div`
  font-size: 14px;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const Balance = styled.div`
  font-size: 28px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray900};
`;

export const ButtonGroup = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 0.5rem;
`;

export const ActionButton = styled.button<{ $outline?: boolean }>`
  ${({ theme }) => theme.typography.button} /* 공통 타이포그래피 적용 */
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 1rem;
  height: 50px;
  border-radius: 16px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;

  background-color: ${({ $outline }) => ($outline ? '#f0fdf4' : '#166534')};
  color: ${({ $outline }) => ($outline ? '#166534' : '#ffffff')};

  &:hover {
    ${({ $outline }) => ($outline ? `background-color: #dcfce7;` : `opacity: 0.9;`)}
  }
`;

export const ProgressWrapper = styled.div`
  margin-top: 2rem;
  background: #f9fafb;
  border-radius: 12px;
  padding: 1.5rem;
`;

export const ProgressHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.75rem;
  font-size: 14px;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const ProgressBarBg = styled.div`
  width: 100%;
  height: 8px;
  background-color: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
`;

export const ProgressFill = styled.div<{ $rate: number }>`
  width: ${({ $rate }) => $rate}%;
  height: 100%;
  background-color: #6d28d9;
  border-radius: 4px;
`;

export const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

export const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
`;

export const SectionTitle = styled.h2`
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
`;

export const AddMemberButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  background: #ffffff;
  border: 1px solid #4ade80;
  color: #166534;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: #f0fff4;
  }
`;

export const MemberScrollArea = styled.div`
  max-height: 280px;
  overflow-y: auto;
  overflow-x: visible;
  padding-top: 12px;
  padding-right: 8px;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.gray200};
    border-radius: 10px;
  }
`;

export const MemberGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem 1rem;
  padding: 4px;
`;

export const MemberItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  position: relative;

  &:hover .delete-icon {
    opacity: 1;
  }
`;

export const DeleteButton = styled.button`
  position: absolute;
  top: -4px;
  right: -4px;
  width: 22px;
  height: 22px;

  background-color: rgba(255, 255, 255, 0.95);
  border: 1.5px solid #fca5a5;
  color: #ef4444;

  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: all 0.2s ease-in-out;
  padding: 0;
  box-shadow: 0px 2px 6px rgba(0, 0, 0, 0.15);
  z-index: 10;

  &:hover {
    background-color: #fee2e2;
    color: #dc2626;
    border-color: #f87171;
    transform: scale(1.1);
  }

  svg {
    display: block;
    width: 12px;
    height: 12px;
  }
`;

export const Avatar = styled.div`
  width: 60px;
  height: 60px;
  background-color: #f3f4f6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
`;

export const MemberName = styled.div`
  font-size: 14px;
  font-weight: 600;
`;

export const MemberTag = styled.div`
  font-size: 11px;
  padding: 2px 8px;
  background: #f3f4f6;
  border-radius: 100px;
  color: #6b7280;
`;

export const TimelineLine = styled.div`
  position: absolute;
  top: 10px;
  bottom: 0;
  left: 20px;
  width: 2px;
  background-color: #e5e7eb;
`;

export const TimelineItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  position: relative;
`;

export const TimelineIconContainer = styled.div`
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
`;

export const StatusIconWrapper = styled.div<{ $type: 'deposit' | 'withdraw' }>`
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background-color: ${({ $type }) => ($type === 'deposit' ? '#DCFCE7' : '#FEE2E2')};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ $type }) => ($type === 'deposit' ? '#166534' : '#991B1B')};
  z-index: 1;
`;

export const ConnectLine = styled.div`
  width: 2px;
  background-color: #e5e7eb;
  flex: 1;
  position: absolute;
  top: 40px;
  left: 19px;
  bottom: -1.5rem;
`;

export const HistoryContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const Amount = styled.div<{ $type: 'deposit' | 'withdraw' }>`
  font-weight: 700;
  font-size: 16px;
  color: ${({ $type }) => ($type === 'deposit' ? '#166534' : '#DC2626')};
`;

export const UserTime = styled.div`
  font-size: 13px;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const StatusBadge = styled.span`
  margin-left: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  background-color: #f3f0ff;
  color: #6d28d9;
`;

export const ApproveButton = styled.button`
  background: #dc2626;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  align-self: flex-end;
  margin-top: 4px;

  &:hover {
    background: #b91c1c;
  }
`;

export const FullWidthButton = styled.button`
  width: 100%;
  padding: 16px;
  background: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 12px;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  margin-top: 1rem;

  &:hover {
    background: #f9fafb;
  }
`;

export const TimelineContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1rem 0;
  flex: 1;
  max-height: 450px;
  overflow-y: auto;
  padding-right: 12px;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.gray200};
    border-radius: 10px;
  }
`;
