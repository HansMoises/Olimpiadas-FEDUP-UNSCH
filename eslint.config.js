import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.wrangler/**',
      '**/coverage/**',
      'docs/**',
      'apps/api/worker-configuration.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Convención: las variables descartadas al desestructurar llevan el prefijo «_».
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    // El dominio es puro: no puede depender de infraestructura (spec CA7).
    files: ['packages/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['hono', 'hono/*'], message: 'El dominio no depende de Hono.' },
            {
              group: ['drizzle-orm', 'drizzle-orm/*'],
              message: 'El dominio no depende de Drizzle.',
            },
            { group: ['cloudflare:*'], message: 'El dominio no depende de Cloudflare.' },
          ],
        },
      ],
    },
  },
);
