export { colors } from './colors';
export { typography } from './typography';
export { spacing, radius } from './spacing';

export const animation = {
  duration: {
    fast: 100,
    normal: 200,
    slow: 300,
    sheet: 300,
  },
  stagger: 40,
  maxStaggerItems: 10,
  pressScale: 0.98,
} as const;
