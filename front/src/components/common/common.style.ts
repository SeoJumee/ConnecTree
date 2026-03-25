'use client';

import styled from 'styled-components';

export const CenteredPageWrapper = styled.div`
  min-height: calc(100vh - 80px);
  display: flex;
  justify-content: center;
  max-width: 1200px;

  min-width: calc(768px + 16.25rem);
  margin: 0 auto;
  padding: 20px 6rem;
`;
