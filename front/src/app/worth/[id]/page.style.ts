import styled from 'styled-components';

export const NftBanner = styled.section`
  margin-bottom: 1.25rem;
  border-radius: 18px;
  background: linear-gradient(135deg, #df6c58 0%, #e99b52 100%);
  box-shadow: 0 18px 32px rgba(223, 108, 88, 0.2);
  padding: 1.1rem 1.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;

  @media (max-width: 900px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

export const NftBannerContent = styled.div`
  color: #ffffff;
`;

export const NftBannerEyebrow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.84rem;
  font-weight: 800;
  color: #ffe27c;
`;

export const NftBannerTitle = styled.h2`
  margin: 0.4rem 0 0.25rem;
  color: #ffffff;
  font-size: clamp(1.15rem, 1.8vw, 1.65rem);
  font-weight: 800;
  line-height: 1.2;
`;

export const NftBannerDescription = styled.p`
  margin: 0;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.88rem;
  font-weight: 500;
`;

export const NftBannerButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  min-width: 220px;
  border: none;
  border-radius: 14px;
  background: #ffffff;
  color: #9a3f33;
  font-size: 0.9rem;
  font-weight: 800;
  padding: 0.85rem 1rem;
  box-shadow: 0 14px 28px rgba(255, 255, 255, 0.15);
  cursor: pointer;

  @media (max-width: 900px) {
    min-width: 100%;
  }
`;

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

export const Card = styled.div<{ $closed?: boolean }>`
  background: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  ${({ $closed }) =>
    $closed
      ? `
    background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
    border-color: #dbe3ee;
  `
      : ''}
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1rem;
`;

export const HeaderSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

export const WalletSettingsRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

export const OverviewActionGroup = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    width: 100%;
  }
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

export const ClosedStateBadge = styled.span`
  padding: 4px 12px;
  border-radius: 999px;
  background: #eef2f7;
  color: #475569;
  font-size: 12px;
  font-weight: 800;
`;

export const ToneBadge = styled.span<{ $bg: string; $color: string }>`
  padding: 4px 12px;
  border-radius: 100px;
  font-size: 12px;
  font-weight: 700;
  background-color: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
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

export const ClosedHeroPanel = styled.div`
  margin-top: 0.35rem;
  border: 1px solid #d7dee8;
  border-radius: 16px;
  background: linear-gradient(135deg, #eef2f7 0%, #f8fafc 100%);
  padding: 1rem 1.1rem;
`;

export const ClosedHeroTitle = styled.h3`
  margin: 0;
  color: #334155;
  font-size: 1.05rem;
  font-weight: 800;
`;

export const ClosedHeroDescription = styled.p`
  margin: 0.45rem 0 0;
  color: #64748b;
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.55;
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

  &:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
`;

export const SettingsButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0.75rem 1rem;
  border-radius: 14px;
  border: 1px solid #dcfce7;
  background: #f0fdf4;
  color: #166534;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    background: #dcfce7;
  }
`;

export const SessionButton = styled.button<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0.75rem 1rem;
  border-radius: 14px;
  border: 1px solid ${({ $active }) => ($active ? '#bbf7d0' : '#fed7aa')};
  background: ${({ $active }) => ($active ? '#f0fdf4' : '#fff7ed')};
  color: ${({ $active }) => ($active ? '#166534' : '#c2410c')};
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    background: ${({ $active }) => ($active ? '#dcfce7' : '#ffedd5')};
  }
`;

export const ProgressWrapper = styled.div<{ $closed?: boolean }>`
  margin-top: 2rem;
  background: ${({ $closed }) => ($closed ? '#f1f5f9' : '#f9fafb')};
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

export const ProgressFill = styled.div<{ $rate: number; $gradient?: string }>`
  width: ${({ $rate }) => $rate}%;
  height: 100%;
  background: ${({ $gradient }) => $gradient ?? '#6d28d9'};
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

