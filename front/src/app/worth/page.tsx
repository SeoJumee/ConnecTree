'use client';

import React, { useState } from 'react';
import * as S from './page.style';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { Search, SlidersHorizontal, Plus, ChevronDown } from 'lucide-react';
import WorthCard from '@/components/WorthCard/WorthCard';
import FilterModal from './FilterModal/FilterModal';
import CreateAccountModal from './CreateAccountModal/CreateAccountModal';
import { useRouter } from 'next/navigation';

export const ACCOUNT_DATA: any[] = [
  {
    id: 1,
    type: 'AMOUNT',
    groupName: '가족',
    title: '2016 우리들의 첫 가족여행',
    balance: 3200000,
    progressRate: 64,
    goalAmount: 500000000,
    startDate: '2026-01-01',
    status: 'IN_PROGRESS',
    participantCount: 8,
  },
  {
    id: 4,
    type: 'DATE',
    groupName: '가족',
    title: '2016 우리들의 첫 가족여행',
    balance: 3200000,
    progressRate: 100,
    targetDate: '2026-06-12',
    startDate: '2026-01-01',
    status: 'NFT_ISSUED',
    participantCount: 8,
  },
  {
    id: 5,
    type: 'FREE',
    groupName: '가족',
    title: '비상금 자유 모금함',
    balance: 1200000,
    progressRate: 0,
    startDate: '2026-03-09',
    status: 'TERMINATED',
    participantCount: 8,
  },
  {
    id: 6,
    type: 'AMOUNT',
    groupName: '가족',
    title: '2016 우리들의 첫 가족여행',
    balance: 3200000,
    progressRate: 100,
    goalAmount: 500000000,
    startDate: '2026-01-01',
    status: 'NFT_AVAILABLE',
    participantCount: 8,
  },
  {
    id: 7,
    type: 'FREE',
    groupName: '가족',
    title: '2016 우리들의 첫 가족여행',
    balance: 3200000,
    progressRate: 0,
    startDate: '2026-03-13',
    status: 'IN_PROGRESS',
    participantCount: 8,
  },
];

const WorthPage = () => {
  const router = useRouter();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('전체 계좌');

  const filterOptions = ['전체 계좌', '진행 중', '종료'];

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setIsCreateAccountModalOpen] = useState(false);

  const handleApplyFilters = (filters: any) => {};

  const handleSelectOption = (option: string) => {
    setSelectedFilter(option);
    setIsDropdownOpen(false);
  };

  return (
    <CenteredPageWrapper>
      <S.Container>
        <S.PageHeader>
          <S.PageTitle>같이의 가치</S.PageTitle>
          <S.PageDescription>
            내가 속한 공동 계좌의 목표와 현황을 한눈에 확인해 보세요.
          </S.PageDescription>
        </S.PageHeader>

        <S.ControlSection>
          <S.SearchWrapper>
            <S.Dropdown onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
              {selectedFilter} <ChevronDown size={16} />
              {isDropdownOpen && (
                <S.DropdownMenu>
                  {filterOptions.map((option) => (
                    <S.DropdownItem
                      key={option}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectOption(option);
                      }}
                    >
                      {option}
                    </S.DropdownItem>
                  ))}
                </S.DropdownMenu>
              )}
            </S.Dropdown>
            <S.SearchInput placeholder="검색어를 입력하세요." />
            <S.SearchIcon>
              <Search size={18} />
            </S.SearchIcon>
          </S.SearchWrapper>

          <S.FilterButton onClick={() => setIsFilterModalOpen(true)}>
            <SlidersHorizontal size={18} /> 필터
          </S.FilterButton>

          <S.CreateButton onClick={() => setIsCreateAccountModalOpen(true)}>
            <Plus size={20} /> 새 계좌 만들기
          </S.CreateButton>
        </S.ControlSection>

        <FilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          onApply={handleApplyFilters}
        />

        <CreateAccountModal
          isOpen={isCreateAccountModalOpen}
          onClose={() => setIsCreateAccountModalOpen(false)}
        />
        <S.CardGrid>
          {ACCOUNT_DATA.map((account) => (
            <WorthCard
              key={account.id}
              account={account}
              onClick={() => router.push(`/worth/${account.id}`)}
            />
          ))}
        </S.CardGrid>
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default WorthPage;
