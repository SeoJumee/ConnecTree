import styled from 'styled-components';

export const Container = styled.div`
  position: relative;
  width: 100%;
  height: calc(100vh - 80px);
  background: linear-gradient(to bottom, #aad3fe, #73a7df);
  overflow: hidden;
  font-family: sans-serif;
`;

export const CanvasWrapper = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
`;
export const TopUIContainer = styled.div`
  position: absolute;
  top: 1.5rem;
  left: 1.5rem;
  right: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
  z-index: 10;
`;
export const SearchContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  pointer-events: auto;
`;
export const SearchForm = styled.form`
  position: relative;
`;
export const SearchIconWrapper = styled.div`
  position: absolute;
  left: 1.25rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
`;
export const SearchInput = styled.input`
  width: 18rem;
  background-color: rgba(255, 255, 255, 0.95);
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 1rem;
  padding: 1rem 1.5rem 1rem 3.5rem;
  font-size: 0.875rem;
  font-weight: 900;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  transition: all 0.3s;
  outline: none;
  &:focus {
    box-shadow: 0 0 0 8px #dcfce3;
  }
`;
export const TabsContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background-color: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(12px);
  border-radius: 3rem;
  pointer-events: auto;
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
`;
export const TabButton = styled.button<{ $isActive: boolean }>`
  padding: 0.625rem 1.5rem;
  border-radius: 1rem;
  font-size: 0.75rem;
  font-weight: 900;
  transition: all 0.3s;
  border: 1px solid transparent;
  cursor: pointer;
  background-color: ${({ $isActive }) => ($isActive ? '#ffffff' : 'transparent')};
  color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#64748b')};
  box-shadow: ${({ $isActive }) =>
    $isActive
      ? '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      : 'none'};
  transform: ${({ $isActive }) => ($isActive ? 'scale(1.05)' : 'none')};
  &:hover {
    color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#1e293b')};
  }
`;
export const TabCount = styled.span`
  opacity: 0.4;
  margin-left: 0.25rem;
`;
export const CustomizerContainer = styled.div`
  position: absolute;
  bottom: 2rem;
  right: 2rem;
  background-color: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  padding: 1.5rem;
  border-radius: 2rem;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.6);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  pointer-events: auto;
  z-index: 20;
`;
export const CustomizerTitle = styled.h3`
  font-size: 13px;
  font-weight: 900;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin: 0;
`;
export const CustomizerSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;
export const CustomizerLabel = styled.span`
  font-size: 11px;
  font-weight: bold;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;
export const ShapeContainer = styled.div`
  display: flex;
  gap: 0.5rem;
`;
export const ShapeButton = styled.button<{ $isActive: boolean }>`
  width: 3rem;
  height: 3rem;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  transition: all 0.3s;
  cursor: pointer;
  border: 2px solid ${({ $isActive }) => ($isActive ? '#16a34a' : '#ffffff')};
  background-color: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#ffffff')};
  transform: ${({ $isActive }) => ($isActive ? 'scale(1.1)' : 'none')};
  box-shadow: ${({ $isActive }) => ($isActive ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none')};
  &:hover {
    background-color: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#f8fafc')};
  }
`;
export const ColorContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  width: 160px;
`;
export const ColorButton = styled.button<{ $isActive: boolean; $bgColor: string }>`
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  cursor: pointer;
  border: 2px solid ${({ $isActive }) => ($isActive ? '#1e293b' : '#ffffff')};
  transition: transform 0.3s;
  background-color: ${({ $bgColor }) => $bgColor};
  transform: ${({ $isActive }) => ($isActive ? 'scale(1.25)' : 'none')};
  box-shadow: ${({ $isActive }) => ($isActive ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none')};
  &:hover {
    transform: ${({ $isActive }) => ($isActive ? 'scale(1.25)' : 'scale(1.1)')};
  }
`;
export const SaveButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 15px;
  padding: 12px;
  background-color: #5eba7d;
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background-color: #4da86a;
    transform: translateY(-2px);
  }

  &:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }
`;
