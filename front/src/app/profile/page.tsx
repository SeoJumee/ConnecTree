'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Brain,
  Camera,
  Check,
  Clock,
  Copy,
  FileText,
  Heart,
  Pencil,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import theme from '@/app/theme';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMonthlyAiReportQuery } from '@/hooks/queries/ai';
import { useMyProfileQuery, useUpdateMyProfileMutation } from '@/hooks/queries/profile';
import { clearAuthSession } from '@/lib/auth-session';
import type { AccountData, Transaction } from './types';
import ProfileSkeleton from './ProfileSkeleton';
import * as S from './profile.style';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_NICKNAME_LENGTH = 20;

const formatCurrency = (value: number) => `₩${value.toLocaleString('ko-KR')}`;
const formatAmount = (value: number) => `${value > 0 ? '+' : ''}${value.toLocaleString('ko-KR')}원`;

const formatJoinedDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value));

const formatShortDate = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
  }).format(new Date(value));

const dummyProfile = {
  id: 'dummy-user',
  username: 'test_user',
  email: 'test_user@example.com',
  nickname: '테스트유저',
  profile_image: null,
  date_joined: '2026-03-19T00:00:00Z',
};

const fallbackAccount: AccountData = {
  accountNumber: '123-456-789012',
  balance: 3200000,
};

const fallbackTransactions: Transaction[] = [
  {
    id: 1,
    date: '2026.03.12',
    time: '13:45',
    category: '자동 입금',
    amount: 50000,
  },
  {
    id: 2,
    date: '2026.03.10',
    time: '11:03',
    category: '정기 구독비',
    amount: -50000,
  },
  {
    id: 3,
    date: '2026.03.09',
    time: '09:14',
    category: '추가 적립금',
    amount: 50000,
  },
];

