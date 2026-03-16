import type { Metadata } from 'next';
import StyledComponentsRegistry from '@/providers/registry';
import { GlobalStyle } from '@/styles/global';
import { ThemeProvider } from 'styled-components';
import theme from '@/app/theme';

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
        <StyledComponentsRegistry>
          <ThemeProvider theme={theme}>
            <GlobalStyle />
            {children}
          </ThemeProvider>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
