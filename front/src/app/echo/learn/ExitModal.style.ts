import styled from 'styled-components';

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

export const ModalBox = styled.div`
  background-color: ${({ theme }) => theme.colors.white};
  border-radius: 1rem;
  padding: 2rem 1.5rem 1.5rem;
  width: 24rem;
  max-width: 90vw;
  text-align: center;
`;

export const IconWrapper = styled.div`
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  color: ${({ theme }) => theme.colors.error500};
  background-color: ${({ theme }) => theme.colors.error100};
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.25rem;
`;

export const Title = styled.h2`
  ${({ theme }) => theme.typography.h5};
  color: ${({ theme }) => theme.colors.gray900};
  margin-bottom: 0.5rem;
`;

export const Description = styled.p`
  ${({ theme }) => theme.typography.body2};
  color: ${({ theme }) => theme.colors.gray400};
  margin-bottom: 1.5rem;
  line-height: 1.5;
`;

export const ButtonGroup = styled.div`
  display: flex;
  gap: 0.75rem;
`;

export const CancelButton = styled.button`
  flex: 1;
  padding: 0.75rem;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 0.5rem;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray700};
  ${({ theme }) => theme.typography.body2};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  cursor: pointer;
  transition: background-color 150ms;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

export const ExitButton = styled.button`
  flex: 1;
  padding: 0.75rem;
  border: none;
  border-radius: 0.5rem;
  background-color: ${({ theme }) => theme.colors.error500};
  color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.body2};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  cursor: pointer;
  transition: background-color 150ms;

  &:hover {
    background-color: ${({ theme }) => theme.colors.error600};
  }
`;
