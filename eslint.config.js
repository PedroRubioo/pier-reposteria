import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import security from 'eslint-plugin-security'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      security,
    },
    rules: {
      // 🔒 SEGURIDAD: detect-object-injection desactivado en frontend React.
      // Los accesos por índice calculado provienen de datos de la API validados
      // en el servidor. La regla fue diseñada para Node.js backend, no para React.
      'security/detect-object-injection': 'off',
    },
  },
])