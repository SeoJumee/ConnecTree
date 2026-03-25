'use client';

import styled from 'styled-components';

export const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

export const ModalContainer = styled.div`
  background: white;
  width: 100%;
  max-width: 440px;
  border-radius: 24px;
  padding: 24px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

export const ModalHeader = styled.div`
  display: flex;
  justify-content: flex-end;
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray900};
`;

export const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const SectionTitle = styled.h4`
  font-size: 16px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray900};
`;

export const ButtonGroup = styled.div`
  display: flex;
  gap: 8px;
`;

export const GroupGrid = styled.div<{ $isExpanded: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: ${({ $isExpanded }) => ($isExpanded ? '200px' : '42px')};
  overflow: hidden;
  transition: max-height 0.3s ease-in-out;
`;

export const FilterTag = styled.button<{ $isSelected: boolean }>`
  padding: 10px 20px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  background: ${({ $isSelected }) => ($isSelected ? '#F0FDF4' : 'white')};
  color: ${({ $isSelected }) => ($isSelected ? '#166534' : '#6B7280')};
  border: 1px solid ${({ $isSelected }) => ($isSelected ? '#166534' : '#E5E7EB')};

  &:hover {
    border-color: #166534;
  }
`;

export const ExpandButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #f3f4f6;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #6b7280;
`;

export const ApplyButton = styled.button`
  width: 100%;
  height: 56px;
  background-color: #4d843d;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 8px;

  &:hover {
    background-color: #3e6b31;
  }
`;
