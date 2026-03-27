'use client';

import { ArrowLeft, ImageIcon, Sparkles } from 'lucide-react';

import * as S from '../page.style';

interface WorthDetailHeaderProps {
  onBack: () => void;
  onOpenNftModal: () => void;
  showNftBanner: boolean;
}

const WorthDetailHeader = ({ onBack, onOpenNftModal, showNftBanner }: WorthDetailHeaderProps) => {
  return (
    <>
      <S.BackButton onClick={onBack}>
        <ArrowLeft size={18} /> 목록으로
      </S.BackButton>

      {showNftBanner ? (
        <S.NftBanner>
          <S.NftBannerContent>
            <S.NftBannerEyebrow>
              <Sparkles size={16} fill="currentColor" />
              목표 달성 완료!
            </S.NftBannerEyebrow>
            <S.NftBannerTitle>우리의 추억을 영원히 남겨보세요</S.NftBannerTitle>
            <S.NftBannerDescription>
              달성 기념 가치 증표(NFT)를 발급받을 수 있어요.
            </S.NftBannerDescription>
          </S.NftBannerContent>

          <S.NftBannerButton type="button" onClick={onOpenNftModal}>
            <ImageIcon size={18} />
            가치 증표(NFT) 발급
          </S.NftBannerButton>
        </S.NftBanner>
      ) : null}
    </>
  );
};

export default WorthDetailHeader;