export const InlineSettingsButton = styled.button`
  border: none;
  background: transparent;
  color: #16a34a;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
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

export const InfoList = styled.div`
  font-size: 14px;
  line-height: 1.6;
  color: #4b5563;
`;

export const ClosedSectionNotice = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  border: 1px solid #dbe3ee;
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b;
  font-size: 0.9rem;
  font-weight: 700;
  padding: 0.8rem 0.9rem;
`;

export const MemberDangerZone = styled.div`
  margin-top: 1.5rem;
  padding-top: 1.2rem;
  border-top: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

export const MemberDangerButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
  transition: color 0.2s ease;

  &:hover {
    color: #dc2626;
  }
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

  &:disabled {
    cursor: not-allowed;
    background: #cbd5e1;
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

export const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.38);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  z-index: 1200;
  animation: fadeInOverlay 0.22s ease-out;

  @keyframes fadeInOverlay {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }
`;

export const ModalCard = styled.div`
  width: min(440px, 100%);
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
  padding: 1rem;
  animation: popInCard 0.24s ease-out;

  @keyframes popInCard {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.98);
    }

    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`;

export const NftModalCard = styled(ModalCard)`
  width: min(480px, 100%);
  padding: 1.05rem;
`;

export const NftStatusCard = styled(ModalCard)`
  width: min(400px, 100%);
  min-height: 460px;
  padding: 1.05rem;
`;

export const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

export const ModalTitle = styled.h2`
  margin: 0;
  color: #1f2937;
  font-size: 0.96rem;
  font-weight: 800;
`;

export const ModalCloseButton = styled.button`
  width: 1.8rem;
  height: 1.8rem;
  border: 0;
  border-radius: 999px;
  background: #f3f4f6;
  color: #6b7280;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;

export const ModalDescription = styled.p`
  margin: 0.65rem 0 0;
  color: #8a94a1;
  font-size: 0.78rem;
  line-height: 1.5;
`;

export const NftModalLead = styled.p`
  margin: 0.65rem 0 0;
  color: #6b7280;
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.45;
`;

export const NftInfoPanel = styled.div`
  margin-top: 0.8rem;
  border: 1px solid #ebeff3;
  border-radius: 14px;
  background: #ffffff;
  padding: 0.75rem 0.8rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem 1rem;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

export const NftInfoLabel = styled.div`
  color: #a0a7b2;
  font-size: 0.72rem;
  font-weight: 700;
`;

export const NftInfoValue = styled.div`
  margin-top: 0.2rem;
  color: #454b54;
  font-size: 0.84rem;
  font-weight: 800;
`;

export const FormField = styled.div`
  margin-top: 0.75rem;
`;

export const FieldLabel = styled.label`
  display: block;
  margin-bottom: 0.35rem;
  color: #4b5563;
  font-size: 0.78rem;
  font-weight: 700;
`;

export const FieldInput = styled.input`
  width: 100%;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #f9fafb;
  color: #111827;
  font-size: 0.84rem;
  font-weight: 500;
  padding: 0.7rem 0.8rem;
  outline: none;

  &:focus {
    border-color: #9ad7a2;
    background: #ffffff;
    box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.1);
  }
`;

export const FieldTextarea = styled.textarea`
  width: 100%;
  min-height: 100px;
  border: 1px solid #7bc96f;
  border-radius: 14px;
  background: #ffffff;
  color: #111827;
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.5;
  padding: 0.75rem 0.85rem;
  resize: none;
  outline: none;

  &:focus {
    box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.08);
  }
`;

export const ModalActions = styled.div`
  margin-top: 0.85rem;
  display: flex;
  justify-content: flex-end;
  gap: 0.55rem;

  @media (max-width: 640px) {
    flex-direction: column;
  }
`;

export const SecondaryButton = styled.button`
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #ffffff;
  color: #6b7280;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 0.65rem 0.85rem;
  cursor: pointer;
  min-width: 110px;
`;

