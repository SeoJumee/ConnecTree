'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowLeft, Check, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useTrainVoiceMutation } from '@/hooks/queries/voice';
import { getErrorMessage } from '@/utils/error';
import ExitModal from './ExitModal';
import * as S from './learn.style';
import type { SentenceSection, SentenceStatus } from './learn.type';

const initialSections: SentenceSection[] = [
  {
    title: '일상 기록 문장',
    description: '차분하고 또렷한 톤으로 읽어 주세요. 자연스러운 일상 발화를 수집하는 문장입니다.',
    sentences: [
      { text: '오늘은 아침 공기가 생각보다 차갑게 느껴졌다.', status: 'idle' },
      { text: '창문을 열자 밝은 햇살이 방 안으로 천천히 들어왔다.', status: 'idle' },
      { text: '나는 물을 한 잔 마시고 조용히 하루를 시작했다.', status: 'idle' },
      { text: '점심시간이 되자 배가 조금씩 고파지기 시작했다.', status: 'idle' },
      { text: '오늘 만난 사람들의 표정이 유난히 뚜렷하게 기억난다.', status: 'idle' },
    ],
  },
  {
    title: '감정 흐름 문장',
    description: '조금 더 부드럽게 읽어 주세요. 억양 변화와 감정의 흐름을 함께 담는 문장입니다.',
    sentences: [
      { text: '평소보다 조금 바빴지만 마음은 생각보다 안정적이었다.', status: 'idle' },
      { text: '짧은 대화 하나가 하루의 분위기를 바꿔놓기도 한다.', status: 'idle' },
      { text: '집으로 돌아오는 길에 하늘색이 참 예쁘다고 느꼈다.', status: 'idle' },
      { text: '익숙한 음악을 들으니 마음이 조금 편안해졌다.', status: 'idle' },
      { text: '오늘 하루는 평범했지만 이상하게 오래 기억에 남을 것 같다.', status: 'idle' },
    ],
  },
];

type SentencePosition = {
  sectionIdx: number;
  sentenceIdx: number;
};

const formatDuration = (seconds: number) => {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
};

