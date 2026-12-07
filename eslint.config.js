import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  // Input standard (docs/inputs.md): user input goes through src/components/ui only.
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXOpeningElement[name.name=/^(input|textarea|select)$/]",
          message:
            'Use the DQA input components (TextField, PasswordInput, PhoneInput, SearchInput, TextArea, Checkbox, OtpInput) from src/components/ui instead of raw form controls. See docs/inputs.md.',
        },
      ],
    },
  },
])