export const PrimaryButton = styled.button`
  border: 0;
  border-radius: 10px;
  background: linear-gradient(180deg, #1ca63a 0%, #15852c 100%);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 0.65rem 0.85rem;
  cursor: pointer;
  min-width: 140px;

  &:disabled {
    cursor: not-allowed;
    background: #cbd5e1;
    color: #64748b;
  }
`;

export const TransferModalCard = styled(ModalCard)`
  width: min(500px, 100%);
  padding: 1.05rem;
`;

export const FormHelpText = styled.p`
  margin: 0.35rem 0 0;
  color: #94a3b8;
  font-size: 0.75rem;
  line-height: 1.5;
`;

export const TransferNoticeBox = styled.div`
  margin-top: 0.9rem;
  border: 1px solid #dbeafe;
  border-radius: 14px;
  background: #f8fbff;
  padding: 0.8rem 0.9rem;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.55;
`;

export const GroupHint = styled.div`
  margin-top: 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  color: #6b7280;
  font-size: 0.95rem;
  font-weight: 500;
`;

export const GroupHintTag = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  background: #f0fdf4;
  color: #65a30d;
  font-size: 0.9rem;
  font-weight: 700;
`;

export const InviteSearchBox = styled.div`
  margin-top: 1rem;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  border: 1px solid #d1d5db;
  border-radius: 20px;
  background: #ffffff;
  padding: 0.9rem 1rem;
  color: #9ca3af;

  input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    color: #111827;
    font-size: 0.95rem;
  }
`;

export const SelectedChipList = styled.div`
  margin-top: 0.85rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
`;

export const SelectedChip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.75rem;
  border-radius: 999px;
  border: 1px solid #bbf7d0;
  background: #f7fff8;
  color: #4d7c0f;
  font-size: 0.9rem;
  font-weight: 700;

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    color: inherit;
    padding: 0;
    cursor: pointer;
  }
`;

export const ModalSectionTitle = styled.h3`
  margin: 1.2rem 0 0.8rem;
  color: #4b5563;
  font-size: 1rem;
  font-weight: 800;
`;

export const InviteMemberList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  max-height: 300px;
  overflow-y: auto;
  padding-right: 0.25rem;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #d1d5db;
    border-radius: 999px;
  }
`;

export const InviteMemberItem = styled.button<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.9rem;
  width: 100%;
  border: 1px solid ${({ $selected }) => ($selected ? '#bbf7d0' : '#f3f4f6')};
  border-radius: 18px;
  background: ${({ $selected }) => ($selected ? '#f3fff5' : '#fbfbfb')};
  padding: 1rem 1.1rem;
  cursor: pointer;
  text-align: left;
`;

export const CheckCircle = styled.div<{ $selected: boolean }>`
  width: 2rem;
  height: 2rem;
  border-radius: 12px;
  border: 1.5px solid ${({ $selected }) => ($selected ? '#84cc16' : '#d1d5db')};
  background: ${({ $selected }) => ($selected ? '#84cc16' : '#ffffff')};
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const MemberAvatar = styled.div`
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 999px;
  background: #eef2f7;
  color: #6b7280;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const InviteMemberName = styled.div`
  color: #1f2937;
  font-size: 1rem;
  font-weight: 700;
`;

export const EmptyInviteState = styled.div`
  border: 1px dashed #d1d5db;
  border-radius: 18px;
  padding: 1.2rem 1rem;
  text-align: center;
  color: #94a3b8;
  font-size: 0.92rem;
`;

export const UploadField = styled.label`
  display: block;
  position: relative;
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
`;

export const UploadPlaceholder = styled.div`
  min-height: 130px;
  border: 1.5px solid #d1d5db;
  border-radius: 16px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  color: #9ca3af;

  strong {
    color: #6b7280;
    font-size: 0.82rem;
  }

  span {
    font-size: 0.74rem;
  }
`;

export const UploadIcon = styled.div`
  width: 2.1rem;
  height: 2.1rem;
  border-radius: 999px;
  background: #f3f4f6;
  color: #9ca3af;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

