import a11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['dist', 'supabase/.temp'] },
  ...ts.configs.recommended,
  hooks.configs.flat.recommended,
  a11y.flatConfigs.recommended,
  {
    files: ['src/domain/**', 'supabase/functions/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      // The server runs this code too, so it can't touch the browser, React or the app's data.
      'no-restricted-imports': ['error', { patterns: ['react', '**/data/*', '**/components/*', '**/screens/*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
)
