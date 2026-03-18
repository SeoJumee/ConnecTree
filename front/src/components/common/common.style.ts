'use client';

import styled from 'styled-components';

export const CenteredPageWrapper = styled.div`
  min-height: calc(100vh - 80px);
  display: flex;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.bgColor};
  padding: 20px 17.5%;
`;
