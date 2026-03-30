import Link from 'next/link';
import styled, { css, keyframes } from 'styled-components';

export const Page = styled.div`
  min-height: calc(100vh - 80px);
  background: linear-gradient(180deg, #fbfcfd 0%, #f6f8fb 100%);
  padding: 24px 0 40px;
`;

export const Inner = styled.div`
  width: min(1120px, calc(100% - 48px));
  margin: 0 auto;
`;

export const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: #8a8f98;
  font-size: 0.95rem;
  font-weight: 600;
  text-decoration: none;
  margin-bottom: 1.5rem;
`;

export const Card = styled.article`
  border-radius: 2rem;
  border: 1px solid rgba(232, 235, 239, 0.9);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.06);
  padding: 1.65rem 1.8rem 1.6rem;
`;

export const Header = styled.header`
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
`;

export const AuthorSection = styled.div`
  min-width: 0;
`;

export const AuthorRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
`;

export const Avatar = styled.div`
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  background: #f0f2f5;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const AuthorName = styled.span`
  color: #4b5563;
  font-size: 1rem;
  font-weight: 700;
`;

export const Role = styled.span`
  color: #7d8590;
  font-size: 0.85rem;
  font-weight: 600;
`;

export const Category = styled.span<{ $tone: 'violet' | 'pink' | 'blue' | 'coral' | 'gray' }>`
  padding: 0.22rem 0.48rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 800;
  ${({ $tone }) => {
    const tones = {
      violet: ['#f2eaff', '#7c3aed'],
      pink: ['#ffe8ef', '#ec4899'],
      blue: ['#e9f1ff', '#4f46e5'],
      coral: ['#ffe8e3', '#ef4444'],
      gray: ['#f3f4f6', '#6b7280'],
    } as const;
    const [bg, color] = tones[$tone];

    return `
      background: ${bg};
      color: ${color};
    `;
  }}
`;

export const Date = styled.p`
  margin: 0.2rem 0 0;
  color: #a0a7b2;
  font-size: 0.86rem;
  font-weight: 500;
`;

export const Actions = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  position: relative;
`;

export const ActionMenu = styled.div`
  position: absolute;
  top: 2.2rem;
  right: 0;
  min-width: 8.5rem;
  border: 1px solid #edf0f3;
  border-radius: 0.95rem;
  background: #ffffff;
  box-shadow: 0 16px 28px rgba(15, 23, 42, 0.12);
  overflow: hidden;
  z-index: 5;
`;

export const ActionMenuItem = styled.button<{ $danger?: boolean }>`
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  padding: 0.8rem 0.95rem;
  color: ${({ $danger }) => ($danger ? '#dc2626' : '#374151')};
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: ${({ $danger }) => ($danger ? '#fef2f2' : '#f8fafc')};
  }
`;

export const IconButton = styled.button<{ $favorite?: boolean }>`
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: ${({ $favorite }) => ($favorite ? '#f3b321' : '#9ca3af')};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;

export const VisibilityPill = styled.button`
  position: absolute;
  top: 2.1rem;
  right: 0;
  border: 1px solid #edf0f3;
  border-radius: 0.7rem;
  background: #ffffff;
  color: #666d76;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.5rem 0.9rem;
  box-shadow: 0 12px 20px rgba(15, 23, 42, 0.06);
  white-space: nowrap;
`;

export const Title = styled.h1`
  margin: 1.5rem 0 0.55rem;
  color: #272d35;
  font-size: clamp(1.9rem, 2.6vw, 2.5rem);
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: -0.03em;
`;

export const CapsuleInfo = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0 0 1rem;
  padding: 0.55rem 0.85rem;
  border-radius: 0.85rem;
  background: #eef4ff;
  color: #4159b5;
  font-size: 0.9rem;
  font-weight: 700;
`;

export const Body = styled.div`
  margin: 0;
  color: #383d45;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.42;
  max-width: 92%;
  overflow-x: auto;
  overflow-y: hidden;

  h1,
  h2,
  h3,
  h4 {
    margin: 0.2rem 0 0.8rem;
    color: #1f2937;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  h1 {
    font-size: 2rem;
  }

  h2 {
    font-size: 1.6rem;
  }

  h3 {
    font-size: 1.3rem;
  }

  h4 {
    font-size: 1.1rem;
  }

  p {
    margin: 0 0 0.8rem;
  }

  h1,
  h2,
  h3,
  h4,
  p,
  li,
  blockquote {
    width: max-content;
    min-width: 100%;
    white-space: nowrap;
    word-break: normal;
    overflow-wrap: normal;
  }

  strong {
    font-weight: 700;
  }

  em {
    font-style: italic;
  }

  del {
    text-decoration: line-through;
  }

  code {
    background: #f3f4f6;
    border-radius: 0.35rem;
    padding: 0.12rem 0.35rem;
    font-family: Consolas, monospace;
    font-size: 0.92em;
  }

  a {
    color: #2f9c44;
    text-decoration: underline;
  }

  img {
    display: block;
    max-width: min(100%, 720px);
    height: auto;
    border-radius: 0.9rem;
    margin: 0.9rem 0 1.1rem;
    object-fit: cover;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
  }

  ul {
    margin: 0 0 0.95rem 1.2rem;
    list-style: disc;
  }

  li {
    margin-bottom: 0.3rem;
  }

  blockquote {
    margin: 0 0 1rem;
    border-left: 3px solid #d1d5db;
    padding-left: 0.85rem;
    color: #6b7280;
  }

  hr {
    border: 0;
    border-top: 1px solid #e5e7eb;
    margin: 1rem 0;
  }
`;

export const Photo = styled.div`
  margin-top: 1rem;
  width: min(360px, 100%);
  aspect-ratio: 1.08 / 0.82;
  border-radius: 0.25rem;
  overflow: hidden;
  position: relative;
  background: #eef2f7;
`;

export const PhotoImage = styled.img`
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
`;

export const VoiceBanner = styled.section`
  margin-top: 1.7rem;
  border-radius: 1.1rem;
  background: linear-gradient(180deg, #effeee 0%, #ebfae8 100%);
  padding: 0.5rem 0.8rem 0.5rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

export const VoiceLabel = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: #2d7a35;
  font-size: 0.92rem;
  font-weight: 700;
`;

export const VoiceIcon = styled.span`
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 999px;
  background: #d9f5d5;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #32a14a;
`;

export const PlayButton = styled.button<{ $loading?: boolean }>`
  flex-shrink: 0;
  border: 0;
  border-radius: 0.6rem;
  background: linear-gradient(180deg, #17982f 0%, #118223 100%);
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 700;
  padding: 0.65rem 1rem;
  cursor: pointer;
  white-space: nowrap;

  ${({ $loading }) =>
    $loading &&
    css`
      opacity: 0.7;
      cursor: wait;
    `}

  &:disabled {
    cursor: default;
    opacity: 0.45;
  }
`;

const waveAnim = keyframes`
  0%, 100% { transform: scaleY(0.3); }
  50% { transform: scaleY(1); }
`;

export const Waveform = styled.div`
  display: flex;
  align-items: center;
  gap: 3px;
  height: 1.4rem;
`;

export const WaveBar = styled.span<{ $delay: string }>`
  display: block;
  width: 3px;
  height: 100%;
  background: #2d7a35;
  border-radius: 2px;
  transform-origin: center;
  animation: ${waveAnim} 0.7s ease-in-out infinite;
  animation-delay: ${({ $delay }) => $delay};
`;