export const UploadPreview = styled.div`
  min-height: 130px;
  border: 1.5px solid #d1d5db;
  border-radius: 16px;
  overflow: hidden;
  background: #ffffff;
`;

export const UploadCaption = styled.div`
  padding: 0.55rem 0.7rem;
  color: #4b5563;
  font-size: 0.76rem;
  font-weight: 700;
`;

export const NftStatusBody = styled.div`
  flex: 1;
  min-height: 340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
`;

export const GeneratingOrb = styled.div`
  width: 68px;
  height: 68px;
  border-radius: 999px;
  border: 4px solid #4b8d37;
  color: #4b8d37;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  animation: spin 1.8s linear infinite;

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }

    100% {
      transform: rotate(360deg);
    }
  }
`;

export const SuccessOrb = styled.div`
  width: 72px;
  height: 72px;
  border-radius: 999px;
  border: 4px solid #bbf7b7;
  color: #4b8d37;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

export const NftStatusTitle = styled.h3`
  margin: 1.1rem 0 0;
  color: #2c3138;
  font-size: 1.2rem;
  font-weight: 800;
`;

export const NftSuccessTitle = styled.h3`
  margin: 1rem 0 0;
  color: #2c3138;
  font-size: 1.4rem;
  font-weight: 800;
`;

export const NftSuccessDescription = styled.p`
  margin: 0.6rem 0 0;
  color: #8b949e;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.5;
`;

export const NftPreviewCard = styled.div`
  width: 178px;
  border-radius: 14px;
  overflow: hidden;
  background: #2a2a2a;
  margin-top: 0.95rem;
  box-shadow: 0 16px 24px rgba(15, 23, 42, 0.14);
`;

export const NftPreviewImage = styled.div`
  position: relative;
  height: 156px;
  background: #d6d3d1;
