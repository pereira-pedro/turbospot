import js from '@eslint/js';
import ts from 'typescript-eslint';
import angular from 'angular-eslint';

export default ts.config(
  {
    files: ['src/**/*.ts'],
    extends: [js.configs.recommended, ...ts.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates
  },
  {
    files: ['src/**/*.html'],
    ignores: ['src/index.html'],
    extends: [...angular.configs.templateRecommended]
  }
);
