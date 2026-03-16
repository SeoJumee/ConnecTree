import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import eslintConfigPrettier from 'eslint-config-prettier';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      'import/no-duplicates': 'error',

      'no-console': 'warn',
      'react/jsx-pascal-case': 'warn',
      'prefer-arrow-callback': 'warn',

      'func-style': 'off',
      'react/function-component-definition': 'off',
      'react/destructuring-assignment': 'off',
      'no-else-return': 'off',

      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/consistent-type-definitions': 'off',
    },
  },
  eslintConfigPrettier,

  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', '*.config.js', '*.config.mjs']),
]);

export default eslintConfig;
