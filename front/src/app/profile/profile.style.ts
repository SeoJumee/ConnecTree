'use client';

import styled, { keyframes } from 'styled-components';

/* ── Shimmer ── */
const shimmer = keyframes`
  0% { background-position: -400px 0; }
  100% { background-position: 400px 0; }
`;

const shimmerBase = `
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 800px 100%;
`;

export const ShimmerCircle = styled.div`
  width: 120px;
  height: 120px;
  border-radius: 50%;
  ${shimmerBase}
  animation: ${shimmer} 1.5s infinite linear;
`;

export const ShimmerLine = styled.div<{ $width?: string; $height?: number }>`
  width: ${({ $width }) => $width ?? '100%'};
  height: ${({ $height }) => $height ?? 16}px;
  border-radius: 6px;
  ${shimmerBase}
  animation: ${shimmer} 1.5s infinite linear;
`;

/* ── 아바타 영역 ── */
export const AvatarSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32px;
`;

export const AvatarWrapper = styled.div`
  position: relative;
  width: 120px;
  height: 120px;
`;

export const Avatar = styled.img`
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid ${({ theme }) => theme.colors.gray200};
`;

export const AvatarFallback = styled.div`
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.colors.gray200};
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const CameraButton = styled.button`
  position: absolute;
  bottom: 0;
  right: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.colors.green900};
  color: ${({ theme }) => theme.colors.white};
  border: 2px solid ${({ theme }) => theme.colors.white};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

/* ── 콘텐츠 2열 레이아웃 ── */
export const ContentRow = styled.div`
  width: 100%;
  max-width: 1100px;
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: 28px;
  min-width: 0;

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;

export const LeftColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 28px;
`;

export const RightColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 28px;
`;

/* ── 공통 카드 ── */
export const Card = styled.div`
  background-color: ${({ theme }) => theme.colors.white};
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0px 4px 20px rgba(0, 0, 0, 0.04);
`;

export const CardTitle = styled.h3`
  ${({ theme }) => theme.typography.h5}
  color: ${({ theme }) => theme.colors.gray900};
  margin-bottom: 20px;
  ${({ theme }) => theme.util.truncate()}
`;

/* ── 내 프로필 ── */
export const ProfileField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
`;

export const FieldLabel = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  white-space: nowrap;
`;

export const FieldRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const FieldValue = styled.input`
  flex: 1;
  padding: 10px 14px;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 10px;
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray900};
  background-color: ${({ theme }) => theme.colors.white};
  outline: none;

  &:focus {
    border-color: ${({ theme }) => theme.colors.green900};
  }

  &:disabled {
    background-color: ${({ theme }) => theme.colors.white};
    color: ${({ theme }) => theme.colors.gray900};
  }
`;

export const IconButton = styled.button`
  width: 32px;
  height: 32px;
  border: none;
  background: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.gray500};
  border-radius: 8px;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray100};
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

export const ConfirmButton = styled(IconButton)`
  color: ${({ theme }) => theme.colors.green900};
`;

export const CancelButton = styled(IconButton)`
  color: ${({ theme }) => theme.colors.error500};
`;

export const ChangePasswordButton = styled.button`
  flex: 1;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.colors.green900};
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.green900};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
  transition: background-color 0.15s;
  margin-top: 4px;
  white-space: nowrap;

  &:hover {
    background-color: ${({ theme }) => theme.colors.greenlight50};
  }
`;

export const ProfileActionRow = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 4px;
`;

export const LogoutButton = styled.button`
  flex: 1;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.colors.gray300};
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray700};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
  transition: background-color 0.15s;
  white-space: nowrap;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

/* ── 내 계좌 ── */
export const AccountNumberRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
`;

export const AccountLabel = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  white-space: nowrap;
`;

export const AccountNumber = styled.span`
  ${({ theme }) => theme.typography.h4}
  color: ${({ theme }) => theme.colors.gray900};
  ${({ theme }) => theme.util.truncate()}
`;

export const CopyButton = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: none;
  background: none;
  color: ${({ theme }) => theme.colors.gray500};
  ${({ theme }) => theme.typography.caption}
  cursor: pointer;
  border-radius: 6px;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray100};
  }
`;

export const BalanceCard = styled.div`
  background-color: ${({ theme }) => theme.colors.green900};
  border-radius: 14px;
  padding: 20px 24px;
  color: ${({ theme }) => theme.colors.white};
  margin-bottom: 16px;
`;

export const BalanceLabel = styled.div`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.greenlight200};
  margin-bottom: 6px;
  white-space: nowrap;
`;

export const BalanceAmount = styled.div`
  ${({ theme }) => theme.typography.h3}
  color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.util.truncate()}
`;

export const AccountButtons = styled.div`
  display: flex;
  gap: 12px;
`;

export const DepositButton = styled.button`
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.green900};
  color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color 0.15s;
  white-space: nowrap;

  &:hover {
    background-color: ${({ theme }) => theme.colors.green950};
  }
`;

