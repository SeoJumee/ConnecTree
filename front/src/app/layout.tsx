import type { Metadata } from 'next';
import StyledComponentsRegistry from '@/providers/registry';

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
    <html lang="ko">
      <body>
        <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
      </body>
    </html>
  );
}
