import type { Metadata } from 'next';
import localFont from 'next/font/local';
import StyledComponentsRegistry from '@/providers/registry';
import QueryProvider from '@/providers/QueryProvider';
import ToastProvider from '@/providers/ToastProvider';
import Header from '@/components/common/Header/Header';

const pretendard = localFont({
  src: '../../public/fonts/PretendardVariable.ttf',
  display: 'swap',
  variable: '--font-pretendard',
});

const jalnan2 = localFont({
  src: '../../public/fonts/Jalnan2TTF.ttf',
  display: 'swap',
  variable: '--font-jalnan2',
});

export const metadata: Metadata = {
  title: 'ConnecTree',
  description: '블록체인 기록 관리 플랫폼',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${jalnan2.variable}`}>
      <body>
        <QueryProvider>
          <StyledComponentsRegistry>
            <Header />
            {children}
          </StyledComponentsRegistry>
          <ToastProvider />
        </QueryProvider>
      </body>
    </html>
  );
}
