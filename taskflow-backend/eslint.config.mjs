// ESLint flat config for the TaskFlow backend.
// Blocks are applied top to bottom; a later block can switch a rule off for some files.
import eslintConfigPrettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const TYPEORM_MESSAGE =
  'Only repositories, entities and src/database may import TypeORM (architecture R6).';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'eslint.config.mjs'] },

  // typescript-eslint's recommended rules that use type information from tsconfig.json.
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // All queries live in repositories: TypeORM may not be imported anywhere else.
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'typeorm', message: TYPEORM_MESSAGE },
            { name: '@nestjs/typeorm', message: TYPEORM_MESSAGE },
          ],
          patterns: [
            {
              group: ['typeorm/*', '@nestjs/typeorm/*'],
              message: TYPEORM_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'src/**/*.repository.ts',
      'src/**/*.entity.ts',
      'src/database/**',
      'test/**',
    ],
    rules: { 'no-restricted-imports': 'off' },
  },

  // Last, so it switches off any rule that would fight Prettier's formatting.
  eslintConfigPrettier,
);
