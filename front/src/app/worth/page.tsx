'use client';

import React, { useMemo, useState } from 'react';
import * as S from './page.style';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { Search, SlidersHorizontal, Plus, ChevronDown } from 'lucide-react';
import WorthCard from '@/components/WorthCard/WorthCard';
import FilterModal from './FilterModal/FilterModal';
import CreateAccountModal from './CreateAccountModal/CreateAccountModal';
import { useRouter } from 'next/navigation';
import type { Vault } from '@/types/vault';

type WorthAccount = {
  id: string | number;
  type: 'AMOUNT' | 'DATE' | 'FREE';
  groupName: string;
  title: string;
  balance: number;
  progressRate: number;
  goalAmount?: number;
  targetDate?: string;
  startDate: string;
  status: string;
  participantCount: number;
};

const INITIAL_ACCOUNT_DATA: WorthAccount[] = [
  {
    id: 1,
    type: 'AMOUNT',
    groupName: '가족',
    title: '2016 우리들의 첫 가족여행',
    balance: 3200000,
    progressRate: 64,
    goalAmount: 5000000,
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
    title: '비상금 자유 모음함',
    balance: 1200000,
    progressRate: 0,
    startDate: '2026-03-09',
    status: 'TERMINATED',
    participantCount: 8,
  },
];

const normalizeGroupName = (connection: Vault['connection']) => {
  if (typeof connection === 'string') {
    return connection;
  }

  if (connection && typeof connection === 'object' && 'name' in connection) {
    const name = connection.name;
    if (typeof name === 'string') {
      return name;
    }
  }

  return '내 모임';
};

const toWorthAccount = (vault: Vault): WorthAccount => ({
  id: vault.id,
  type: vault.target_amount ? 'AMOUNT' : vault.target_date ? 'DATE' : 'FREE',
  groupName: normalizeGroupName(vault.connection),
  title: vault.vault_name,
  balance: Number(vault.current_amount ?? 0),
  progressRate: Number(vault.progress_rate ?? 0),
  goalAmount: vault.target_amount ? Number(vault.target_amount) : undefined,
  targetDate: vault.target_date ? vault.target_date.slice(0, 10) : undefined,
  startDate:
    typeof vault.created_at === 'string'
      ? vault.created_at.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  status: typeof vault.status === 'string' ? vault.status : 'IN_PROGRESS',
  participantCount: Array.isArray(vault.members) ? vault.members.length : 0,
});

const WorthPage = () => {
  const router = useRouter();
  const [accounts, setAccounts] = useState<WorthAccount[]>(INITIAL_ACCOUNT_DATA);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('전체 계좌');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setIsCreateAccountModalOpen] = useState(false);

  const filterOptions = ['전체 계좌', '진행 중', '종료'];

  const filteredAccounts = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesKeyword =
        !normalizedKeyword ||
        account.title.toLowerCase().includes(normalizedKeyword) ||
        account.groupName.toLowerCase().includes(normalizedKeyword);

      const matchesStatus =
        selectedFilter === '전체 계좌' ||
        (selectedFilter === '진행 중' && account.status !== 'TERMINATED') ||
        (selectedFilter === '종료' && account.status === 'TERMINATED');

      return matchesKeyword && matchesStatus;
    });
  }, [accounts, searchKeyword, selectedFilter]);

  const handleApplyFilters = () => {};

  const handleSelectOption = (option: string) => {
    setSelectedFilter(option);
    setIsDropdownOpen(false);
  };

  const handleCreatedVault = (vault: Vault) => {
    setAccounts((prev) => [toWorthAccount(vault), ...prev]);
    setIsCreateAccountModalOpen(false);
  };

  return (
    <CenteredPageWrapper>
      <S.Container>
        <S.PageHeader>
          <S.PageTitle>같이 쌓는 가치</S.PageTitle>
          <S.PageDescription>
            내가 속한 공동 금고의 목표와 현황을 한눈에 확인해보세요.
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
            <S.SearchInput
              placeholder="금고 이름이나 모임명을 검색하세요"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
            <S.SearchIcon>
              <Search size={18} />
            </S.SearchIcon>
          </S.SearchWrapper>

          <S.FilterButton onClick={() => setIsFilterModalOpen(true)}>
            <SlidersHorizontal size={18} /> 필터
          </S.FilterButton>

          <S.CreateButton onClick={() => setIsCreateAccountModalOpen(true)}>
            <Plus size={20} /> 새 금고 만들기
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
          onCreated={handleCreatedVault}
        />

        <S.CardGrid>
          {filteredAccounts.map((account) => (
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
