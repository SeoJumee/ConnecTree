import { connectionService } from '@/services/connection.service';
import { contentService } from '@/services/content.service';
import type { CreateContentPayload, UpdateContentPayload } from '@/types/content';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

export const STORY_LIST_QUERY_KEY = ['contents'];

export const useStoryListQuery = (params?: Record<string, string | number | boolean | undefined>) =>
  useQuery({
    queryKey: [...STORY_LIST_QUERY_KEY, params],
    queryFn: () => contentService.list(params),
  });

export const useStoryDetailQuery = (id: string) =>
  useQuery({
    queryKey: ['content', id],
    queryFn: () => contentService.getById(id),
    enabled: Boolean(id),
  });

export const useCreateContentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateContentPayload) => contentService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
    },
  });
};

export const useUpdateContentMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateContentPayload) => contentService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['content', id] });
    },
  });
};

export const useDeleteContentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => contentService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
    },
  });
};

export const useToggleFavoriteMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => contentService.toggleFavorite(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['content', id] });
    },
  });
};

export const useUpcomingCapsulesQuery = (days = 30) =>
  useQuery({
    queryKey: ['contents', 'capsules', 'upcoming', days],
    queryFn: () => contentService.listUpcomingCapsules(days),
  });

export const useConnectionsQuery = () =>
  useQuery({
    queryKey: ['connections'],
    queryFn: connectionService.list,
  });

export const useConnectionMembersQuery = (connectionId: string | null) =>
  useQuery({
    queryKey: ['connections', connectionId, 'members'],
    queryFn: () => connectionId ? connectionService.getMembers(connectionId) : Promise.resolve({ total: 0, items: [] }),
    enabled: Boolean(connectionId),
  });

export const useAllConnectionMembersQuery = (connectionIds: string[]) => {
  const memberQueries = useQueries({
    queries: connectionIds.map((connectionId) => ({
      queryKey: ['connections', connectionId, 'members'],
      queryFn: () => connectionService.getMembers(connectionId),
      enabled: Boolean(connectionId),
    })),
  });

  const isLoading = memberQueries.some((query) => query.isLoading);
  const isError = memberQueries.some((query) => query.isError);
  const itemsByConnection = connectionIds.reduce<Record<string, typeof memberQueries[number]['data']>>(
    (acc, connectionId, index) => {
      acc[connectionId] = memberQueries[index]?.data;
      return acc;
    },
    {},
  );

  return {
    isLoading,
    isError,
    itemsByConnection,
  };
};
