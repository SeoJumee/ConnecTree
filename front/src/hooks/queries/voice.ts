import { voiceService } from '@/services/voice.service';
import type { GenerateTtsPayload, VoicePermissionPayload } from '@/types/voice';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useMyVoiceModelQuery = () =>
  useQuery({
    queryKey: ['voices', 'my-model'],
    queryFn: voiceService.getMyVoiceModel,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === 'PROCESSING' ? 3000 : false,
  });

export const useAvailableVoiceModelsQuery = () =>
  useQuery({
    queryKey: ['voices', 'available-models'],
    queryFn: voiceService.listAvailableModels,
  });

export const useGenerateTtsMutation = () =>
  useMutation({
    mutationFn: (payload: GenerateTtsPayload) => voiceService.generateTts(payload),
  });

export const useTrainVoiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (files: File[]) => voiceService.trainVoice(files),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voices', 'my-model'] });
      queryClient.invalidateQueries({ queryKey: ['voices', 'available-models'] });
    },
  });
};

export const useGrantVoicePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VoicePermissionPayload) => voiceService.grantPermission(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voices', 'available-models'] });
      queryClient.invalidateQueries({ queryKey: ['voices', 'my-model'] });
    },
  });
};

export const useRevokeVoicePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => voiceService.revokePermission(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voices', 'available-models'] });
      queryClient.invalidateQueries({ queryKey: ['voices', 'my-model'] });
    },
  });
};
