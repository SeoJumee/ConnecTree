import { css } from 'styled-components';

/** 자주 사용하는 색상들 */
const colors = {
  white: '#FFFFFF',
  black: '#000000',
  bgColor: '#FBFDFF',
  gray25: '#FDFDFD',
  gray50: '#FAFAFA',
  gray100: '#F5F5F5',
  gray200: '#E9EAEB',
  gray300: '#D5D7DA',
  gray400: '#999999',
  gray500: '#797979',
  gray600: '#595959',
  gray700: '#333333',
  gray800: '#202020',
  gray900: '#151515',
  gray950: '#0C0C0C',

  error25: '#FFFBFA',
  error50: '#FEF3F2',
  error100: '#FEE4E2',
  error200: '#FECDCA',
  error300: '#FDA29B',
  error400: '#F97066',
  error500: '#F04438',
  error600: '#D92D20',
  error700: '#B42318',
  error800: '#912018',
  error900: '#7A271A',
  error950: '#55160C',

  warning25: '#FFFCF5',
  warning50: '#FFFAEB',
  warning100: '#FEF0C7',
  warning200: '#FEDF89',
  warning300: '#FEC84B',
  warning400: '#FDB022',
  warning500: '#F79009',
  warning600: '#DC6803',
  warning700: '#B54708',
  warning800: '#93370D',
  warning900: '#7A2E0E',
  warning950: '#4E1D09',

  success25: '#F6FEF9',
  success50: '#ECFDF3',
  success100: '#D1FADF',
  success200: '#A6F4C5',
  success300: '#6CE9A6',
  success400: '#32D583',
  success500: '#12B76A',
  success600: '#039855',
  success700: '#027A48',
  success800: '#05603A',
  success900: '#054F31',
  success950: '#053321',

  greengray25: '#FCFDFC',
  greengray50: '#F8FCF8',
  greengray100: '#EBF5EA',
  greengray200: '#C1DDC1',
  greengray300: '#A7C2A4',
  greengray400: '#87A686',
  greengray500: '#758C75',
  greengray600: '#4C664F',
  greengray700: '#2D4E2D',
  greengray800: '#0E3810',
  greengray900: '#102311',
  greengray950: '#0D1C0E',

  greenlight25: '#F5FFF5',
  greenlight50: '#F0FFF1',
  greenlight100: '#E0FEE1',
  greenlight200: '#BBFEB9',
  greenlight300: '#82FD7C',
  greenlight400: '#36FA3D',
  greenlight500: '#0BEC31',
  greenlight600: '#03C900',
  greenlight700: '#02A20C',
  greenlight800: '#06861D',
  greenlight900: '#0B6F18',
  greenlight950: '#094106',

  green25: '#F5FFF5',
  green50: '#EFFFF1',
  green100: '#D1FFD3',
  green200: '#B2FFB5',
  green300: '#84FF8C',
  green400: '#53FD61',
  green500: '#2EFA4D',
  green600: '#19EF15',
  green700: '#17D327',
  green800: '#27A918',
  green900: '#198519',
  green950: '#105615',

  purple25: '#F9F5FF',
  purple50: '#F3E8FF',
  purple100: '#E9D7FE',
  purple600: '#7F56D9',
  purple700: '#6B46C1',
  purple800: '#53389E',
  purple900: '#42307D',
};

/** 지갑 타입별 시맨틱 설정 */
const wallet = {
  금액형: {
    text: colors.purple700,
    bg: colors.purple50,
    gradient: 'linear-gradient(90deg, #AB00F5 0%, #3400AC 100%)',
  },
  날짜형: {
    text: colors.success700,
    bg: colors.success50,
    gradient: 'linear-gradient(90deg, #00E174 0%, #00A63D 100%)',
  },
  자유형: {
    text: colors.warning700,
    bg: colors.warning50,
    gradient: 'transparent',
  },
};

export const STATUS_CONFIG = {
  NFT_ISSUED: { label: '★ NFT 발급 완료', color: '#A0AEC0' }, // gray
  NFT_AVAILABLE: { label: '★ NFT 발급 가능', color: '#E53E3E' }, // red
  TERMINATED: { label: '해지 완료', color: '#A0AEC0' }, // gray
};
/** 반응형 사이즈 */
const mediaSize = {
  xs: 'screen and (max-width: 400px)',
  sm: 'screen and (max-width: 640px)',
  md: 'screen and (max-width: 768px)',
  lg: 'screen and (max-width: 1024px)',
  xl: 'screen and (max-width: 1280px)',
  '2xl': 'screen and (max-width: 1536px)',
};

/** 폰트 크기 (base 16px) */
const fontSize = {
  h1: '2.5rem',
  h2: '2rem',
  h3: '1.5rem',
  h4: '1.25rem',
  h5: '1.125rem',
  h6: '1rem',
  subtitle1: '1.5rem',
  subtitle2: '1.25rem',
  subtitle3: '1rem',
  body1: '1rem',
  body2: '0.875rem',
  button: '0.875rem',
  caption: '0.75rem',
};

const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

/**
 * 타이포그래피 프리셋
 * 사용법: ${({ theme }) => theme.typography.h1}
 */
const typography = {
  h1: css`
    font-size: ${fontSize.h1};
    font-weight: ${fontWeight.bold};
  `,
  h2: css`
    font-size: ${fontSize.h2};
    font-weight: ${fontWeight.bold};
  `,
  h3: css`
    font-size: ${fontSize.h3};
    font-weight: ${fontWeight.bold};
  `,
  h4: css`
    font-size: ${fontSize.h4};
    font-weight: ${fontWeight.bold};
  `,
  h5: css`
    font-size: ${fontSize.h5};
    font-weight: ${fontWeight.bold};
  `,
  h6: css`
    font-size: ${fontSize.h6};
    font-weight: ${fontWeight.bold};
  `,
  subtitle1: css`
    font-size: ${fontSize.subtitle1};
    font-weight: ${fontWeight.medium};
  `,
  subtitle2: css`
    font-size: ${fontSize.subtitle2};
    font-weight: ${fontWeight.medium};
  `,
  subtitle3: css`
    font-size: ${fontSize.subtitle3};
    font-weight: ${fontWeight.medium};
  `,
  body1: css`
    font-size: ${fontSize.body1};
    font-weight: ${fontWeight.regular};
  `,
  body2: css`
    font-size: ${fontSize.body2};
    font-weight: ${fontWeight.regular};
  `,
  button: css`
    font-size: ${fontSize.button};
    font-weight: ${fontWeight.bold};
  `,
  caption: css`
    font-size: ${fontSize.caption};
    font-weight: ${fontWeight.regular};
  `,
};

/** 그 외의 크기 */
const size = {
  xs: '0.2em',
  sm: '0.4em',
  md: '0.6em',
  lg: '1em',
  xl: '1.4em',
  '2xl': '1.6em',
};

/** 유틸리티 */
const util = {
  truncate: () => css`
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `,
};

const theme = {
  colors,
  mediaSize,
  fontSize,
  fontWeight,
  wallet,
  STATUS_CONFIG,
  typography,
  size,
  util,
};

export default theme;

/** 타입 재정의를 위함 ( "styled-components" 변수 타입 추론을 위함( 자동완성 ) ) */
export type Theme = typeof theme;