export const WithdrawButton = styled.button`
  flex: 1;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.colors.gray300};
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray700};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color 0.15s;
  white-space: nowrap;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

/* ── 대시보드 ── */
export const DashboardGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

export const SubSection = styled.div``;

export const SubSectionTitle = styled.h4`
  ${({ theme }) => theme.typography.button}
  color: ${({ theme }) => theme.colors.green900};
  margin-bottom: 14px;
  white-space: nowrap;
`;

export const StatRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
`;

export const StatLabel = styled.span`
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray600};
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
`;

export const StatValue = styled.span`
  ${({ theme }) => theme.typography.subtitle3}
  color: ${({ theme }) => theme.colors.gray900};
  white-space: nowrap;
`;

/* ── AI 분석 바 ── */
export const AnalysisRow = styled.div`
  margin-bottom: 12px;
`;

export const AnalysisLabel = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
`;

export const AnalysisName = styled.span`
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray600};
  ${({ theme }) => theme.util.truncate()}
  flex: 1;
  min-width: 0;
`;

export const AnalysisPercent = styled.span`
  ${({ theme }) => theme.typography.button}
  color: ${({ theme }) => theme.colors.gray700};
  flex-shrink: 0;
`;

export const BarTrack = styled.div`
  width: 100%;
  height: 10px;
  background-color: ${({ theme }) => theme.colors.gray100};
  border-radius: 5px;
  overflow: hidden;
`;

export const BarFill = styled.div<{ $width: number; $color: string }>`
  height: 100%;
  width: ${({ $width }) => $width}%;
  background-color: ${({ $color }) => $color};
  border-radius: 5px;
  transition: width 0.4s ease;
`;

/* ── 하이라이트 ── */
export const HighlightCard = styled.div`
  border-radius: 14px;
  overflow: hidden;
  position: relative;
`;

export const HighlightPlaceholder = styled.div`
  height: 180px;
  border-radius: 14px;
  background:
    radial-gradient(circle at top right, rgba(34, 197, 94, 0.2), transparent 40%),
    linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  color: ${({ theme }) => theme.colors.green900};
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 10px;
  padding: 20px;
`;

export const HighlightPlaceholderTitle = styled.strong`
  ${({ theme }) => theme.typography.subtitle3}
  color: inherit;
`;

export const HighlightPlaceholderText = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.green950};
`;

export const HighlightImage = styled.img`
  width: 100%;
  height: 180px;
  object-fit: cover;
`;

export const HighlightBadge = styled.span`
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: rgba(0, 0, 0, 0.5);
  color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.caption}
  padding: 4px 8px;
  border-radius: 6px;
`;

export const HighlightInfo = styled.div`
  padding: 12px 0 0;
`;

export const HighlightDate = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
`;

export const HighlightTitle = styled.h4`
  ${({ theme }) => theme.typography.subtitle3}
  color: ${({ theme }) => theme.colors.gray900};
  margin: 4px 0;
  ${({ theme }) => theme.util.truncate()}
`;

export const HighlightDesc = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

export const HighlightActionButton = styled.button`
  margin-top: 12px;
  padding: 10px 14px;
  border: 1px solid ${({ theme }) => theme.colors.green200};
  border-radius: 10px;
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.green900};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
`;

export const EmptyHint = styled.p`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
`;

/* ── 거래 내역 ── */
export const TransactionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

export const TransactionTitle = styled.h3`
  ${({ theme }) => theme.typography.h5}
  color: ${({ theme }) => theme.colors.gray900};
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
`;

export const FilterButton = styled.button`
  padding: 6px 14px;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 8px;
  background-color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray600};
  cursor: pointer;
`;

export const TransactionItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray100};

  &:last-child {
    border-bottom: none;
  }
`;

export const TransactionDot = styled.span<{ $isPositive: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: ${({ $isPositive, theme }) =>
    $isPositive ? theme.colors.green900 : theme.colors.error400};
  margin-right: 12px;
  flex-shrink: 0;
`;

export const TransactionLeft = styled.div`
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 1;
`;

export const TransactionInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

export const TransactionDate = styled.span`
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray700};
  ${({ theme }) => theme.util.truncate()}
`;

export const TransactionTime = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray400};
  margin-left: 6px;
`;

export const TransactionCategory = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  ${({ theme }) => theme.util.truncate()}
`;

export const TransactionAmount = styled.span<{ $isPositive: boolean }>`
  ${({ theme }) => theme.typography.subtitle3}
  color: ${({ $isPositive, theme }) =>
    $isPositive ? theme.colors.green900 : theme.colors.error500};
  flex-shrink: 0;
  margin-left: 8px;
`;

export const ViewAllButton = styled.button`
  width: 100%;
  padding: 14px;
  margin-top: 8px;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray600};
  ${({ theme }) => theme.typography.body2}
  cursor: pointer;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;
