// Lint for the show and its shared code. The simulator module under src/app, src/pages, src/sim,
// src/stage and src/inside predates this config and is checked by typecheck and `npm run check`.
import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'src/app',
      'src/pages',
      'src/sim',
      'src/stage',
      'src/inside',
      'src/components',
      'scripts',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'jsx-a11y/media-has-caption': 'off',
    },
  },
);
