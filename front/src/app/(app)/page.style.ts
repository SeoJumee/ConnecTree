import styled from 'styled-components';

export const Container = styled.div`
  --panel-width: clamp(320px, 26vw, 380px);
  --card-width: min(100%, 350px);
  --glass-bg: rgba(255, 255, 255, 0.72);
  --card-radius: 1.5rem;
  position: relative;
  width: 100%;
  min-height: calc(100dvh - 56px);
  height: calc(100dvh - 56px);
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
  z-index: 1;
`;

export const RightSidePanel = styled.div`
  position: absolute;
  top: 1rem;
  right: 1rem;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1rem;
  pointer-events: none;
  z-index: 999;
  width: var(--panel-width);
  max-height: calc(100dvh - 88px);
  overflow-y: auto;
  backdrop-filter: blur(0px);
  /* overscroll-behavior: contain; */

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const CustomizerContainer = styled.div`
  position: absolute;
  bottom: 2rem;
  left: 2rem;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  padding: 1.5rem;
  border-radius: 1.5rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  pointer-events: auto;
  z-index: 999;
  width: min(220px, calc(100vw - 4rem));
`;

export const HeaderBar = styled.div`
  width: var(--card-width);
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.82);
  border-radius: 3rem;
  padding: 0.35rem;
  pointer-events: auto;
`;

export const TabsScrollArea = styled.div`
  display: flex;
  align-items: center;
  flex: 1;
  overflow-x: auto;
  padding: 0 0.5rem;
  gap: 0.25rem;

  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    display: none;
  }

  & > button {
    flex-shrink: 0;
  }
`;

export const TabButton = styled.button<{ $isActive: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  padding: 0.5rem 1rem;
  border-radius: 2rem;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  border: none;
  background-color: ${({ $isActive }) => ($isActive ? '#ffffff' : 'transparent')};
  color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#64748b')};
  transition: all 0.2s ease;
  &:hover {
    color: ${({ $isActive }) => ($isActive ? '#16a34a' : '#1e293b')};
  }
`;

export const TabCount = styled.span<{ $isActive: boolean }>`
  margin-left: 0.35rem;
  opacity: ${({ $isActive }) => ($isActive ? '0.4' : '0.6')};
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
  border: none;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
  &:hover {
    background-color: #15803d;
    transform: scale(1.02);
  }
`;

export const FloatingCard = styled.div`
  width: var(--card-width);
  background: rgba(255, 255, 255, 0.92);
  border-radius: var(--card-radius);
  padding: 1rem 1.25rem;
  pointer-events: auto;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.82);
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
  gap: 0.5rem;
`;

export const CarouselView = styled.div`
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60px;
`;

export const WalletInfo = styled.div`
  text-align: center;
`;

export const WalletTitle = styled.div`
  font-size: 1.2rem;
  font-weight: 800;
  color: #1e293b;
  margin-bottom: 0.4rem;
`;

export const WalletDate = styled.div`
  font-size: 0.8rem;
  color: #94a3b8;
`;

export const AddWalletView = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
`;

export const AddWalletText = styled.div`
  font-size: 1.1rem;
  font-weight: 700;
  color: #cbd5e1;
  text-align: center;
  line-height: 1.4;
`;

export const AddWalletIconWrapper = styled.div`
  &:hover {
    transform: scale(1.1);
  }
  transition: transform 0.2s;
`;

export const PaginationDots = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 1rem;
`;

export const Dot = styled.div<{ $active?: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: ${({ $active }) => ($active ? '#16a34a' : '#e2e8f0')};
`;

export const PlusDot = styled.span<{ $active?: boolean }>`
  font-size: 18px;
  font-weight: 800;
  color: ${({ $active }) => ($active ? '#16a34a' : '#cbd5e1')};
  line-height: 1;
  cursor: pointer;
`;

export const MyIdCard = styled(FloatingCard)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  background: linear-gradient(135deg, rgba(240, 253, 244, 0.96) 0%, rgba(255, 255, 255, 0.94) 100%);
  border: 1px solid rgba(134, 239, 172, 0.45);
`;

export const IdSection = styled.div`
  display: flex;
  flex-direction: column;
`;

export const IdLabel = styled.span`
  font-size: 0.7rem;
  color: #16a34a;
  font-weight: 800;
  margin-bottom: 2px;
`;

export const IdValue = styled.span`
  font-size: 1rem;
  font-weight: 700;
  color: #334155;
  font-family: monospace;
`;

export const CopyIconButton = styled.button`
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 0.5rem;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
  &:hover {
    border-color: #16a34a;
    color: #16a34a;
    transform: translateY(-1px);
  }
`;

export const SearchCard = styled(FloatingCard)`
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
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
  font-size: 1rem;
  font-weight: 600;
  width: 100%;
`;

export const UserListCard = styled(FloatingCard)`
  padding: 0.5rem 0;
  max-height: 240px;
  overflow-y: auto;
`;

export const UserList = styled.div`
  display: flex;
  flex-direction: column;
`;

export const UserItem = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem 1.5rem;
  cursor: pointer;
  transition: background-color 0.2s ease;
  &:hover {
    background-color: #f8fafc;
  }
`;

export const UserAvatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const UserName = styled.span`
  font-weight: 600;
  font-size: 0.95rem;
`;

export const EmptyState = styled.div`
  padding: 2rem;
  text-align: center;
  color: #94a3b8;
`;

export const CustomizerTitle = styled.h3`
  font-size: 0.9rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  gap: 0.5rem;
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
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 1rem;
  font-size: 1.5rem;
  border: 2px solid ${({ $isActive }) => ($isActive ? '#16a34a' : 'transparent')};
  background: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#f8fafc')};
  cursor: pointer;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    background-color 0.2s ease;

  &:hover {
    transform: translateY(-1px);
  }
`;

export const ColorContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  width: 180px;
`;

export const ColorButton = styled.button<{ $isActive: boolean; $bgColor: string }>`
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background-color: ${({ $bgColor }) => $bgColor};
  border: 2px solid ${({ $isActive }) => ($isActive ? '#1e293b' : 'transparent')};
  cursor: pointer;
  &:hover {
    transform: scale(1.1);
  }
`;

export const SaveButton = styled.button`
  background: #16a34a;
  color: white;
  border: none;
  padding: 0.75rem;
  border-radius: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 0.2s ease,
    transform 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  &:disabled {
    background: #cbd5e1;
  }
`;

export const SaveIconSlot = styled.span`
  display: inline-flex;
  align-items: center;
  margin-right: 0.5rem;
`;
