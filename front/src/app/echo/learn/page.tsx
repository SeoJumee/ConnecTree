'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { CenteredPageWrapper } from '@/components/common/common.style';
import ExitModal from './ExitModal';
import * as S from './learn.style';
import type { SentenceSection, SentenceStatus } from './learn.type';

const initialSections: SentenceSection[] = [
  {
    title: '일상 대화 문장',
    description: '편하게 말하듯 읽어 주세요. 자연스러운 억양을 수집하는 구간입니다.',
    sentences: [
      { text: '안녕하세요. 오늘 하루는 어떻게 보내고 계신가요?', status: 'idle' },
      { text: '식사는 하셨어요? 따뜻한 한 끼 챙겨 드세요.', status: 'idle' },
      { text: '잠시 쉬었다가 다시 시작해도 괜찮아요.', status: 'idle' },
      { text: '저녁에는 산책을 하며 천천히 생각을 정리하곤 해요.', status: 'idle' },
      { text: '좋은 소식이 있으면 가장 먼저 가족에게 전하고 싶어요.', status: 'idle' },
      { text: '오늘 들은 음악이 오래 기억에 남을 것 같아요.', status: 'idle' },
    ],
  },
  {
    title: '또렷한 발음 문장',
    description: '조금 더 분명하고 또박또박 읽어 주세요. 모델 안정화에 도움을 줍니다.',
    sentences: [
      { text: '인공지능 기술은 다양한 산업의 업무 방식을 빠르게 바꾸고 있습니다.', status: 'idle' },
      { text: '작은 차이도 반복해서 기록하면 중요한 패턴으로 이어질 수 있습니다.', status: 'idle' },
      { text: '정확한 발음과 일정한 속도는 음성 학습 품질을 높여 줍니다.', status: 'idle' },
      { text: '주말 오후에는 햇빛이 잘 드는 창가에서 책을 읽는 편입니다.', status: 'idle' },
      { text: '이번 달 목표는 무리하지 않고 꾸준히 해내는 것입니다.', status: 'idle' },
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
      options?: { audioUrl?: string; clearAudioUrl?: boolean },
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
                      : options?.clearAudioUrl
                        ? undefined
                        : sentence.audioUrl;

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

                  if (options?.clearAudioUrl && sentence.audioUrl) {
                    revokeAudioUrl(sentence.audioUrl);
                  }

                  return {
                    ...sentence,
                    status,
                    ...(nextAudioUrl ? { audioUrl: nextAudioUrl } : { audioUrl: undefined }),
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
          updateSentenceStatus(sectionIdx, sentenceIdx, 'idle', { clearAudioUrl: true });
          toast.error('녹음 데이터가 저장되지 않았습니다. 다시 시도해 주세요.');
        } else {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const audioUrl = URL.createObjectURL(audioBlob);
          updateSentenceStatus(sectionIdx, sentenceIdx, 'recorded', { audioUrl });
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

    updateSentenceStatus(sectionIdx, sentenceIdx, 'idle', { clearAudioUrl: true });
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
    if (!isComplete) return;
    toast.success('음성 학습 문장을 모두 녹음했습니다.');
    router.push('/echo');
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
          문장을 하나씩 읽고 녹음해 학습용 음성 샘플을 준비합니다.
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
                        <S.SentenceMeta>
                          녹음 중 {formatDuration(recordingElapsedSeconds)}
                        </S.SentenceMeta>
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
          <S.CompleteButton $isActive={isComplete} onClick={handleComplete}>
            학습 완료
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
