import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/public/**', 'test-results/**'] },
  ...tseslint.configs.recommended,
  {
    // 規則核心要能在伺服器執行，也要能重播，所以不准碰畫面、時鐘和亂數。
    files: ['packages/core/**/*.ts', 'packages/net/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'performance'],
      'no-restricted-imports': ['error', { patterns: ['three', 'three/*'] }],
      'no-restricted-properties': ['error',
        { object: 'Math', property: 'random', message: '改用 Rng，結果才能重播。' },
        { object: 'Date', property: 'now', message: '時間由 FixedClock 傳入。' }],
    },
  },
);
