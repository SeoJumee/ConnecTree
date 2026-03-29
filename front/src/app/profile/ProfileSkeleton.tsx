'use client';

import * as S from './profile.style';
import { CenteredPageWrapper } from '@/components/common/common.style';

const ProfileSkeleton = () => (
  <CenteredPageWrapper>
    <div style={{ width: '100%' }}>
      {/* 아바타 섹션 스켈레톤 */}
      <S.AvatarSection>
        <S.ShimmerCircle />
        <div style={{ marginTop: 12 }}>
          <S.ShimmerLine $width="120px" $height={14} />
        </div>
      </S.AvatarSection>

      <S.ContentRow>
        <S.LeftColumn>
          {/* 프로필 카드 스켈레톤 */}
          <S.Card>
            <S.ShimmerLine $width="80px" $height={24} style={{ marginBottom: 20 }} />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} style={{ marginBottom: 16 }}>
                <S.ShimmerLine $width="50px" $height={12} style={{ marginBottom: 8 }} />
                <S.ShimmerLine $width="100%" $height={40} />
              </div>
            ))}
          </S.Card>

          {/* 계좌 카드 스켈레톤 */}
          <S.Card>
            <S.ShimmerLine $width="80px" $height={24} style={{ marginBottom: 20 }} />
            <S.ShimmerLine $width="100%" $height={100} style={{ borderRadius: 14 }} />
          </S.Card>
        </S.LeftColumn>

        <S.RightColumn>
          {/* 대시보드 카드 스켈레톤 (구 DashboardGrid -> 현 BentoGrid 대응) */}
          <S.Card>
            <S.DashboardHeader>
              <S.ShimmerLine $width="150px" $height={24} />
              <S.ShimmerLine $width="60px" $height={20} />
            </S.DashboardHeader>

            {/* 벤토 그리드 영역 */}
            <S.BentoGrid>
              {[1, 2, 3, 4].map((i) => (
                <S.BentoCard key={i}>
                  <S.ShimmerLine
                    $width="36px"
                    $height={36}
                    style={{ marginBottom: 12, borderRadius: 10 }}
                  />
                  <S.ShimmerLine $width="60%" $height={12} style={{ marginBottom: 8 }} />
                  <S.ShimmerLine $width="40%" $height={20} />
                </S.BentoCard>
              ))}
            </S.BentoGrid>

            {/* AI 하이라이트 영역 */}
            <div style={{ marginTop: 24 }}>
              <S.ShimmerLine $width="100%" $height={180} style={{ borderRadius: 16 }} />
            </div>
          </S.Card>

          {/* 거래 내역 스켈레톤 */}
          <S.Card>
            <S.ShimmerLine $width="100px" $height={24} style={{ marginBottom: 20 }} />
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ padding: '14px 0', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <S.ShimmerLine $width="60%" $height={20} />
                  <S.ShimmerLine $width="20%" $height={20} />
                </div>
              </div>
            ))}
          </S.Card>
        </S.RightColumn>
      </S.ContentRow>
    </div>
  </CenteredPageWrapper>
);

export default ProfileSkeleton;
