import { voiceService } from '@/services/voice.service';
import type { GenerateTtsPayload } from '@/types/voice';
import { useMutation, useQuery } from '@tanstack/react-query';

export const useMyVoiceModelQuery = () =>
  useQuery({
    queryKey: ['voices', 'my-model'],
    queryFn: voiceService.getMyVoiceModel,
    retry: false,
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
