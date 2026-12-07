import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier/flat'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
	globalIgnores(['dist']),
	{
		files: ['**/*.{ts,tsx}'],
		extends: [
			js.configs.recommended,
			// TypeScript: суворі правила з перевіркою типів + канонічний стиль
			tseslint.configs.strictTypeChecked,
			tseslint.configs.stylisticTypeChecked,
			// React: антипатерни компонентів і DOM
			reactX.configs['recommended-type-checked'],
			reactDom.configs.recommended,
			// React: правила хуків (від команди React)
			reactHooks.configs.flat.recommended,
			reactRefresh.configs.vite,
			// Prettier: вимикає правила форматування, що конфліктують із Prettier (має бути останнім)
			prettier,
		],
		languageOptions: {
			globals: globals.browser,
			parserOptions: {
				// дає ESLint доступ до типів із tsconfig (потрібно для *TypeChecked)
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},
])