`;

export const NftPreviewFallback = styled.div`
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  background: linear-gradient(180deg, #d6d3d1 0%, #a8a29e 100%);
`;

export const NftTokenChip = styled.div`
  position: absolute;
  right: 8px;
  bottom: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #6b7280;
  font-size: 0.64rem;
  font-weight: 800;
  padding: 0.2rem 0.38rem;
`;

export const NftPreviewBody = styled.div`
  padding: 0.6rem 0.65rem 0.7rem;
  color: #ffffff;
  text-align: left;
`;

export const NftPreviewTitle = styled.div`
  font-size: 0.8rem;
  font-weight: 800;
`;

export const NftPreviewText = styled.div`
  margin-top: 0.3rem;
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.68rem;
  line-height: 1.35;
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
`;

export const NftPreviewMeta = styled.div`
  margin-top: 0.55rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.62rem;
  font-weight: 700;

  span:first-child {
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    padding: 0.25rem 0.5rem;
  }
`;

export const TerminateModalCard = styled(ModalCard)`
  width: min(460px, 100%);
  padding: 1.1rem;
`;

export const TerminateConfirmCard = styled(ModalCard)`
  width: min(500px, 100%);
  padding: 1.2rem 1.1rem 1.1rem;
  background: #fff7f5;
`;

export const LeaveModalCard = styled(ModalCard)`
  width: min(460px, 100%);
  padding: 1.1rem;
`;

export const DelegateModalCard = styled(ModalCard)`
  width: min(470px, 100%);
  padding: 1.1rem;
`;

export const TerminateModalTitle = styled.h2`
  margin: 0;
  font-size: 1.65rem;
  font-weight: 800;
  color: #212121;
`;

export const TerminateDescription = styled.p`
  margin: 0.8rem 0 0;
  color: #525252;
  font-size: 0.98rem;
  font-weight: 600;
  line-height: 1.5;
`;

export const TerminateVotePanel = styled.div`
  margin-top: 1rem;
  border: 1px solid #ececec;
  border-radius: 16px;
  background: #ffffff;
  padding: 0.95rem 0.9rem;
`;

export const TerminateVoteHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: #3f3f46;
  font-size: 0.96rem;
  font-weight: 700;

  strong {
    font-size: 1.45rem;
    color: #303030;
    line-height: 1;
  }
`;

export const TerminateVoteTrack = styled.div`
  margin-top: 0.9rem;
  width: 100%;
  height: 12px;
  border-radius: 999px;
  background: #eceef1;
  overflow: hidden;
`;

export const TerminateVoteFill = styled.div<{ $rate: number }>`
  width: ${({ $rate }) => $rate}%;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #cb2d17 0%, #9f1f0b 100%);
  transition: width 0.32s ease, transform 0.32s ease;
  transform-origin: left center;
  will-change: width;
`;

export const TerminateActionRow = styled.div`
  margin-top: 1.1rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

export const TerminateGhostButton = styled.button<{ $active?: boolean }>`
  min-height: 54px;
  border-radius: 16px;
  border: 1px solid ${({ $active }) => ($active ? '#bbf7d0' : '#e5e7eb')};
  background: ${({ $active }) => ($active ? '#effcf1' : '#ffffff')};
  color: ${({ $active }) => ($active ? '#2f9e44' : '#3f3f46')};
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
`;

export const TerminatePrimaryButton = styled.button`
  min-height: 54px;
  border-radius: 16px;
  border: none;
  background: linear-gradient(180deg, #d14530 0%, #c43f2c 100%);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    background: #d1d5db;
    color: #9ca3af;
  }
`;

export const TerminateConfirmIcon = styled.div`
  width: 84px;
  height: 84px;
  margin: 0.9rem auto 0;
  border-radius: 999px;
  background: rgba(209, 69, 48, 0.1);
  color: #c43f2c;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const LeaveModalIcon = styled(TerminateConfirmIcon)`
  width: 74px;
  height: 74px;
  margin-top: 0.7rem;
`;

export const TerminateConfirmHeading = styled.h3`
  margin: 1.1rem 0 0;
  color: #2b2b2b;
  font-size: 1.75rem;
  font-weight: 900;
  text-align: center;
`;

export const TerminateConfirmText = styled.p`
  margin: 0.8rem 0 0;
  color: #666666;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.45;
  text-align: center;

  strong {
    color: #d14530;
  }
`;

export const LeaveWarningBox = styled.div`
  margin-top: 1rem;
  border: 1px solid #f4c7c0;
  border-radius: 16px;
  background: #fff7f5;
  padding: 0.95rem 1rem;
  color: #6b4a43;

  strong {
    display: block;
    margin-bottom: 0.35rem;
    color: #c43f2c;
    font-size: 1rem;
  }

  p {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.45;
    font-weight: 600;
  }
`;

export const DelegateSearchBox = styled.div`
  margin-top: 1rem;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  border: 1px solid #d4d4d8;
  border-radius: 16px;
  padding: 0.85rem 0.95rem;
  color: #a1a1aa;

  input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    color: #18181b;
    font-size: 0.95rem;
  }
`;

export const DelegateList = styled.div`
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  max-height: 220px;
  overflow-y: auto;
`;

export const DelegateItem = styled.button<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  border: 1px solid ${({ $selected }) => ($selected ? '#f0b7ad' : '#efefef')};
  border-radius: 16px;
  background: ${({ $selected }) => ($selected ? '#fff5f3' : '#fafafa')};
  padding: 0.95rem 1rem;
  text-align: left;
  cursor: pointer;
`;

export const DelegateCheck = styled.div<{ $selected: boolean }>`
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 2px solid ${({ $selected }) => ($selected ? '#d14530' : '#d4d4d8')};
  background: ${({ $selected }) => ($selected ? '#d14530' : '#ffffff')};
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const DelegateAvatar = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #71717a;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const DelegateName = styled.div`
  color: #27272a;
  font-size: 1rem;
  font-weight: 800;
`;
