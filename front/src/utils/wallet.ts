/**
 * 1. 금액 포맷팅 유틸리티
 * @param amount 숫자 금액
 * @returns ₩ 기호와 콤마가 포함된 문자열 (ex: ₩ 3,200,000)
 */
export const formatCurrency = (amount: number): string => {
  return `₩ ${amount.toLocaleString()}`;
};

/**
 * 2. D-Day 계산 유틸리티
 * @param startDate ISO 형식의 날짜 문자열 (예: "2026-03-13")
 * @returns 현재 날짜(2026-03-25) 기준 차이 (예: "D+12")
 */
export const getDDay = (startDate: string): string => {
  const start = new Date(startDate);
  const today = new Date('2026-03-25'); // 실제 서비스에서는 new Date() 사용

  // 시간차를 일 단위로 계산
  const diffTime = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return diffDays >= 0 ? `D+${diffDays}` : `D${diffDays}`;
};

/**
 * 3. 상태 매핑 상수
 * 서버의 영문 상태 코드를 화면에 보여줄 한글 텍스트와 색상으로 매핑
 */
export const STATUS_MAP = {
  NFT_ISSUED: {
    label: '★ NFT 발급 완료',
    color: '#A0AEC0', // gray400 계열
  },
  NFT_AVAILABLE: {
    label: '★ NFT 발급 가능',
    color: '#E53E3E', // error500 계열
  },
  TERMINATED: {
    label: '해지 완료',
    color: '#A0AEC0', // gray400 계열
  },
  IN_PROGRESS: {
    label: null,
    color: null,
  },
};

/**
 * 4. 지갑 타입 한글 매핑
 * 서버의 영문 타입을 화면 배지용 한글로 변환
 */
export const TYPE_NAME_MAP = {
  AMOUNT: '금액형',
  DATE: '날짜형',
  FREE: '자유형',
} as const;
