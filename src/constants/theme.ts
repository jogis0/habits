/** Dark-only, minimalist palette. Each habit brings its own accent color. */
export const C = {
  bg: '#0B0B0F',
  card: '#15151C',
  cardHigh: '#1D1D26',
  border: '#24242E',
  text: '#F2F2F5',
  textDim: '#9A9AA8',
  textFaint: '#5C5C6B',
  accent: '#8B7CF6',
  danger: '#FF4D4D',
  fire: '#FF7A1A',
  success: '#4ADE80',
} as const;

export const HABIT_COLORS = [
  '#8B7CF6', // violet
  '#4F9DFF', // blue
  '#2DD4BF', // teal
  '#4ADE80', // green
  '#FACC15', // yellow
  '#FB923C', // orange
  '#F472B6', // pink
  '#F87171', // red
];

export const HABIT_EMOJIS = [
  '💪', '🏃', '🧘', '🚴', '🏊', '🥗', '💧', '😴',
  '📚', '✍️', '🧠', '🎯', '💻', '🎸', '🎨', '🌱',
  '🧹', '💊', '🦷', '🚭', '☀️', '🙏', '📵', '💰',
];

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 10, md: 16, lg: 22, full: 999 } as const;

/** Mix a hex color with transparency, e.g. alpha('#ff0000', 0.2). */
export function alpha(hex: string, a: number): string {
  const n = Math.round(Math.max(0, Math.min(1, a)) * 255);
  return hex + n.toString(16).padStart(2, '0');
}