const VoiceLearnPage = () => {
  const router = useRouter();
  const [sections, setSections] = useState<SentenceSection[]>(initialSections);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const [currentlyRecording, setCurrentlyRecording] = useState<SentencePosition | null>(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<SentencePosition | null>(null);
  const [isPlaybackPaused, setIsPlaybackPaused] = useState(false);
  const [recordingElapsedSeconds, setRecordingElapsedSeconds] = useState(0);
  const [showExitModal, setShowExitModal] = useState(false);
  const trainVoiceMutation = useTrainVoiceMutation();

  const revokeAudioUrl = useCallback((audioUrl?: string) => {
    if (!audioUrl) return;

    if (objectUrlsRef.current.has(audioUrl)) {
      URL.revokeObjectURL(audioUrl);
      objectUrlsRef.current.delete(audioUrl);
    }
  }, []);

  const updateSentenceStatus = useCallback(
    (
      sectionIdx: number,
      sentenceIdx: number,
      status: SentenceStatus,
      options?: { audioUrl?: string; audioBlob?: Blob; clearAudioData?: boolean },
    ) => {
      setSections((prev) =>
        prev.map((section, sIdx) =>
          sIdx === sectionIdx
            ? {
                ...section,
                sentences: section.sentences.map((sentence, idx) => {
                  if (idx !== sentenceIdx) {
                    return sentence;
                  }

                  const nextAudioUrl =
                    options?.audioUrl !== undefined
                      ? options.audioUrl
                      : options?.clearAudioData
                        ? undefined
                        : sentence.audioUrl;
                  const nextAudioBlob =
                    options?.audioBlob !== undefined
                      ? options.audioBlob
                      : options?.clearAudioData
                        ? undefined
                        : sentence.audioBlob;

                  if (
                    options?.audioUrl !== undefined &&
                    sentence.audioUrl &&
                    sentence.audioUrl !== options.audioUrl
                  ) {
                    revokeAudioUrl(sentence.audioUrl);
                  }

                  if (options?.audioUrl) {
                    objectUrlsRef.current.add(options.audioUrl);
                  }

                  if (options?.clearAudioData && sentence.audioUrl) {
                    revokeAudioUrl(sentence.audioUrl);
                  }

                  return {
                    ...sentence,
                    status,
                    ...(nextAudioUrl ? { audioUrl: nextAudioUrl } : { audioUrl: undefined }),
                    ...(nextAudioBlob ? { audioBlob: nextAudioBlob } : { audioBlob: undefined }),
                  };
                }),
              }
            : section,
        ),
      );
    },
    [revokeAudioUrl],
  );

  const resetPlayingState = useCallback(
    (target?: SentencePosition | null) => {
      if (!target) return;

      updateSentenceStatus(target.sectionIdx, target.sentenceIdx, 'recorded');
      setIsPlaybackPaused(false);
      setCurrentlyPlaying((prev) =>
        prev && prev.sectionIdx === target.sectionIdx && prev.sentenceIdx === target.sentenceIdx
          ? null
          : prev,
      );
    },
    [updateSentenceStatus],
  );

  const stopPlayback = useCallback(() => {
    if (!currentlyPlaying) return;

    audioRef.current?.pause();

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }

    audioRef.current = null;
    resetPlayingState(currentlyPlaying);
  }, [currentlyPlaying, resetPlayingState]);

  const pausePlayback = useCallback(() => {
    if (!currentlyPlaying || !audioRef.current) return;

    audioRef.current.pause();
    setIsPlaybackPaused(true);
    updateSentenceStatus(currentlyPlaying.sectionIdx, currentlyPlaying.sentenceIdx, 'paused');
  }, [currentlyPlaying, updateSentenceStatus]);

  const resumePlayback = useCallback(async () => {
    if (!currentlyPlaying || !audioRef.current) return;

    try {
      await audioRef.current.play();
      setIsPlaybackPaused(false);
      updateSentenceStatus(currentlyPlaying.sectionIdx, currentlyPlaying.sentenceIdx, 'playing');
    } catch {
      resetPlayingState(currentlyPlaying);
      toast.error('녹음된 음성을 재생할 수 없습니다.');
    }
  }, [currentlyPlaying, resetPlayingState, updateSentenceStatus]);

  useEffect(() => {
    if (!currentlyRecording) return;

    const interval = window.setInterval(() => {
      setRecordingElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentlyRecording]);

  useEffect(() => {
    const objectUrls = objectUrlsRef.current;

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;

      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }

      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;

      objectUrls.forEach((audioUrl) => URL.revokeObjectURL(audioUrl));
      objectUrls.clear();
    };
  }, []);

  const startRecording = async (sectionIdx: number, sentenceIdx: number) => {
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        toast.error('현재 브라우저에서는 음성 녹음을 지원하지 않습니다.');
        return;
      }

      if (currentlyPlaying) {
        stopPlayback();
      }

      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const hasAudio = audioChunksRef.current.some((chunk) => chunk.size > 0);

        if (!hasAudio) {
          updateSentenceStatus(sectionIdx, sentenceIdx, 'idle', { clearAudioData: true });
          toast.error('녹음 데이터가 저장되지 않았습니다. 다시 시도해 주세요.');
        } else {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const audioUrl = URL.createObjectURL(audioBlob);
          updateSentenceStatus(sectionIdx, sentenceIdx, 'recorded', { audioUrl, audioBlob });
        }

        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];
        setCurrentlyRecording(null);
        setRecordingElapsedSeconds(0);
      };

      mediaRecorder.start();
      setCurrentlyRecording({ sectionIdx, sentenceIdx });
      setRecordingElapsedSeconds(0);
      updateSentenceStatus(sectionIdx, sentenceIdx, 'recording');
    } catch {
      toast.error('마이크를 사용할 수 없습니다. 브라우저 권한을 확인해 주세요.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const playAudio = (sectionIdx: number, sentenceIdx: number, audioUrl: string) => {
    const sameTarget =
      currentlyPlaying?.sectionIdx === sectionIdx && currentlyPlaying?.sentenceIdx === sentenceIdx;

    if (sameTarget) {
      if (isPlaybackPaused) {
        void resumePlayback();
      } else {
        pausePlayback();
      }
      return;
    }

    if (currentlyPlaying) {
      stopPlayback();
    }

    const audio = new Audio(audioUrl);
    const target = { sectionIdx, sentenceIdx };

    audioRef.current = audio;
    setCurrentlyPlaying(target);
    setIsPlaybackPaused(false);
    updateSentenceStatus(sectionIdx, sentenceIdx, 'playing');

    audio.onended = () => {
      resetPlayingState(target);
    };

    audio.onerror = () => {
      resetPlayingState(target);
      toast.error('녹음된 음성을 재생할 수 없습니다.');
    };

    void audio.play().catch(() => {
      resetPlayingState(target);
      toast.error('녹음된 음성을 재생할 수 없습니다.');
    });
  };

  const reRecord = (sectionIdx: number, sentenceIdx: number) => {
    const sentence = sections[sectionIdx]?.sentences[sentenceIdx];

    if (!sentence) return;

    if (sentence.audioUrl) {
      revokeAudioUrl(sentence.audioUrl);
    }

    if (
      currentlyPlaying?.sectionIdx === sectionIdx &&
      currentlyPlaying?.sentenceIdx === sentenceIdx
    ) {
      stopPlayback();
    }

    updateSentenceStatus(sectionIdx, sentenceIdx, 'idle', { clearAudioData: true });
  };

  const handleMicClick = (sectionIdx: number, sentenceIdx: number) => {
    if (currentlyRecording || currentlyPlaying) return;
    void startRecording(sectionIdx, sentenceIdx);
  };

  const recordedCount = sections.reduce(
    (acc, section) =>
      acc +
      section.sentences.filter(
        (sentence) =>
          sentence.status === 'recorded' ||
          sentence.status === 'playing' ||
          sentence.status === 'paused',
      ).length,
    0,
  );
  const totalCount = sections.reduce((acc, section) => acc + section.sentences.length, 0);
  const isComplete = recordedCount === totalCount;

  const handleComplete = () => {
    if (!isComplete || trainVoiceMutation.isPending) return;

    const files = sections.flatMap((section, sectionIdx) =>
      section.sentences.flatMap((sentence, sentenceIdx) => {
        if (!sentence.audioBlob) {
          return [];
        }

        return [
          new File(
            [sentence.audioBlob],
            `voice-sample-${sectionIdx + 1}-${sentenceIdx + 1}.webm`,
            {
              type: sentence.audioBlob.type || 'audio/webm',
            },
          ),
        ];
      }),
    );

    if (files.length !== totalCount) {
      toast.error(`학습용 녹음 파일 ${totalCount}개가 모두 필요합니다.`);
      return;
    }

    trainVoiceMutation.mutate(files, {
      onSuccess: (result) => {
        if (result.status === 'READY') {
          toast.success('음성 프로필 준비가 완료되었습니다. Echo에서 바로 사용할 수 있어요.');
        } else {
          toast.success('음성 학습을 시작했습니다. 완료되면 Echo에서 바로 사용할 수 있어요.');
        }

        router.push('/echo');
      },
      onError: (error) => {
        const message = axios.isAxiosError(error)
          ? getErrorMessage(error, '음성 학습 시작에 실패했습니다.')
          : error instanceof Error
            ? error.message
            : '음성 학습 시작에 실패했습니다.';

        toast.error(message);
      },
    });
  };

  return (
    <CenteredPageWrapper>
      <S.Container>
        <S.BackButton onClick={() => setShowExitModal(true)}>
          <ArrowLeft size={16} />
          이전으로
        </S.BackButton>

        <S.PageTitle>내 목소리 학습하기</S.PageTitle>
        <S.PageDescription>
          문장을 하나씩 읽고 녹음하면 학습용 음성 샘플을 준비할 수 있습니다.
        </S.PageDescription>

        <S.ProgressWrapper>
          <S.ProgressBarTrack>
            <S.ProgressBarFill $percent={totalCount > 0 ? (recordedCount / totalCount) * 100 : 0} />
          </S.ProgressBarTrack>
          <S.ProgressLabel>
            {recordedCount} / {totalCount} 문장
          </S.ProgressLabel>
        </S.ProgressWrapper>

        {sections.map((section, sectionIdx) => (
          <S.Section key={section.title}>
            <S.SectionTitle>{section.title}</S.SectionTitle>
            <S.SectionDescription>{section.description}</S.SectionDescription>

            <S.SentenceList>
              {section.sentences.map((sentence, sentenceIdx) => {
                const isThisRecording =
                  currentlyRecording?.sectionIdx === sectionIdx &&
                  currentlyRecording?.sentenceIdx === sentenceIdx;

                return (
                  <S.SentenceCard key={`${section.title}-${sentenceIdx}`} $status={sentence.status}>
                    <S.SentenceLeft>
                      {(sentence.status === 'recorded' ||
                        sentence.status === 'playing' ||
                        sentence.status === 'paused') && (
                        <S.StatusIcon $status={sentence.status}>
                          <Check size={18} />
                        </S.StatusIcon>
                      )}
                      {sentence.status === 'recording' && (
                        <S.StatusIcon $status="recording">
                          <S.RecordingDot />
                        </S.StatusIcon>
                      )}
                      <S.SentenceText>{sentence.text}</S.SentenceText>
                      {isThisRecording && (
                        <S.SentenceMeta>녹음 중 {formatDuration(recordingElapsedSeconds)}</S.SentenceMeta>
                      )}
                    </S.SentenceLeft>

                    <S.Controls>
                      {sentence.status === 'idle' && (
                        <S.MicButton
                          onClick={() => handleMicClick(sectionIdx, sentenceIdx)}
                          disabled={Boolean(currentlyRecording || currentlyPlaying)}
                        >
                          <Mic size={16} />
                        </S.MicButton>
                      )}

                      {sentence.status === 'recording' && (
                        <S.IconButton $variant="recording" onClick={stopRecording}>
                          <Square size={14} fill="currentColor" />
                        </S.IconButton>
                      )}

                      {(sentence.status === 'recorded' ||
                        sentence.status === 'playing' ||
                        sentence.status === 'paused') && (
                        <>
                          <S.IconButton
                            $variant="success"
                            onClick={() =>
                              sentence.audioUrl &&
                              playAudio(sectionIdx, sentenceIdx, sentence.audioUrl)
                            }
                            disabled={!sentence.audioUrl || Boolean(currentlyRecording)}
                          >
                            {currentlyPlaying?.sectionIdx === sectionIdx &&
                            currentlyPlaying?.sentenceIdx === sentenceIdx &&
                            !isPlaybackPaused ? (
                              <Pause size={14} fill="currentColor" />
                            ) : (
                              <Play size={14} fill="currentColor" />
                            )}
                          </S.IconButton>
                          <S.IconButton
                            $variant="default"
                            onClick={() => reRecord(sectionIdx, sentenceIdx)}
                            disabled={Boolean(currentlyRecording)}
                          >
                            <RotateCcw size={14} />
                          </S.IconButton>
                        </>
                      )}
                    </S.Controls>
                  </S.SentenceCard>
                );
              })}
            </S.SentenceList>
          </S.Section>
        ))}

        <S.BottomBar>
          <S.CancelButton onClick={() => setShowExitModal(true)}>
            저장하지 않고 나가기
          </S.CancelButton>
          <S.CompleteButton
            $isActive={isComplete && !trainVoiceMutation.isPending}
            onClick={handleComplete}
          >
            {trainVoiceMutation.isPending ? '학습 시작 중...' : '학습 완료'}
          </S.CompleteButton>
        </S.BottomBar>

        <ExitModal
          isOpen={showExitModal}
          onCancel={() => setShowExitModal(false)}
          onExit={() => router.push('/echo')}
        />
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default VoiceLearnPage;
