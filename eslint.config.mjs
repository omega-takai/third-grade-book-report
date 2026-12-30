import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import eslintPluginAstro from 'eslint-plugin-astro';
import eslintPluginSvelte from 'eslint-plugin-svelte';
import eslintConfigPrettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/.astro/**',
      '**/node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'pnpm-lock.yaml',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
  ...eslintPluginSvelte.configs['flat/recommended'],
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-restricted-properties': [
        'error',
        {
          property: 'innerHTML',
          message:
            'innerHTML は XSS 防止のため使用禁止です。テキストノードや Svelte テンプレートを使用してください。',
        },
        {
          property: 'outerHTML',
          message: 'outerHTML は XSS 防止のため使用禁止です。',
        },
      ],
      'astro/no-set-html-directive': 'error',
      'svelte/no-at-html-tags': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    files: ['apps/kids/**/*.{ts,js,mjs,astro,svelte}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@bookreport/parents*', '**/apps/parents/**', '../../../**'],
              message: 'apps/kids から apps/parents への直接参照や越境相対 import は禁止です。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/parents/**/*.{ts,js,mjs,astro,svelte}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@bookreport/kids*', '**/apps/kids/**', '../../../**'],
              message: 'apps/parents から apps/kids への直接参照や越境相対 import は禁止です。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/shared/**/*.{ts,mts,cts,js,mjs,cjs,svelte}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@bookreport/kids*', '@bookreport/parents*', '**/apps/**', '../../../**'],
              message: 'packages/shared から apps/* への逆参照は禁止です。',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression[source.value=/apps\\//]',
          message: 'packages/shared から動的 import() で apps/* を参照することは禁止です。',
        },
        {
          selector: 'ImportExpression[source.value=/@bookreport\\/(kids|parents)/]',
          message: 'packages/shared から動的 import() で他アプリを参照することは禁止です。',
        },
      ],
    },
  },
  eslintConfigPrettier,
  ...eslintPluginSvelte.configs['flat/prettier'],
];
