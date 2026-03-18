'use client';

import React, { useState, useRef, useCallback } from 'react';
import { ArrowLeft, Mic, Square, Play, RotateCcw, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as S from './learn.style';
import ExitModal from './ExitModal';
import { CenteredPageWrapper } from '@/components/common/common.style';

type SentenceStatus = 'idle' | 'recording' | 'recorded' | 'playing';

interface Sentence {
  text: string;
  status: SentenceStatus;
  audioUrl?: string;
}

interface SentenceSection {
  title: string;
  description: string;
  sentences: Sentence[];
}

const initialSections: SentenceSection[] = [
  {
    title: '편안한 일상 대화',
    description: '가까운 사람과 이야기하듯 자연스럽게 읽어주세요.',
    sentences: [
      { text: '안녕하세요. 만나서 반갑습니다.', status: 'idle' },
      { text: '오늘 날씨가 참 맑고 따뜻하네요.', status: 'idle' },
      { text: '점심 식사는 맛있게 하셨나요?', status: 'idle' },
      { text: '저는 방금 따뜻한 커피를 한 잔 마셨어요.', status: 'idle' },
      { text: '주말에는 보통 집에서 영화를 보거나 책을 읽습니다.', status: 'idle' },
      { text: '이번 주말에는 근처 공원으로 산책을 나갈까 해요.', status: 'idle' },
    ],
  },
  {
    title: '차분한 내레이션',
    description: '오디오북을 낭독하듯 또박또박 읽어주세요.',
    sentences: [
      { text: '인공지능 기술은 우리 삶의 많은 부분을 변화시키고 있습니다.', status: 'idle' },
      { text: '대한민국의 수도는 서울이며, 다양한 문화가 공존하는 도시입니다.', status: 'idle' },
      { text: '경제 성장률은 전년 대비 이 점 오 퍼센트 증가했습니다.', status: 'idle' },
      { text: '주말에는 보통 집에서 영화를 보거나 책을 읽습니다.', status: 'idle' },
      { text: '이번 주말에는 근처 공원으로 산책을 나갈까 해요.', status: 'idle' },
    ],
  },
];

const VoiceLearnPage = () => {
  const router = useRouter();
  const [sections, setSections] = useState<SentenceSection[]>(initialSections);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentlyRecording, setCurrentlyRecording] = useState<{
    sectionIdx: number;
    sentenceIdx: number;
  } | null>(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<{
    sectionIdx: number;
    sentenceIdx: number;
  } | null>(null);
  const [showExitModal, setShowExitModal] = useState(false);

  const updateSentenceStatus = useCallback(
    (sectionIdx: number, sentenceIdx: number, status: SentenceStatus, audioUrl?: string) => {
      setSections((prev) =>
        prev.map((section, sIdx) =>
          sIdx === sectionIdx
            ? {
                ...section,
                sentences: section.sentences.map((s, idx) =>
                  idx === sentenceIdx
                    ? { ...s, status, ...(audioUrl !== undefined ? { audioUrl } : {}) }
                    : s,
                ),
              }
            : section,
        ),
      );
    },
    [],
  );

  const startRecording = async (sectionIdx: number, sentenceIdx: number) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        updateSentenceStatus(sectionIdx, sentenceIdx, 'recorded', audioUrl);
        stream.getTracks().forEach((track) => track.stop());
        setCurrentlyRecording(null);
      };

      mediaRecorder.start();
      setCurrentlyRecording({ sectionIdx, sentenceIdx });
      updateSentenceStatus(sectionIdx, sentenceIdx, 'recording');
    } catch {
      // 마이크 접근 권한이 필요합니다
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const playAudio = (sectionIdx: number, sentenceIdx: number, audioUrl: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    setCurrentlyPlaying({ sectionIdx, sentenceIdx });
    updateSentenceStatus(sectionIdx, sentenceIdx, 'playing');

    audio.onended = () => {
      setCurrentlyPlaying(null);
      updateSentenceStatus(sectionIdx, sentenceIdx, 'recorded');
    };

    audio.play();
  };

  const reRecord = (sectionIdx: number, sentenceIdx: number) => {
    const sentence = sections[sectionIdx].sentences[sentenceIdx];
    if (sentence.audioUrl) {
      URL.revokeObjectURL(sentence.audioUrl);
    }
    updateSentenceStatus(sectionIdx, sentenceIdx, 'idle', undefined);
  };

  const handleMicClick = (sectionIdx: number, sentenceIdx: number) => {
    if (currentlyRecording || currentlyPlaying) return;
    startRecording(sectionIdx, sentenceIdx);
  };

  const recordedCount = sections.reduce(
    (acc, section) =>
      acc +
      section.sentences.filter((s) => s.status === 'recorded' || s.status === 'playing').length,
    0,
  );
  const totalCount = sections.reduce((acc, section) => acc + section.sentences.length, 0);
  const isComplete = recordedCount === totalCount;

  const handleComplete = () => {
    if (!isComplete) return;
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
        <S.PageDescription>안내에 따라 문장을 읽어 녹음해 주세요.</S.PageDescription>

        <S.ProgressWrapper>
          <S.ProgressBarTrack>
            <S.ProgressBarFill $percent={totalCount > 0 ? (recordedCount / totalCount) * 100 : 0} />
          </S.ProgressBarTrack>
          <S.ProgressLabel>
            {recordedCount} / {totalCount} 문장
          </S.ProgressLabel>
        </S.ProgressWrapper>

        {sections.map((section, sectionIdx) => (
          <S.Section key={sectionIdx}>
            <S.SectionTitle>{section.title}</S.SectionTitle>
            <S.SectionDescription>{section.description}</S.SectionDescription>

            <S.SentenceList>
              {section.sentences.map((sentence, sentenceIdx) => (
                <S.SentenceCard key={sentenceIdx} $status={sentence.status}>
                  <S.SentenceLeft>
                    {(sentence.status === 'recorded' || sentence.status === 'playing') && (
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
                  </S.SentenceLeft>

                  <S.Controls>
                    {sentence.status === 'idle' && (
                      <S.MicButton
                        onClick={() => handleMicClick(sectionIdx, sentenceIdx)}
                        $isActive={false}
                      >
                        <Mic size={16} />
                      </S.MicButton>
                    )}

                    {sentence.status === 'recording' && (
                      <S.IconButton $variant="recording" onClick={stopRecording}>
                        <Square size={14} fill="currentColor" />
                      </S.IconButton>
                    )}

                    {(sentence.status === 'recorded' || sentence.status === 'playing') && (
                      <>
                        <S.IconButton
                          $variant="success"
                          onClick={() =>
                            sentence.audioUrl &&
                            playAudio(sectionIdx, sentenceIdx, sentence.audioUrl)
                          }
                        >
                          <Play size={14} fill="currentColor" />
                        </S.IconButton>
                        <S.IconButton
                          $variant="default"
                          onClick={() => reRecord(sectionIdx, sentenceIdx)}
                        >
                          <RotateCcw size={14} />
                        </S.IconButton>
                      </>
                    )}
                  </S.Controls>
                </S.SentenceCard>
              ))}
            </S.SentenceList>
          </S.Section>
        ))}

        <S.BottomBar>
          <S.CancelButton onClick={() => setShowExitModal(true)}>
            저장하지 않고 나가기
          </S.CancelButton>
          <S.CompleteButton $isActive={isComplete} onClick={handleComplete}>
            완료하기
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
