'use client';

import styled from 'styled-components';

export const Container = styled.div`
  width: 100%;
  margin: 0 auto;
`;

export const PageHeader = styled.header`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1.5rem;
`;

export const PageTitle = styled.h1`
  ${({ theme }) => theme.typography.h3}
  color: ${({ theme }) => theme.colors.gray900};
`;

export const PageDescription = styled.p`
  color: ${({ theme }) => theme.colors.gray400};
  font-size: 14px;
`;

export const ControlSection = styled.div`
  display: flex;
  gap: 0.75rem;
  margin-bottom: 2rem;
  align-items: stretch;
`;

export const SearchWrapper = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  background-color: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 16px;
  overflow: visible;
  height: 50px;
  &:focus-within {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.colors.green100};
  }
`;

export const Dropdown = styled.div`
  padding: 0 1.25rem;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  border-right: 1px solid ${({ theme }) => theme.colors.gray200};
  cursor: pointer;
  font-size: 16px;
  position: relative;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.gray700};
`;

export const DropdownMenu = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  background: white;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 16px;
  width: 140px;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
`;

export const DropdownItem = styled.div`
  padding: 12px 0;
  font-size: 15px;
  color: ${({ theme }) => theme.colors.gray700};
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray100};

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    color: ${({ theme }) => theme.colors.green900};
    font-weight: 600;
  }
`;

export const SearchInput = styled.input`
  flex: 1;
  border: none;
  padding: 0 1rem;
  height: 100%;
  outline: none;
  font-size: 15px;
  background: transparent;
  &::placeholder {
    color: ${({ theme }) => theme.colors.gray400};
  }
`;

export const SearchIcon = styled.div`
  padding-right: 1.25rem;
  color: ${({ theme }) => theme.colors.gray400};
  display: flex;
  align-items: center;
`;

export const FilterButton = styled.button`
  ${({ theme }) => theme.typography.button}
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 1rem;
  background-color: #f0fdf4;
  color: #166534;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  height: 50px;
  transition: background-color 0.2s;

  &:hover {
    background-color: #dcfce7;
  }
`;

export const CreateButton = styled.button`
  ${({ theme }) => theme.typography.button}
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 1rem;
  background-color: #166534;
  color: white;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  height: 50px;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.9;
  }
`;

export const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  @media ${({ theme }) => theme.mediaSize.md} {
    grid-template-columns: repeat(2, 1fr);
  }
  @media ${({ theme }) => theme.mediaSize.sm} {
    grid-template-columns: 1fr;
  }
`;
