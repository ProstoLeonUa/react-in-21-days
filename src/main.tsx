import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import { TasksProvider, ThemeProvider } from './context'
import App from './App'

const rootElement = document.getElementById('root')
if (rootElement == null) {
	throw new Error('Елемент #root не знайдено в index.html')
}
createRoot(rootElement).render(
	<StrictMode>
		<ThemeProvider>
			<TasksProvider>
				<App />
			</TasksProvider>
		</ThemeProvider>
	</StrictMode>,
)
