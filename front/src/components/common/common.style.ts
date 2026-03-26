import styled from 'styled-components';

export const CenteredPageWrapper = styled.div`
  min-height: calc(100vh - 80px);
  display: flex;
  justify-content: center;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 20px 6rem;

  @media (max-width: 1024px) {
    padding: 20px 3rem;
  }

  @media (max-width: 768px) {
    padding: 20px 1.5rem;
  }
`;
