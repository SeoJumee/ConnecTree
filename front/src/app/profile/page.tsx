'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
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
import {
  useDeleteMyProfileMutation,
  useMyProfileQuery,
  useMyWalletQuery,
  useUpdateMyProfileMutation,
} from '@/hooks/queries/profile';
import { clearAuthSession } from '@/lib/auth-session';
import type { AccountData, PersonalWalletTransaction, Transaction } from './types';
import ProfileSkeleton from './ProfileSkeleton';
import * as S from './profile.style';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_NICKNAME_LENGTH = 20;

const formatCurrency = (value: number, symbol = '₩') => `${symbol}${value.toLocaleString('ko-KR')}`;

const formatAmount = (value: number, symbol = '₩') =>
  `${value > 0 ? '+' : '-'}${symbol}${Math.abs(value).toLocaleString('ko-KR')}`;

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

const formatWalletUpdatedDate = (value?: string) => {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

const mapTransactionCategory = (transaction: PersonalWalletTransaction) => {
  const trimmedDescription = transaction.description?.trim();
  if (trimmedDescription) {
    return trimmedDescription;
  }

  switch (transaction.type) {
    case 'INCOME':
      return '입금';
    case 'EXPENSE':
      return '출금';
    case 'TERMINATE':
      return '해지 정산';
    default:
      return '거래';
  }
};

const mapWalletTransaction = (transaction: PersonalWalletTransaction): Transaction => {
  const numericAmount = Number(transaction.amount ?? 0);
  const isPositive = transaction.type === 'INCOME';
  const signedAmount = isPositive ? Math.abs(numericAmount) : -Math.abs(numericAmount);
  const createdAt = new Date(transaction.created_at);

  return {
    id: transaction.id,
    date: new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(createdAt),
    time: new Intl.DateTimeFormat('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(createdAt),
    category: mapTransactionCategory(transaction),
    amount: signedAmount,
    rawType: transaction.type,
    rawStatus: transaction.status,
  };
};

const ProfilePage = () => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarErrorSrc, setAvatarErrorSrc] = useState<string | null>(null);
  const [editingNickname, setEditingNickname] = useState(false);
  const [tempNickname, setTempNickname] = useState('');

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useMyProfileQuery();
  const { data: wallet, isLoading: isWalletLoading, isError: isWalletError } = useMyWalletQuery();
  const { data: monthlyReport } = useMonthlyAiReportQuery();
  const { mutate: mutateProfile, isPending: isUpdatingProfile } = useUpdateMyProfileMutation();
  const { mutate: deleteMyProfile, isPending: isDeletingProfile } = useDeleteMyProfileMutation();

  const isProfileActionPending = isUpdatingProfile || isDeletingProfile;

  const account = useMemo<AccountData | null>(() => {
    if (!wallet) {
      return null;
    }

    return {
      accountNumber: wallet.wallet_address,
      balance: Number(wallet.balance ?? 0),
      networkName: wallet.network_name,
      networkSymbol: wallet.network_symbol,
      updatedAt: wallet.updated_at,
    };
  }, [wallet]);

  const transactions = useMemo<Transaction[]>(
    () => (wallet?.transactions ?? []).map(mapWalletTransaction),
    [wallet],
  );

  const startNicknameEdit = () => {
    if (!profile || isProfileActionPending) {
      return;
    }

    setEditingNickname(true);
    setTempNickname(profile.nickname);
  };

  const confirmNicknameEdit = () => {
    if (!profile || isProfileActionPending) {
      return;
    }

    const trimmedNickname = tempNickname.trim();

    if (!trimmedNickname) {
      toast.error('닉네임을 입력해 주세요.');
      return;
    }

    if (trimmedNickname.length < 2 || trimmedNickname.length > MAX_NICKNAME_LENGTH) {
      toast.error(`닉네임은 2자 이상 ${MAX_NICKNAME_LENGTH}자 이하로 입력해 주세요.`);
      return;
    }

    if (!/^[가-힣a-zA-Z0-9]+$/.test(trimmedNickname)) {
      toast.error('닉네임은 한글, 영문, 숫자만 사용할 수 있습니다.');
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
    setTempNickname(profile?.nickname ?? '');
    setEditingNickname(false);
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!profile || isProfileActionPending) {
      return;
    }

    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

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
    if (!account?.accountNumber) {
      toast.error('복사할 계좌 정보가 없습니다.');
      return;
    }

    try {
      await navigator.clipboard.writeText(account.accountNumber);
      toast.success('계좌 정보를 복사했습니다.');
    } catch {
      toast.error('계좌 정보를 복사하지 못했습니다.');
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    toast.success('로그아웃되었습니다.');
    router.replace('/login');
  };

  const handleWithdraw = () => {
    if (!profile || isProfileActionPending) {
      return;
    }

    const shouldProceed = window.confirm(
      '회원 탈퇴를 진행하면 계정을 다시 사용할 수 없습니다. 계속할까요?',
    );

    if (!shouldProceed) {
      return;
    }

    const password = window.prompt('회원 탈퇴를 위해 비밀번호를 입력해 주세요.');

    if (password === null) {
      return;
    }

    const trimmedPassword = password.trim();

    if (!trimmedPassword) {
      toast.error('비밀번호를 입력해 주세요.');
      return;
    }

    deleteMyProfile(
      { password: trimmedPassword },
      {
        onSuccess: () => {
          clearAuthSession();
          router.replace('/login');
        },
      },
    );
  };

  if (isProfileLoading) {
    return <ProfileSkeleton />;
  }

  if (isProfileError || !profile) {
    return (
      <CenteredPageWrapper>
        <S.Card style={{ width: '100%', maxWidth: 560 }}>
          <S.CardTitle>마이페이지</S.CardTitle>
          <S.EmptyHint>프로필 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</S.EmptyHint>
        </S.Card>
      </CenteredPageWrapper>
    );
  }

  return (
    <CenteredPageWrapper>
      <div style={{ width: '100%' }}>
        <S.AvatarSection>
          <S.AvatarWrapper>
            {profile.profile_image && avatarErrorSrc !== profile.profile_image ? (
              <S.Avatar
                src={profile.profile_image}
                alt="프로필 이미지"
                onError={() => setAvatarErrorSrc(profile.profile_image)}
              />
            ) : (
              <S.AvatarFallback>
                <User size={60} strokeWidth={1.5} color={theme.colors.gray400} />
              </S.AvatarFallback>
            )}
            <S.CameraButton
              onClick={() => {
                if (isProfileActionPending) {
                  return;
                }

                fileInputRef.current?.click();
              }}
              disabled={isProfileActionPending}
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
            가입일 {formatJoinedDate(profile.date_joined)}
          </div>
        </S.AvatarSection>

        <S.ContentRow>
          <S.LeftColumn>
            <S.Card>
              <S.CardTitle>프로필</S.CardTitle>

              <S.ProfileField>
                <S.FieldLabel>UUID</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue value={profile.id} disabled />
                </S.FieldRow>
              </S.ProfileField>

              <S.ProfileField>
                <S.FieldLabel>닉네임</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue
                    value={editingNickname ? tempNickname : profile.nickname}
                    disabled={!editingNickname || isProfileActionPending}
                    maxLength={MAX_NICKNAME_LENGTH}
                    onChange={(event) => setTempNickname(event.target.value)}
                    onKeyDown={(event) => {
                      if (!editingNickname) {
                        return;
                      }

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
                      <S.ConfirmButton
                        onClick={confirmNicknameEdit}
                        disabled={isProfileActionPending}
                      >
                        <Check size={18} />
                      </S.ConfirmButton>
                      <S.CancelButton
                        onClick={cancelNicknameEdit}
                        disabled={isProfileActionPending}
                      >
                        <X size={18} />
                      </S.CancelButton>
                    </>
                  ) : (
                    <S.IconButton onClick={startNicknameEdit} disabled={isProfileActionPending}>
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
                  한글, 영문, 숫자만 가능하며 2자 이상 20자 이하로 입력해 주세요.
                </div>
              </S.ProfileField>

              <S.ProfileField>
                <S.FieldLabel>이메일</S.FieldLabel>
                <S.FieldRow>
                  <S.FieldValue value={profile.email} disabled />
                </S.FieldRow>
              </S.ProfileField>

              <S.ProfileActionRow>
                <S.LogoutButton type="button" onClick={handleLogout} disabled={isDeletingProfile}>
                  로그아웃
                </S.LogoutButton>
                <S.WithdrawButton
                  type="button"
                  onClick={handleWithdraw}
                  disabled={isProfileActionPending}
                >
                  회원 탈퇴
                </S.WithdrawButton>
              </S.ProfileActionRow>
            </S.Card>

            <S.Card>
              <S.CardTitle>내 계좌</S.CardTitle>

              {isWalletLoading ? (
                <S.EmptyHint>계좌 정보를 불러오는 중입니다.</S.EmptyHint>
              ) : account ? (
                <>
                  <S.AccountNumberRow>
                    <div>
                      <S.AccountLabel>지갑 주소</S.AccountLabel>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <S.AccountNumber>{account.accountNumber}</S.AccountNumber>
                        <S.CopyButton onClick={handleCopyAccount}>
                          <Copy size={14} /> 복사하기
                        </S.CopyButton>
                      </div>
                    </div>
                  </S.AccountNumberRow>

                  <S.BalanceCard>
                    <S.BalanceLabel>
                      현재 잔액
                      {account.networkSymbol ? ` · ${account.networkSymbol}` : ''}
                    </S.BalanceLabel>
                    <S.BalanceAmount>
                      {formatCurrency(account.balance, account.networkSymbol || '₩')}
                    </S.BalanceAmount>
                  </S.BalanceCard>

                  <S.EmptyHint>
                    {[
                      account.networkName ? `network: ${account.networkName}` : null,
                      account.updatedAt
                        ? `최근 갱신: ${formatWalletUpdatedDate(account.updatedAt)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </S.EmptyHint>
                </>
              ) : (
                <S.EmptyHint>
                  {isWalletError
                    ? '계좌 정보를 불러오지 못했습니다.'
                    : '연결된 계좌 정보가 없습니다.'}
                </S.EmptyHint>
              )}
            </S.Card>
          </S.LeftColumn>

          <S.RightColumn>
            <S.Card>
              <S.DashboardHeader>
                <S.CardTitle
                  style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Sparkles size={20} color={theme.colors.green900} />
                  지난달 리포트
                </S.CardTitle>
                <S.MonthBadge>
                  {monthlyReport?.year_month
                    ? formatShortDate(monthlyReport.year_month)
                    : '집계 중'}
                </S.MonthBadge>
              </S.DashboardHeader>

              <S.BentoGrid>
                <S.BentoCard>
                  <S.BentoIconWrapper $bgColor={theme.colors.gray100} $color={theme.colors.gray700}>
                    <FileText size={18} />
                  </S.BentoIconWrapper>
                  <S.BentoLabel>아카이브 기록</S.BentoLabel>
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
                  <S.BentoLabel>회상 주제</S.BentoLabel>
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
                    <S.HighlightTitle>지난달 가장 빛나던 순간</S.HighlightTitle>
                    <S.HighlightDesc>{`"${monthlyReport.highlight_content.preview}"`}</S.HighlightDesc>
                    <S.HighlightActionButton
                      type="button"
                      onClick={() => router.push(`/story/${monthlyReport.highlight_content?.id}`)}
                    >
                      기록 자세히 보기 <ArrowUpRight size={16} />
                    </S.HighlightActionButton>
                  </S.HighlightContent>
                ) : (
                  <S.EmptyHint>지난달 하이라이트로 선정된 기록이 아직 없습니다.</S.EmptyHint>
                )}
              </S.AiHighlightWrapper>
            </S.Card>

            <S.Card>
              <S.TransactionHeader>
                <S.TransactionTitle>
                  <Clock size={20} /> 입출금 내역
                </S.TransactionTitle>
              </S.TransactionHeader>

              {isWalletLoading ? (
                <S.EmptyHint>거래 내역을 불러오는 중입니다.</S.EmptyHint>
              ) : transactions.length ? (
                <>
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
                        {formatAmount(tx.amount, account?.networkSymbol || '₩')}
                      </S.TransactionAmount>
                    </S.TransactionItem>
                  ))}
                </>
              ) : (
                <S.EmptyHint>
                  {isWalletError
                    ? '거래 내역을 불러오지 못했습니다.'
                    : '표시할 입출금 내역이 없습니다.'}
                </S.EmptyHint>
              )}
            </S.Card>
          </S.RightColumn>
        </S.ContentRow>
      </div>
    </CenteredPageWrapper>
  );
};

export default ProfilePage;
