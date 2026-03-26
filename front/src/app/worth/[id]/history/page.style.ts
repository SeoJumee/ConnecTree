import styled from 'styled-components';

export const FilterContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: 2rem;
`;

export const FilterTab = styled.button<{ $active?: boolean }>`
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid ${({ theme, $active }) => ($active ? '#4B5563' : theme.colors.gray200)};
  background-color: ${({ $active }) => ($active ? '#4B5563' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#ffffff' : '#4B5563')};
  font-size: 14px;
  font-weight: ${({ $active }) => ($active ? 600 : 400)};
  cursor: pointer;

  &:hover {
    background-color: ${({ $active }) => ($active ? '#4B5563' : '#F9FAFB')};
  }
`;

export const HistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

export const HistoryCard = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem;
  background: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 16px;
`;

export const HistoryLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

export const IconWrapper = styled.div<{ $type: 'deposit' | 'withdraw' }>`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ $type }) => ($type === 'deposit' ? '#DCFCE7' : '#FEE2E2')};
  color: ${({ $type }) => ($type === 'deposit' ? '#166534' : '#991B1B')};
`;

export const HistoryInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const HistoryTitle = styled.div`
  font-weight: 600;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const HistorySub = styled.div`
  font-size: 13px;
  color: ${({ theme }) => theme.colors.gray500};
`;

export const HistoryRight = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
`;

export const Amount = styled.div<{ $type: 'deposit' | 'withdraw' }>`
  font-weight: 700;
  font-size: 16px;
  color: ${({ $type }) => ($type === 'deposit' ? '#166534' : '#DC2626')};
`;

export const ActionBadge = styled.button`
  background: #dc2626;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
`;
