'use client';

import styled, { keyframes } from 'styled-components';

const fadeInOverlay = keyframes`
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
`;

const popInCard = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 20px;
  animation: ${fadeInOverlay} 0.22s ease-out;
`;

export const ModalContainer = styled.div`
  background: white;
  width: 100%;
  max-width: 480px;
  max-height: 85vh;
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  animation: ${popInCard} 0.24s ease-out;
`;

export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-shrink: 0;
`;

export const Title = styled.h2`
  font-size: 20px;
  font-weight: 800;
  color: #111;
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  color: #111;
`;

export const ScrollContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: 24px;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: #e5e7eb;
    border-radius: 10px;
  }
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

export const Label = styled.h4`
  font-size: 15px;
  font-weight: 700;
  color: #333;
`;

export const GroupGrid = styled.div<{ $isExpanded: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: ${({ $isExpanded }) => ($isExpanded ? '200px' : '44px')};
  overflow: hidden;
  transition: max-height 0.3s ease-in-out;
`;

export const FilterTag = styled.button<{ $isSelected: boolean }>`
  padding: 10px 18px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  background: ${({ $isSelected }) => ($isSelected ? '#F0FDF4' : 'white')};
  color: ${({ $isSelected }) => ($isSelected ? '#166534' : '#6B7280')};
  border: 1px solid ${({ $isSelected }) => ($isSelected ? '#166534' : '#E5E7EB')};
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

export const TypeTabList = styled.div`
  display: flex;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  overflow: hidden;
`;

export const TypeItem = styled.button<{ $active: boolean }>`
  flex: 1;
  padding: 12px;
  border: none;
  background: ${({ $active }) => ($active ? '#F0FDF4' : 'white')};
  color: ${({ $active }) => ($active ? '#166534' : '#9CA3AF')};
  font-weight: 700;
  cursor: pointer;
  border-right: 1px solid #e5e7eb;
  &:last-child {
    border-right: none;
  }
`;

export const InfoBox = styled.div`
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
  font-size: 13px;
  color: #666;
  display: flex;
  gap: 8px;
`;

export const InfoIcon = styled.span`
  color: #4d843d;
  font-weight: bold;
`;

export const InputSection = styled.div`
  background: #f9fafb;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const InputWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  label {
    font-size: 12px;
    color: #6b7280;
    font-weight: 600;
  }
  input {
    width: 100%;
    height: 44px;
    padding: 0 14px;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    font-size: 14px;
    outline: none;
    &:focus {
      border-color: #166534;
    }
  }
  .with-unit {
    position: relative;
    span {
      position: absolute;
      right: 14px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 14px;
      color: #333;
    }
  }

  input[type='number'] {
    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }

    -moz-appearance: textfield;
  }
`;

export const DateField = styled.label`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #ffffff;
  cursor: pointer;

  &:focus-within {
    border-color: #166534;
  }

  svg {
    color: #9ca3af;
    pointer-events: none;
    flex-shrink: 0;
  }
`;

export const DateValue = styled.span<{ $placeholder?: boolean }>`
  color: ${({ $placeholder }) => ($placeholder ? '#9ca3af' : '#111827')};
  font-size: 14px;
  font-weight: 500;
  pointer-events: none;
`;

export const DateInput = styled.input`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;

  &::-webkit-calendar-picker-indicator {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    cursor: pointer;
  }
`;

export const SearchBox = styled.div`
  display: flex;
  align-items: center;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 8px 12px;
  gap: 8px;
  color: #9ca3af;

  input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 14px;
    background: transparent;
    color: #111827;

    &::placeholder {
      color: #9ca3af;
    }
  }
`;

export const SelectedMemberChip = styled.span`
  background: #f0fdf4;
  color: #166534;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    padding: 0;
    color: inherit;
    cursor: pointer;
  }
`;

export const SelectedMemberList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const MemberList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const EmptyState = styled.div`
  padding: 16px 12px;
  text-align: center;
  font-size: 13px;
  color: #94a3b8;
  border: 1px dashed #dbe4ee;
  border-radius: 12px;
`;

export const MemberItem = styled.div<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 12px;
  background-color: ${({ $selected }) => ($selected ? '#F0FDF4' : 'transparent')};
  cursor: pointer;
  span {
    font-size: 14px;
    font-weight: 600;
    color: #333;
  }

  &:hover {
    background-color: #f9fafb;
  }
`;

export const Checkbox = styled.div<{ $selected: boolean }>`
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 1.5px solid ${({ $selected }) => ($selected ? '#166534' : '#D1D5DB')};
  background: ${({ $selected }) => ($selected ? '#166534' : 'white')};
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const Avatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #e5e7eb;
`;

export const Footer = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 24px;
  flex-shrink: 0;
`;

export const CancelButton = styled.button`
  flex: 1;
  height: 52px;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  background: white;
  color: #6b7280;
  font-weight: 700;
  cursor: pointer;
`;

export const SubmitButton = styled.button`
  flex: 1.2;
  height: 52px;
  border-radius: 12px;
  border: none;
  background: #4d843d;
  color: white;
  font-weight: 700;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    background: #a8c6a0;
  }
`;
