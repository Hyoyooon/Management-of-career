import { PastelColorPreset, WorkStatus } from '../types';

export const PASTEL_PALETTE: PastelColorPreset[] = [
  {
    id: 'sky',
    name: '스카이 블루',
    bg: '#E8F1FF',
    border: '#C6DCFF',
    dot: '#0052FF',
    text: '#0A0B0D',
  },
  {
    id: 'mint',
    name: '소프트 민트',
    bg: '#E6F7F0',
    border: '#BDEBD7',
    dot: '#05B169',
    text: '#0A0B0D',
  },
  {
    id: 'lavender',
    name: '라벤더',
    bg: '#F0EBFF',
    border: '#D7C8FF',
    dot: '#6E40C9',
    text: '#0A0B0D',
  },
  {
    id: 'peach',
    name: '피치',
    bg: '#FFF0E5',
    border: '#FFD4B8',
    dot: '#E06B22',
    text: '#0A0B0D',
  },
  {
    id: 'butter',
    name: '버터 옐로우',
    bg: '#FFF8DC',
    border: '#F5E3A1',
    dot: '#D49400',
    text: '#0A0B0D',
  },
  {
    id: 'rose',
    name: '로즈 핑크',
    bg: '#FFEBF0',
    border: '#FFC7D6',
    dot: '#D93860',
    text: '#0A0B0D',
  },
  {
    id: 'aqua',
    name: '아쿠아',
    bg: '#E5F7FA',
    border: '#BCEBF2',
    dot: '#0891B2',
    text: '#0A0B0D',
  },
  {
    id: 'sage',
    name: '세이지 그린',
    bg: '#EAF5EC',
    border: '#C6E4CC',
    dot: '#2D8A4E',
    text: '#0A0B0D',
  },
  {
    id: 'periwinkle',
    name: '페리윙클',
    bg: '#EAEFFF',
    border: '#C8D6FF',
    dot: '#3B5BDB',
    text: '#0A0B0D',
  },
  {
    id: 'lilac',
    name: '라일락',
    bg: '#F7EBFF',
    border: '#E5C6FF',
    dot: '#9333EA',
    text: '#0A0B0D',
  },
  {
    id: 'apricot',
    name: '살구',
    bg: '#FDECE2',
    border: '#F8CEB8',
    dot: '#C2591B',
    text: '#0A0B0D',
  },
  {
    id: 'sand',
    name: '웜 샌드',
    bg: '#F3F1EC',
    border: '#DFDCD2',
    dot: '#6B685E',
    text: '#0A0B0D',
  },
];

export const STATUS_META: Record<
  WorkStatus,
  { label: string; textColor: string; dotColor: string; bgColor: string }
> = {
  in_progress: {
    label: '진행중',
    textColor: '#0052ff',
    dotColor: '#0052ff',
    bgColor: '#E8F1FF',
  },
  completed: {
    label: '완료',
    textColor: '#05b169',
    dotColor: '#05b169',
    bgColor: '#E6F7F0',
  },
  on_hold: {
    label: '보류',
    textColor: '#b88200',
    dotColor: '#f4b000',
    bgColor: '#FFF8DC',
  },
};

export function pickNextPastelPreset(existingColors: string[]): PastelColorPreset {
  const used = new Set(existingColors.map((c) => c.toLowerCase()));
  const unused = PASTEL_PALETTE.find((p) => !used.has(p.bg.toLowerCase()));
  if (unused) return unused;
  return PASTEL_PALETTE[existingColors.length % PASTEL_PALETTE.length];
}
