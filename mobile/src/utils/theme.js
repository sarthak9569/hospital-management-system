export const colors = {
  navy: '#0f2744',
  navyLight: '#1a3a5c',
  teal: '#0ea5a0',
  tealLight: '#14c8c2',
  tealPale: '#e0f7f6',
  amber: '#f59e0b',
  amberLight: '#fef3c7',
  red: '#ef4444',
  redLight: '#fee2e2',
  green: '#10b981',
  greenLight: '#d1fae5',
  white: '#ffffff',
  gray50: '#f8fafc',
  gray100: '#f1f5f9',
  gray200: '#e2e8f0',
  gray400: '#94a3b8',
  gray500: '#64748b',
  gray600: '#475569',
  gray700: '#334155',
  gray800: '#1e293b',
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700', color: colors.navy },
  h2: { fontSize: 22, fontWeight: '700', color: colors.navy },
  h3: { fontSize: 18, fontWeight: '600', color: colors.navy },
  body: { fontSize: 15, color: colors.gray700, lineHeight: 22 },
  caption: { fontSize: 13, color: colors.gray500 },
  label: { fontSize: 13, fontWeight: '600', color: colors.gray700 },
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 };

export const shadow = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
};
