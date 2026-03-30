'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Plus, Search, SlidersHorizontal } from 'lucide-react';

import WorthCard from '@/components/WorthCard/WorthCard';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { connectionService } from '@/services/connection.service';
import { useVaultFilteredListQuery } from '@/hooks/queries/vault';
import { mapVaultToWorthAccount } from '@/types/vault';

import CreateAccountModal from './CreateAccountModal/CreateAccountModal';
import FilterModal, { type WorthFilterValues } from './FilterModal/FilterModal';
import * as S from './page.style';

const WORTH_CONNECTIONS_QUERY_KEY = ['worth', 'connections'];

const filterOptions = ['전체 상태', '진행 중', '종료'];

const WorthPage = () => {
  const router = useRouter();
  const { data: myProfile } = useMyProfileQuery();
  const {
    data: connections = [],
    isLoading: isConnectionsLoading,
    refetch: refetchConnections,
  } = useQuery({
    queryKey: WORTH_CONNECTIONS_QUERY_KEY,
    queryFn: connectionService.list,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const [searchKeyword, setSearchKeyword] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('전체 상태');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setIsCreateAccountModalOpen] = useState(false);
  const [filterValues, setFilterValues] = useState<WorthFilterValues>({
    sort: 'newest',
    connectionId: null,
  });

  const { data: vaults = [], isLoading } = useVaultFilteredListQuery({
    sort: filterValues.sort,
    connection_id: filterValues.connectionId ?? undefined,
  });

  const accounts = useMemo(() => vaults.map(mapVaultToWorthAccount), [vaults]);

  const filteredAccounts = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesKeyword =
        !normalizedKeyword ||
        account.title.toLowerCase().includes(normalizedKeyword) ||
        account.groupName.toLowerCase().includes(normalizedKeyword);

      const matchesStatus =
        selectedFilter === '전체 상태' ||
        (selectedFilter === '진행 중' && account.status !== 'CLOSED') ||
        (selectedFilter === '종료' && account.status === 'CLOSED');

      return matchesKeyword && matchesStatus;
    });
  }, [accounts, searchKeyword, selectedFilter]);

  return (
    <CenteredPageWrapper>
      <S.Container>
        <S.PageHeader>
          <S.PageTitle>같이 쌓는 가치</S.PageTitle>
          <S.PageDescription>
            참여 중인 공동 금고의 목표와 현황을 손쉽게 확인해보세요.
          </S.PageDescription>
        </S.PageHeader>

        <S.ControlSection>
          <S.SearchWrapper>
            <S.Dropdown onClick={() => setIsDropdownOpen((prev) => !prev)}>
              {selectedFilter} <ChevronDown size={16} />
              {isDropdownOpen && (
                <S.DropdownMenu>
                  {filterOptions.map((option) => (
                    <S.DropdownItem
                      key={option}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedFilter(option);
                        setIsDropdownOpen(false);
                      }}
                    >
                      {option}
                    </S.DropdownItem>
                  ))}
                </S.DropdownMenu>
              )}
            </S.Dropdown>

            <S.SearchInput
              placeholder="금고 이름이나 그룹명을 검색해보세요"
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
            />
            <S.SearchIcon>
              <Search size={18} />
            </S.SearchIcon>
          </S.SearchWrapper>

          <S.FilterButton onClick={() => setIsFilterModalOpen(true)}>
            <SlidersHorizontal size={18} /> 필터
          </S.FilterButton>

          <S.CreateButton
            onClick={() => {
              void refetchConnections();
              setIsCreateAccountModalOpen(true);
            }}
          >
            <Plus size={20} /> 새 금고 만들기
          </S.CreateButton>
        </S.ControlSection>

        <FilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          onApply={setFilterValues}
          initialValues={filterValues}
          groups={connections}
        />

        <CreateAccountModal
          isOpen={isCreateAccountModalOpen}
          onClose={() => setIsCreateAccountModalOpen(false)}
          connections={connections}
          isConnectionsLoading={isConnectionsLoading}
          onCreated={() => setIsCreateAccountModalOpen(false)}
        />

        {isLoading ? (
          <S.PageDescription>금고 목록을 불러오는 중입니다.</S.PageDescription>
        ) : filteredAccounts.length ? (
          <S.CardGrid>
            {filteredAccounts.map((account) => (
              <WorthCard
                key={account.id}
                account={account}
                isAdmin={Boolean(
                  myProfile?.id &&
                    vaults.find((vault) => vault.id === account.id)?.members?.some(
                      (member) => member.user === myProfile.id && member.role === 'ADMIN',
                    ),
                )}
                onClick={() => router.push(`/worth/${account.id}`)}
              />
            ))}
          </S.CardGrid>
        ) : (
          <S.PageDescription>조건에 맞는 금고가 없습니다.</S.PageDescription>
        )}
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default WorthPage;
