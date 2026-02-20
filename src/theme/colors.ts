export const colors = {
  background: {
    primary: '#FFFFFF',
    secondary: '#F8F9FA',
    elevated: '#FFFFFF',
  },
  text: {
    primary: '#1A1A1A',
    secondary: '#6B7280',
    tertiary: '#9CA3AF',
    inverse: '#FFFFFF',
  },
  accent: {
    primary: '#475569',
    light: '#E2E8F0',
    dark: '#334155',
  },
  semantic: {
    success: '#059669',
    warning: '#D97706',
    destructive: '#DC2626',
  },
  border: {
    default: '#E5E7EB',
    focused: '#475569',
  },
  recording: {
    active: '#DC2626',
    idle: '#9CA3AF',
  },
  overlay: 'rgba(0, 0, 0, 0.3)',
} as const;

export type Colors = typeof colors;