const ProfilePage = () => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarErrorSrc, setAvatarErrorSrc] = useState<string | null>(null);
  const [editingNickname, setEditingNickname] = useState(false);
  const [tempNickname, setTempNickname] = useState('');

  const { data: profile, isLoading } = useMyProfileQuery();
  const { data: monthlyReport } = useMonthlyAiReportQuery();
  const { mutate: mutateProfile, isPending: isUpdatingProfile } = useUpdateMyProfileMutation();

  const displayProfile = profile ?? dummyProfile;
  const account = fallbackAccount;
  const transactions: Transaction[] = fallbackTransactions;

  const startNicknameEdit = () => {
    if (!profile || isUpdatingProfile) return;
    setEditingNickname(true);
    setTempNickname(profile.nickname);
  };

  const confirmNicknameEdit = () => {
    if (!profile || isUpdatingProfile) return;

    const trimmedNickname = tempNickname.trim();

    if (!trimmedNickname) {
      toast.error('닉네임을 입력해 주세요.');
      return;
    }

    if (trimmedNickname.length > MAX_NICKNAME_LENGTH) {
      toast.error(`닉네임은 ${MAX_NICKNAME_LENGTH}자 이하로 입력해 주세요.`);
      return;
    }

    if (trimmedNickname === profile.nickname) {
      setEditingNickname(false);
      return;
    }

    mutateProfile(
      { nickname: trimmedNickname },
      {
        onSuccess: () => {
          setTempNickname(trimmedNickname);
          setEditingNickname(false);
        },
      },
    );
  };

  const cancelNicknameEdit = () => {
    setTempNickname(profile?.nickname ?? displayProfile.nickname);
    setEditingNickname(false);
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!profile || isUpdatingProfile) return;

    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = '';

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('JPG, PNG, GIF, WebP 형식의 이미지만 업로드할 수 있습니다.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('이미지 크기는 5MB 이하만 업로드할 수 있습니다.');
      return;
    }

    setAvatarErrorSrc(null);
    mutateProfile({ profile_image: file });
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      toast.success('계좌번호를 복사했습니다.');
    } catch {
      toast.error('계좌번호를 복사하지 못했습니다.');
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    toast.success('로그아웃되었습니다.');
    router.replace('/login');
  };

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  return (
    <CenteredPageWrapper>
      <div style={{ width: '100%' }}>
        <S.AvatarSection>
          <S.AvatarWrapper>
            {displayProfile.profile_image && avatarErrorSrc !== displayProfile.profile_image ? (
              <S.Avatar
                src={displayProfile.profile_image}
                alt="프로필 이미지"
                onError={() => setAvatarErrorSrc(displayProfile.profile_image)}
              />
            ) : (
              <S.AvatarFallback>
                <User size={60} strokeWidth={1.5} color={theme.colors.gray400} />
              </S.AvatarFallback>
            )}
            <S.CameraButton
              onClick={() => {
                if (!profile || isUpdatingProfile) return;
                fileInputRef.current?.click();
              }}
              disabled={!profile || isUpdatingProfile}
            >
              <Camera size={18} />
            </S.CameraButton>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarChange}
            />
          </S.AvatarWrapper>
          <div style={{ marginTop: 12, textAlign: 'center', color: theme.colors.gray500 }}>
            가입일 {formatJoinedDate(displayProfile.date_joined)}
          </div>
        </S.AvatarSection>

        <S.ContentRow>
          <S.LeftColumn>
            <S.Card>
              <S.CardTitle>프로필</S.CardTitle>

              <S.ProfileField>
                <S.FieldLabel>UUID</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue value={displayProfile.id} disabled />
                </S.FieldRow>
              </S.ProfileField>

              <S.ProfileField>
                <S.FieldLabel>아이디</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue value={displayProfile.username} disabled />
                </S.FieldRow>
              </S.ProfileField>

              <S.ProfileField>
                <S.FieldLabel>닉네임</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue
                    value={editingNickname ? tempNickname : displayProfile.nickname}
                    disabled={!editingNickname || isUpdatingProfile}
                    maxLength={MAX_NICKNAME_LENGTH}
                    onChange={(event) => setTempNickname(event.target.value)}
                    onKeyDown={(event) => {
                      if (!editingNickname) return;
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        confirmNicknameEdit();
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        cancelNicknameEdit();
                      }
                    }}
                  />
                  {editingNickname ? (
                    <>
                      <S.ConfirmButton onClick={confirmNicknameEdit} disabled={isUpdatingProfile}>
                        <Check size={18} />
                      </S.ConfirmButton>
                      <S.CancelButton onClick={cancelNicknameEdit} disabled={isUpdatingProfile}>
                        <X size={18} />
                      </S.CancelButton>
                    </>
                  ) : (
                    <S.IconButton
                      onClick={startNicknameEdit}
                      disabled={!profile || isUpdatingProfile}
                    >
                      <Pencil size={16} />
                    </S.IconButton>
                  )}
                </S.FieldRow>
                <div
                  style={{
                    color: theme.colors.gray400,
                    fontSize: theme.fontSize.caption,
                    marginTop: 6,
                  }}
                >
                  최대 {MAX_NICKNAME_LENGTH}자, Enter로 저장, Esc로 취소할 수 있습니다.
                </div>
              </S.ProfileField>

              <S.ProfileField>
                <S.FieldLabel>이메일 주소</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue value={displayProfile.email} disabled />
                </S.FieldRow>
              </S.ProfileField>

              <S.ProfileActionRow>
                <S.ChangePasswordButton type="button">비밀번호 변경</S.ChangePasswordButton>
                <S.LogoutButton type="button" onClick={handleLogout}>
                  로그아웃
                </S.LogoutButton>
              </S.ProfileActionRow>
            </S.Card>

            <S.Card>
              <S.CardTitle>내 계좌</S.CardTitle>

              <S.AccountNumberRow>
                <div>
                  <S.AccountLabel>계좌 번호</S.AccountLabel>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <S.AccountNumber>{account.accountNumber}</S.AccountNumber>
                    <S.CopyButton onClick={handleCopyAccount}>
                      <Copy size={14} /> 복사하기
                    </S.CopyButton>
                  </div>
                </div>
              </S.AccountNumberRow>

              <S.BalanceCard>
                <S.BalanceLabel>현재 잔액</S.BalanceLabel>
                <S.BalanceAmount>{formatCurrency(account.balance)}</S.BalanceAmount>
              </S.BalanceCard>

              <S.AccountButtons>
                <S.DepositButton type="button">
                  <ArrowDownLeft size={16} /> 입금
                </S.DepositButton>
                <S.WithdrawButton type="button">
                  <ArrowUpRight size={16} /> 출금
                </S.WithdrawButton>
              </S.AccountButtons>
            </S.Card>
          </S.LeftColumn>

          <S.RightColumn>
            <S.Card>
              <S.DashboardHeader>
                <S.CardTitle
                  style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Sparkles size={20} color={theme.colors.green900} />
                  지난 달 리포트
                </S.CardTitle>
                <S.MonthBadge>
                  {monthlyReport?.year_month
                    ? formatShortDate(monthlyReport.year_month)
                    : '지난 달'}{' '}
                  기준
                </S.MonthBadge>
              </S.DashboardHeader>

              {/* 핵심 요약 벤토 그리드 */}
              <S.BentoGrid>
                <S.BentoCard>
                  <S.BentoIconWrapper $bgColor={theme.colors.gray100} $color={theme.colors.gray700}>
                    <FileText size={18} />
                  </S.BentoIconWrapper>
                  <S.BentoLabel>아카이빙 기록</S.BentoLabel>
                  <S.BentoValue>{monthlyReport?.total_records ?? 0}개</S.BentoValue>
                </S.BentoCard>

                <S.BentoCard>
                  <S.BentoIconWrapper $bgColor="#fee2e2" $color="#ef4444">
                    <Heart size={18} />
                  </S.BentoIconWrapper>
                  <S.BentoLabel>주요 감정</S.BentoLabel>
                  <S.BentoValue>{monthlyReport?.dominant_emotion ?? '-'}</S.BentoValue>
                </S.BentoCard>

                <S.BentoCard>
                  <S.BentoIconWrapper $bgColor="#e0e7ff" $color="#6366f1">
                    <Brain size={18} />
                  </S.BentoIconWrapper>
                  <S.BentoLabel>핵심 주제</S.BentoLabel>
                  <S.BentoValue>{monthlyReport?.dominant_topic ?? '-'}</S.BentoValue>
                </S.BentoCard>

                <S.BentoCard>
                  <S.BentoIconWrapper $bgColor="#fef3c7" $color="#f59e0b">
                    <Users size={18} />
                  </S.BentoIconWrapper>
                  <S.BentoLabel>주요 인물</S.BentoLabel>
                  <S.BentoValue>{monthlyReport?.key_person ?? '-'}</S.BentoValue>
                </S.BentoCard>
              </S.BentoGrid>

              {/* AI 하이라이트 섹션 */}
              <S.AiHighlightWrapper>
                <S.AiHighlightHeader>
                  <S.AiBadge>
                    <Sparkles size={14} /> AI PICK
                  </S.AiBadge>
                  <S.HighlightDate>
                    {monthlyReport?.highlight_content
                      ? formatShortDate(monthlyReport.highlight_content.created_at)
                      : ''}
                  </S.HighlightDate>
                </S.AiHighlightHeader>

                {monthlyReport?.highlight_content ? (
                  <S.HighlightContent>
                    <S.HighlightTitle>지난 달이 가장 빛나는 순간</S.HighlightTitle>
                    <S.HighlightDesc>"{monthlyReport.highlight_content.preview}"</S.HighlightDesc>
                    <S.HighlightActionButton
                      type="button"
                      onClick={() => router.push(`/story/${monthlyReport.highlight_content?.id}`)}
                    >
                      기록 자세히 보기 <ArrowUpRight size={16} />
                    </S.HighlightActionButton>
                  </S.HighlightContent>
                ) : (
                  <S.EmptyHint>지난 달 하이라이트로 선정된 기록이 아직 없습니다.</S.EmptyHint>
                )}
              </S.AiHighlightWrapper>
            </S.Card>

            <S.Card>
              <S.TransactionHeader>
                <S.TransactionTitle>
                  <Clock size={20} /> 거래 내역
                </S.TransactionTitle>
                <S.FilterButton type="button">필터</S.FilterButton>
              </S.TransactionHeader>

              {transactions.map((tx) => (
                <S.TransactionItem key={tx.id}>
                  <S.TransactionLeft>
                    <S.TransactionDot $isPositive={tx.amount > 0} />
                    <S.TransactionInfo>
                      <div>
                        <S.TransactionDate>{tx.date}</S.TransactionDate>
                        <S.TransactionTime>{tx.time}</S.TransactionTime>
                      </div>
                      <S.TransactionCategory>{tx.category}</S.TransactionCategory>
                    </S.TransactionInfo>
                  </S.TransactionLeft>
                  <S.TransactionAmount $isPositive={tx.amount > 0}>
                    {formatAmount(tx.amount)}
                  </S.TransactionAmount>
                </S.TransactionItem>
              ))}

              <S.ViewAllButton type="button">전체 내역 보기</S.ViewAllButton>
            </S.Card>
          </S.RightColumn>
        </S.ContentRow>
      </div>
    </CenteredPageWrapper>
  );
};

export default ProfilePage;
