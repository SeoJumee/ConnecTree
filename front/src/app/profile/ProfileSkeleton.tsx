'use client';

import * as S from './profile.style';
import { CenteredPageWrapper } from '@/components/common/common.style';

const ProfileSkeleton = () => (
  <CenteredPageWrapper>
    <div style={{ width: '100%' }}>
      <S.AvatarSection>
        <S.AvatarWrapper>
          <S.ShimmerCircle />
        </S.AvatarWrapper>
      </S.AvatarSection>

      <S.ContentRow>
        <S.LeftColumn>
          {/* 내 프로필 shimmer */}
          <S.Card>
            <S.ShimmerLine $width="30%" $height={22} />
            <S.ProfileField>
              <S.ShimmerLine $width="40px" $height={14} />
              <S.ShimmerLine $width="100%" $height={36} style={{ marginTop: 6 }} />
            </S.ProfileField>
            <S.ProfileField>
              <S.ShimmerLine $width="40px" $height={14} />
              <S.ShimmerLine $width="100%" $height={36} style={{ marginTop: 6 }} />
            </S.ProfileField>
            <S.ProfileField>
              <S.ShimmerLine $width="70px" $height={14} />
              <S.ShimmerLine $width="100%" $height={36} style={{ marginTop: 6 }} />
            </S.ProfileField>
            <S.ShimmerLine
              $width="100%"
              $height={40}
              style={{ marginTop: 16, borderRadius: '8px' }}
            />
          </S.Card>

          {/* 내 계좌 shimmer */}
          <S.Card>
            <S.ShimmerLine $width="30%" $height={22} />
            <S.ShimmerLine $width="50%" $height={14} style={{ marginTop: 16 }} />
            <S.ShimmerLine $width="70%" $height={18} style={{ marginTop: 6 }} />
            <S.ShimmerLine
              $width="100%"
              $height={64}
              style={{ marginTop: 16, borderRadius: '12px' }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <S.ShimmerLine $width="50%" $height={40} style={{ borderRadius: '8px' }} />
              <S.ShimmerLine $width="50%" $height={40} style={{ borderRadius: '8px' }} />
            </div>
          </S.Card>
        </S.LeftColumn>

        <S.RightColumn>
          {/* 대시보드 shimmer */}
          <S.Card>
            <S.ShimmerLine $width="30%" $height={22} />
            <S.DashboardGrid>
              <div>
                <S.ShimmerLine $width="60%" $height={16} style={{ marginTop: 16 }} />
                <S.ShimmerLine $width="100%" $height={14} style={{ marginTop: 10 }} />
                <S.ShimmerLine $width="100%" $height={14} style={{ marginTop: 8 }} />
                <S.ShimmerLine $width="100%" $height={14} style={{ marginTop: 8 }} />
                <S.ShimmerLine $width="100%" $height={14} style={{ marginTop: 8 }} />
                <S.ShimmerLine $width="60%" $height={16} style={{ marginTop: 24 }} />
                <S.ShimmerLine $width="100%" $height={12} style={{ marginTop: 12 }} />
                <S.ShimmerLine $width="100%" $height={12} style={{ marginTop: 10 }} />
                <S.ShimmerLine $width="100%" $height={12} style={{ marginTop: 10 }} />
              </div>
              <div>
                <S.ShimmerLine $width="60%" $height={16} style={{ marginTop: 16 }} />
                <S.ShimmerLine
                  $width="100%"
                  $height={140}
                  style={{ marginTop: 10, borderRadius: '12px' }}
                />
              </div>
            </S.DashboardGrid>
          </S.Card>

          {/* 거래 내역 shimmer */}
          <S.Card>
            <S.ShimmerLine $width="30%" $height={22} />
            <S.ShimmerLine $width="100%" $height={40} style={{ marginTop: 16 }} />
            <S.ShimmerLine $width="100%" $height={40} style={{ marginTop: 8 }} />
            <S.ShimmerLine $width="100%" $height={40} style={{ marginTop: 8 }} />
          </S.Card>
        </S.RightColumn>
      </S.ContentRow>
    </div>
  </CenteredPageWrapper>
);

export default ProfileSkeleton;
