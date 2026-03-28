import { connectionService } from '@/services/connection.service';
import { contentService } from '@/services/content.service';
import type { ContentRole, CreateContentPayload, UpdateContentPayload } from '@/types/content';
import type { ConnectionCreatePayload } from '@/types/connection';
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

export const useStoryPreviewDetailsQuery = (ids: string[]) => {
  const detailQueries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['content', id],
      queryFn: () => contentService.getById(id),
      enabled: Boolean(id),
      staleTime: 60_000,
    })),
  });

  const itemsById = ids.reduce<Record<string, (typeof detailQueries)[number]['data']>>(
    (acc, id, index) => {
      acc[id] = detailQueries[index]?.data;
      return acc;
    },
    {},
  );

  return {
    itemsById,
    isLoading: detailQueries.some((query) => query.isLoading),
  };
};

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

export const useUploadContentMediaMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      files,
      sortOrders,
    }: {
      files: File[];
      sortOrders?: number[];
    }) => contentService.uploadMedia(id, files, sortOrders),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id] });
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
    },
  });
};

export const useDeleteContentMediaMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mediaId: string) => contentService.removeMedia(id, mediaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id] });
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
    },
  });
};

export const useContentPermissionsQuery = (id: string, enabled = true) =>
  useQuery({
    queryKey: ['content', id, 'permissions'],
    queryFn: () => contentService.getPermissions(id),
    enabled: enabled && Boolean(id),
  });

export const useUpsertContentPermissionsMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (permissions: Array<{ user_id: string; role: ContentRole }>) =>
      contentService.upsertPermissions(id, permissions),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id, 'permissions'] });
      queryClient.invalidateQueries({ queryKey: ['content', id] });
    },
  });
};

export const useDeleteContentPermissionMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => contentService.removePermission(id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id, 'permissions'] });
      queryClient.invalidateQueries({ queryKey: ['content', id] });
    },
  });
};

export const useCreateContentReadLogMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => contentService.createReadLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id] });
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

export const useRequestContentNftMutation = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => contentService.requestNft(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content', id] });
      queryClient.invalidateQueries({ queryKey: STORY_LIST_QUERY_KEY });
    },
  });
};

export const useContentMerkleProofQuery = (id: string) =>
  useQuery({
    queryKey: ['content', id, 'merkle-proof'],
    queryFn: () => contentService.getMerkleProof(id),
    enabled: Boolean(id),
  });

export const useConnectionsQuery = (enabled = true) =>
  useQuery({
    queryKey: ['connections'],
    queryFn: connectionService.list,
    enabled,
  });

export const useCreateConnectionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ConnectionCreatePayload) => connectionService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connections'] });
    },
  });
};

export const useAddConnectionMembersMutation = (connectionId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (members: Array<{ user_id: string; role: 'MEMBER' | 'OBSERVER' }>) =>
      connectionService.addMembers(connectionId, members),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connections'] });
      queryClient.invalidateQueries({ queryKey: ['connections', connectionId, 'members'] });
    },
  });
};

export const useSearchUsersMutation = () =>
  useMutation({
    mutationFn: (query: string) => connectionService.searchUserById(query),
  });

export const useConnectionMembersQuery = (connectionId: string | null) =>
  useQuery({
    queryKey: ['connections', connectionId, 'members'],
    queryFn: () => connectionId ? connectionService.getMembers(connectionId) : Promise.resolve({ total: 0, items: [] }),
    enabled: Boolean(connectionId),
  });

export const useAllConnectionMembersQuery = (connectionIds: string[], enabled = true) => {
  const memberQueries = useQueries({
    queries: connectionIds.map((connectionId) => ({
      queryKey: ['connections', connectionId, 'members'],
      queryFn: () => connectionService.getMembers(connectionId),
      enabled: enabled && Boolean(connectionId),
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
