import styled from 'styled-components';

export const LabelWrapper = styled.div`
  user-select: none;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

export const NameCard = styled.div`
  background-color: rgba(255, 255, 255, 0.95);
  padding: 0.375rem 0.75rem;
  border-radius: 0.75rem;
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
  border: 2px solid #ffffff;
  display: flex;
  align-items: center;
`;

export const NameText = styled.span`
  font-size: 12px;
  font-weight: 900;
  color: #1e293b;
  white-space: nowrap;
`;
