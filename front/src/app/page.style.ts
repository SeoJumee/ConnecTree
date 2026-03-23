import styled from 'styled-components';

export const Container = styled.div`
  position: relative;
  width: 100%;
  height: calc(100vh - 80px);
  background: linear-gradient(to bottom, #aad3fe, #73a7df);
  overflow: hidden;
  font-family: 'Pretendard', sans-serif;
`;

export const CanvasWrapper = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
`;

export const RightSidePanel = styled.div`
  position: absolute;
  top: 2rem;
  right: 2rem;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1.25rem;
  pointer-events: none;
  z-index: 10;
  width: 380px;
  backdrop-filter: blur(0px);
`;

export const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 3rem;
  padding: 0.35rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
  pointer-events: auto;
  width: 100%;
  max-width: 480px;
`;

export const TabsScrollArea = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  overflow-x: auto;
  padding-left: 0.25rem;
  gap: 0.25rem;

  &::-webkit-scrollbar {
    display: none;
  }
  -ms-overflow-style: none;
  scrollbar-width: none;
`;

export const TabButton = styled.button<{ $isActive: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  padding: 0.75rem 1.25rem;
  border-radius: 2rem;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  border: none;
  background-color: ${({ $isActive }) => ($isActive ? '#ffffff' : 'transparent')};
  color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#64748b')};
  box-shadow: ${({ $isActive }) => ($isActive ? '0 4px 10px rgba(0, 0, 0, 0.05)' : 'none')};
  transition: all 0.2s ease;

  &:hover {
    color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#1e293b')};
  }
`;

export const TabCount = styled.span<{ $isActive: boolean }>`
  margin-left: 0.35rem;
  opacity: ${({ $isActive }) => ($isActive ? '0.4' : '0.6')};
  font-weight: 600;
`;

export const AddGroupButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  background-color: #16a34a;
  color: white;
  padding: 0.85rem 1.25rem;
  border-radius: 2rem;
  font-weight: 700;
  font-size: 0.95rem;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3);
  transition: transform 0.2s;
  flex-shrink: 0;

  &:hover {
    transform: scale(1.02);
    background-color: #15803d;
  }
`;

export const FloatingCard = styled.div`
  width: 320px;
  background: #ffffff;
  border-radius: 1rem;
  padding: 1.25rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
  pointer-events: auto;
`;

export const WalletHeader = styled.div`
  font-size: 0.85rem;
  color: #16a34a;
  font-weight: 800;
  text-align: center;
  margin-bottom: 1rem;
`;

export const WalletContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export const WalletInfo = styled.div`
  text-align: center;
`;

export const WalletTitle = styled.div`
  font-size: 1.1rem;
  font-weight: 800;
  color: #1e293b;
  margin-bottom: 0.3rem;
`;

export const WalletDate = styled.div`
  font-size: 0.75rem;
  color: #94a3b8;
`;

export const PaginationDots = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  margin-top: 1rem;
`;

export const Dot = styled.div<{ $active?: boolean }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: ${({ $active }) => ($active ? '#16a34a' : '#e2e8f0')};
`;

// 기존 MyIdContainer를 확장하거나 대체하세요
export const MyIdCard = styled(FloatingCard)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem 1.25rem;
  background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%); /* 연한 그린 빛 배경 */
  border: 1px solid rgba(22, 163, 74, 0.2);
`;

export const IdSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

export const IdLabel = styled.span`
  font-size: 0.7rem;
  color: #16a34a;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05rem;
`;

export const IdValue = styled.span`
  font-size: 1rem;
  font-weight: 700;
  color: #334155;
  font-family: 'JetBrains Mono', monospace; /* 아이디는 고정폭 글꼴이 예쁩니다 */
`;

export const CopyIconButton = styled.button`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #64748b;
  transition: all 0.2s;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);

  &:hover {
    background: #f8fafc;
    color: #16a34a;
    border-color: #16a34a;
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }
`;

export const SearchCard = styled(FloatingCard)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem 1.25rem;
`;

export const SearchForm = styled.form`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
`;

export const SearchInput = styled.input`
  border: none;
  outline: none;
  font-size: 0.95rem;
  font-weight: 600;
  color: #1e293b;
  width: 100%;
  background: transparent;

  &::placeholder {
    color: #94a3b8;
  }
`;

export const UserListCard = styled(FloatingCard)`
  padding: 0.5rem 0;
  max-height: 350px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }
`;

export const UserList = styled.div`
  display: flex;
  flex-direction: column;
`;

export const UserItem = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem 1.25rem;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: #f8fafc;
  }
`;

export const UserAvatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const UserName = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  color: #334155;
`;

export const EmptyState = styled.div`
  padding: 2rem;
  text-align: center;
  color: #94a3b8;
  font-weight: 600;
  font-size: 0.9rem;
`;

export const CustomizerContainer = styled.div`
  position: absolute;
  bottom: 2rem;
  left: 2rem;
  background-color: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  padding: 1.5rem;
  border-radius: 1.5rem;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.15);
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
  margin: 0;
`;
export const CustomizerSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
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
  border: 2px solid ${({ $isActive }) => ($isActive ? '#16a34a' : 'transparent')};
  background-color: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#f1f5f9')};
  transform: ${({ $isActive }) => ($isActive ? 'scale(1.05)' : 'none')};
  &:hover {
    background-color: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#e2e8f0')};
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
  border: 2px solid ${({ $isActive }) => ($isActive ? '#1e293b' : 'transparent')};
  transition: transform 0.2s;
  background-color: ${({ $bgColor }) => $bgColor};
  transform: ${({ $isActive }) => ($isActive ? 'scale(1.2)' : 'none')};
  &:hover {
    transform: scale(1.2);
  }
`;
export const SaveButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 5px;
  padding: 12px;
  background-color: #16a34a;
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: #15803d;
  }
  &:disabled {
    background-color: #94a3b8;
  }
`;
