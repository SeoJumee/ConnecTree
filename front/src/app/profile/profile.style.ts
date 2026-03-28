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

/* ── 개선된 대시보드 및 AI 분석 UI ── */
export const DashboardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
`;

export const MonthBadge = styled.span`
  ${({ theme }) => theme.typography.caption}
  background-color: ${({ theme }) => theme.colors.gray100};
  color: ${({ theme }) => theme.colors.gray600};
  padding: 4px 10px;
  border-radius: 20px;
`;

export const BentoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

export const BentoCard = styled.div`
  background-color: ${({ theme }) => theme.colors.gray50};
  border: 1px solid ${({ theme }) => theme.colors.gray100};
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  }
`;

export const BentoIconWrapper = styled.div<{ $bgColor: string; $color: string }>`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background-color: ${({ $bgColor }) => $bgColor};
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
`;

export const BentoLabel = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
  margin-bottom: 4px;
`;

export const BentoValue = styled.span`
  ${({ theme }) => theme.typography.subtitle2}
  color: ${({ theme }) => theme.colors.gray900};
`;

/* AI 하이라이트 스타일 */
const gradientAnimation = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

export const AiHighlightWrapper = styled.div`
  position: relative;
  background: linear-gradient(145deg, #f0fdf4 0%, #ffffff 100%);
  border: 1px solid ${({ theme }) => theme.colors.green100};
  border-radius: 16px;
  padding: 24px;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #22c55e, #3b82f6, #22c55e);
    background-size: 200% 200%;
    animation: ${gradientAnimation} 3s ease infinite;
  }
`;

export const AiHighlightHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

export const AiBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  ${({ theme }) => theme.typography.caption}
  font-weight: bold;
  color: ${({ theme }) => theme.colors.green900};
  background-color: ${({ theme }) => theme.colors.green100};
  padding: 4px 10px;
  border-radius: 20px;
`;

export const HighlightDate = styled.span`
  ${({ theme }) => theme.typography.caption}
  color: ${({ theme }) => theme.colors.gray500};
`;

export const HighlightContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const HighlightTitle = styled.h4`
  ${({ theme }) => theme.typography.subtitle3}
  color: ${({ theme }) => theme.colors.gray900};
`;

export const HighlightDesc = styled.p`
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray700};
  line-height: 1.6;
  font-style: italic;
  background-color: rgba(255, 255, 255, 0.6);
  padding: 16px;
  border-radius: 12px;
  border-left: 3px solid ${({ theme }) => theme.colors.green400};
`;

export const HighlightActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
  padding: 12px;
  border: none;
  border-radius: 12px;
  background-color: ${({ theme }) => theme.colors.gray900};
  color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.button}
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray800};
  }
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
