# День 8. Завдання: Context — тема і задачі без prop drilling

Проєкт: `taskflow/`. Зовні з'явиться одна нова річ: перемикач темної теми в шапці. Усередині зміниться шлях, яким дані доходять до компонентів. Задачі й `dispatch` переїдуть з `App` у `TasksProvider`, а картки й шаблони братимуть їх з контексту, без транзитних props.

## Загальне завдання

**Що видно на сторінці.**
- Усе, що було на Дні 7: CRUD, фільтри, модалки, клавіша N, фокус, прокрутка до нової задачі, шаблони, бейдж «Офлайн», синхронізація вкладок.
- **Нове 1.** Справа в шапці кнопка «🌙 Темна тема». Клік: увесь застосунок, разом із модалками, стає темним, а кнопка — підсвіченою (`primary`). Ще клік — знову світла тема.
- **Нове 2.** Тема переживає F5 і синхронізується між вкладками, як задачі.
- **Нове 3 (у коді).** `TaskList` більше не отримує `onToggle`, `onDelete`, `onEdit`, а `TaskTemplates` — `onAdd`: картки й шаблони самі беруть `dispatch` з контексту. Якщо компонент, який читає контекст, опиниться поза провайдером, застосунок упаде з повідомленням, що саме виправити.

**Що робимо в коді.**
1. Тип `Theme`, type guard `isTheme`, `ThemeContext` і хук `useTheme`.
2. `ThemeProvider`: тема в `useLocalStorage`, атрибут `data-theme` на `<html>`.
3. `ThemeToggle` у шапці; `ThemeProvider` у `main.tsx`.
4. `writeStoredValue`: запис у `localStorage` без хука, щоб отримати стабільний `dispatch`.
5. `TasksContext` і `TasksDispatchContext` з хуками `useTasks` і `useTasksDispatch`.
6. `TasksProvider` і `App` на контексті.
7. Прибрати prop drilling: `TaskEditorContext`, `TaskCard`, `TaskList`, `TaskTemplates`.
8. Експерименти: поза провайдером, портал, стабільність `dispatch`, хто ре-рендериться.
9. Перевірка.

| Модуль | Файл | Що це | Повертає / рендерить |
|---|---|---|---|
| `Theme` | `types/theme.ts` | **новий** тип теми | — |
| `isTheme` | `utils/theme.ts` | **новий** type guard | `value is Theme` |
| `ThemeContextValue`, `ThemeContext`, `useTheme` | `context/ThemeContext.ts` | **новий**: контекст теми і хук | `ThemeContextValue` |
| `ThemeProvider` | `context/ThemeProvider.tsx` | **новий**: стан теми + атрибут на `<html>` | `children` у контексті |
| `TasksContext`, `TasksDispatchContext`, `useTasks`, `useTasksDispatch` | `context/TasksContext.ts` | **новий**: два контексти задач і два хуки | `Task[]` / `Dispatch<TaskAction>` |
| `TasksProvider` | `context/TasksProvider.tsx` | **новий**: задачі зі сховища + стабільний `dispatch` | `children` у двох контекстах |
| `OpenTaskEditor`, `TaskEditorContext`, `useOpenTaskEditor` | `context/TaskEditorContext.ts` | **новий**: «відкрити редагування задачі» | `(id: number) => void` |
| — | `context/index.ts` | **новий** barrel | — |
| `ThemeToggle` | `components/ThemeToggle.tsx` | **новий**: кнопка-перемикач теми | `<Button>` |
| `writeStoredValue` | `hooks/useLocalStorage.ts` | **нова** функція поза хуком | `void` |
| `Header` | `components/Header.tsx` | змінюється: `ThemeToggle` справа | — |
| `TaskList`, `TaskCard`, `TaskTemplates` | `components/…` | змінюються: без транзитних props | — |
| `App` | `App.tsx` | змінюється: задачі з контексту | — |
| — | `main.tsx` | змінюється: провайдери навколо `App` | — |

**Як компоненти вкладені** (нове позначено ★):
```
main.tsx
└── ThemeProvider ★                    theme ← useLocalStorage('taskflow:theme', 'light', isTheme)
    │                                   ефект → <html data-theme="light | dark">
    └── TasksProvider ★                tasks ← useLocalStorage('taskflow:tasks', mockTasks, isTaskList)
        │                               dispatch = dispatchTasks ★ (функція модуля, стабільна)
        └── App                        useTasks() ★, useTasksDispatch() ★
            │                           стан інтерфейсу: filter, editingTaskId, isCreateOpen
            ├── Header
            │   └── ThemeToggle ★      useTheme()
            ├── TaskStats              tasks через prop (як було)
            ├── <div> панель           TaskFilters, кнопки
            ├── TaskEditorContext ★    value = setEditingTaskId
            │   └── TaskList           лише tasks і ref
            │       └── TaskCard (×N)  useTasksDispatch() ★, useOpenTaskEditor() ★
            ├── TaskTemplates          без props
            │   └── RenderStatusTemplate   useTasksDispatch() ★
            ├── Modal «Нова задача» → TaskForm (onAdd, як було)
            └── Modal редагування → EditTaskForm (onSave, onCancel, як було)
```

**Що НЕ переходить на контекст і чому** (теорія 7.2):
- `TaskStats` лишається з prop `tasks`. `App` сам використовує `tasks`, тож передати їх дитині — звичайний потік даних, а не прокидання. Презентаційний компонент із props можна буде показати для задач одного проєкту (День 11).
- `TaskList` лишається з prop `tasks`: список показує те, що йому дали (відфільтровані задачі), а не «всі задачі зі сховища».
- `TaskForm` (`onAdd`) і `EditTaskForm` (`onSave`, `onCancel`): форма каже «збережи», а що робити далі (закрити модалку, прокрутити список), вирішує `App`. Ці props форма використовує сама, транзиту немає.

**Що вже готово (зроблено Claude):**
- `src/styles/global.css`: змінні темної теми під `[data-theme='dark']` уже є, разом із `color-scheme: dark` для нативних полів і смуг прокрутки. Нічого додавати не треба.
- `components/Header.css`: новий клас `.app-header__actions`, права частина шапки, де статус мережі й перемикач стоять у ряд. Файл уже підключений у `Header.tsx`.
- `ThemeToggle` побудований на твоєму `Button` з `components/ui`, тож окремий CSS-файл йому не потрібен.

Твоя частина: типи, контексти, хуки, провайдери, `ThemeToggle`, зміни в компонентах і `App`.

## Структура файлів
```
taskflow/src/
├── main.tsx                         (ти, змінюєш) ThemeProvider і TasksProvider навколо App
├── App.tsx                          (ти, змінюєш)
├── context/                         НОВА папка
│   ├── index.ts                     (ти) barrel
│   ├── ThemeContext.ts              (ти) НОВИЙ: ThemeContextValue, ThemeContext, useTheme
│   ├── ThemeProvider.tsx            (ти) НОВИЙ
│   ├── TasksContext.ts              (ти) НОВИЙ: TasksContext, TasksDispatchContext, useTasks, useTasksDispatch
│   ├── TasksProvider.tsx            (ти) НОВИЙ
│   └── TaskEditorContext.ts         (створено Claude): OpenTaskEditor, TaskEditorContext, useOpenTaskEditor
├── components/
│   ├── index.ts                     (ти, змінюєш) + ThemeToggle
│   ├── ThemeToggle.tsx              (ти) НОВИЙ
│   ├── Header.tsx                   (ти, змінюєш)
│   ├── Header.css                   (оновлено Claude) + .app-header__actions
│   ├── TaskList.tsx                 (ти, змінюєш)
│   ├── TaskCard.tsx                 (ти, змінюєш)
│   └── TaskTemplates.tsx            (ти, змінюєш)
├── hooks/
│   ├── index.ts                     (ти, змінюєш) + writeStoredValue
│   └── useLocalStorage.ts           (ти, змінюєш) + writeStoredValue
├── types/
│   └── theme.ts                     (ти) НОВИЙ: Theme
└── utils/
    ├── index.ts                     (ти, змінюєш) + export * from './theme'
    └── theme.ts                     (ти) НОВИЙ: isTheme
```

### Чому саме така структура (нове)
| Папка / файл | Що там | Чому тут |
|---|---|---|
| `context/` | контексти, їхні хуки й провайдери | Контекст — не компонент (своєї розмітки немає), не самостійний хук і не утиліта. Окрема папка збирає «канали» застосунку в одному місці: одразу видно, які дані доступні дереву. Назва не `store/`: вона знадобиться для Zustand і Redux (Дні 17–18). |
| `ThemeContext.ts`, `TasksContext.ts`, `TaskEditorContext.ts` | `createContext` + хук + типи значення | ESLint `react-refresh/only-export-components` не дозволяє експортувати контекст чи хук з файлу `.tsx` разом із компонентом (теорія 4.4). У цих файлах немає JSX, тож вони `.ts`, і правило їх не перевіряє. Хук лежить поруч із контекстом, бо це єдиний «вхід» у контекст для компонентів. |
| `ThemeProvider.tsx`, `TasksProvider.tsx` | лише компонент-провайдер | Файл експортує тільки компонент, тож Fast Refresh працює. Ключ сховища й `dispatchTasks` не експортуються, і правило їх не рахує. Провайдер імпортує контекст із сусіднього файлу, а не з `'.'` (barrel), щоб не вийшло циклічного імпорту (теорія 4.4). |
| `context/index.ts` | barrel | Як `components/index.ts` і `hooks/index.ts`: решта коду імпортує з `'../context'`. Провайдери — через `export { default as … }`, файли контекстів — через `export *`. |
| `TaskEditorContext.ts` без компонента-провайдера | контекст «відкрити редагування» | Значення — сеттер `setEditingTaskId` зі стану `App`, тож провайдером є сам `App`. Стан уже має власника, окремий компонент не потрібен. Сеттер `useState` стабільний (теорія 6.3). |
| `types/theme.ts`, `utils/theme.ts` | тип `Theme` і `isTheme` | Тема — дані застосунку (вони лежать у `localStorage`), як задачі в `types/task.ts`. Type guard — чиста функція без React, тому живе в `utils/` поруч з `isTask` і `isTaskList`. Окремі файли, бо тема не стосується задач. |
| `writeStoredValue` у `hooks/useLocalStorage.ts` | запис у `localStorage` поза хуком | Друга половина API сховища: хук читає з підпискою, функція записує. Вона використовує ті самі `parseStoredValue` і подію `storage`, тому лежить у тому ж файлі. Так влаштований `todosStore` у довіднику `useSyncExternalStore` (теорія 6.4). |

## Кроки

### Крок 1. Тема: тип, type guard, `ThemeContext` і `useTheme`
**Загальна задача:** описати, якою буває тема, і створити контекст, через який компоненти отримуватимуть тему й функцію перемикання. Провайдера ще немає, тож на сторінці нічого не змінюється (теорія 2.1, 4.2).

**1.1. `src/types/theme.ts`** (новий файл): експортуй тип `Theme`, union із двох рядків: `'light'` і `'dark'` (ESLint `consistent-type-definitions`: union через `type`).

**1.2. `src/utils/theme.ts`** (новий файл): експортуй стрілкову функцію `isTheme` з параметром `value: unknown` і типом результату `value is Theme`. Вона повертає `true`, якщо `value` строго дорівнює `'light'` **або** `'dark'`. Порівнюй саме через `===`: варіант `['light', 'dark'].includes(value)` з `unknown` не скомпілюється. Тип `Theme` імпортуй через `import type`.

У `src/utils/index.ts` додай рядок `export * from './theme'`.

**1.3. `src/context/ThemeContext.ts`** (новий файл; розширення `.ts`, бо JSX тут немає). Імпорти: `createContext` і `use` з `'react'`; `import type { Theme } from '../types/theme'`.
1. Експортований `interface ThemeContextValue` з двома полями:

| Поле | Тип | Що це |
|---|---|---|
| `theme` | `Theme` | поточна тема |
| `toggleTheme` | `() => void` | перемкнути світлу ↔ темну |

2. Експортована константа `ThemeContext` = `createContext` з типом-аргументом `ThemeContextValue | null` і значенням `null`. «Розумного» значення за замовчуванням тут немає (теорія 4.1).
3. Експортована функція `useTheme()` з типом результату `ThemeContextValue`. Тіло по кроках:
   1. константа `value` = `use(ThemeContext)`. Саме `use`, не `useContext`: ESLint `react-x/no-use-context` (теорія 2.3);
   2. якщо `value` дорівнює `null`, кинь `new Error('useTheme має викликатися всередині <ThemeProvider>')`;
   3. поверни `value`. Тут TypeScript уже знає, що це `ThemeContextValue`, без `null`.

**1.4. `src/context/index.ts`** (новий файл): рядок `export * from './ThemeContext'`. Інші рядки додаватимеш у наступних кроках.

**Перевір:** `npx tsc -b` і `npm run lint` чисті.

### Крок 2. `ThemeProvider` у `src/context/ThemeProvider.tsx`
**Загальна задача:** компонент, який володіє темою. Тема зберігається в `localStorage` через твій `useLocalStorage`, тож переживе F5 і синхронізується між вкладками. Ефект переносить тему в атрибут `data-theme` на `<html>`, на який уже чекає `global.css`. Дітям провайдер дає об'єкт `{ theme, toggleTheme }` (теорія 5.1, 5.4).

**2.1. Над компонентом:**
1. Константа `THEME_STORAGE_KEY` зі значенням `'taskflow:theme'`.
2. `interface ThemeProviderProps` з одним полем `children: ReactNode`.

Імпорти: `type ReactNode` і `useEffect` з `'react'`; `useLocalStorage` з `'../hooks'`; `isTheme` з `'../utils'`; `ThemeContext` і `type ThemeContextValue` з `'./ThemeContext'` (саме із сусіднього файлу, не з `'.'`: теорія 4.4).

**2.2. Компонент.** Експортуй за замовчуванням функцію `ThemeProvider` з деструктуризованим `children`. Тіло по кроках:
1. Виклич `useLocalStorage` з трьома аргументами: `THEME_STORAGE_KEY`, `'light'`, `isTheme`. Результат деструктуризуй як `[theme, setTheme]`. Тип `T` виведеться як `Theme` з type guard `isTheme`.
2. Ефект, який присвоює `theme` властивості `document.documentElement.dataset.theme`. Залежності — як вимагає лінтер (там лише `theme`). Cleanup не потрібен: повторний запис того самого значення нічого не змінює (теорія 5.4).
3. Функція `toggleTheme` без параметрів. Її тіло — виклик `setTheme` з функцією-оновлювачем: параметр `current`; якщо `current` дорівнює `'light'`, поверни `'dark'`, інакше `'light'`. Саме оновлювач, а не значення з `theme`: він бере найсвіжіше значення зі сховища (День 7).
4. Константа `value` з явним типом `ThemeContextValue` = об'єкт із полями `theme` і `toggleTheme`.
5. Поверни розмітку нижче.

**Верстка (готова, встав у `return`):**
```tsx
<ThemeContext /* value: value */>
  {/* children */}
</ThemeContext>
```
Без `.Provider`: ESLint `react-x/no-context-provider` (теорія 2.2).

**Чому значення-об'єкт тут не мемоізуємо.** `ThemeProvider` стоятиме в `main.tsx` і отримуватиме `children` ззовні, тож рендеритиметься лише тоді, коли змінилася тема. Новий об'єкт з'являтиметься рівно тоді, коли споживачам і так треба оновитися (теорія 5.3). У кроці 8 г) ти це побачиш.

**2.3.** У `src/context/index.ts` додай `export { default as ThemeProvider } from './ThemeProvider'`.

**Перевір:** `npx tsc -b` і `npm run lint` чисті. Провайдер поки ніде не використовується.

### Крок 3. `ThemeToggle`, шапка і `ThemeProvider` у `main.tsx`
**Загальна задача:** кнопка «🌙 Темна тема» справа в шапці. Вона читає тему з контексту і вмикає або вимикає темний режим. Це кнопка-перемикач: підпис сталий, стан передає `aria-pressed`, а візуально кнопка стає `primary` (теорія 8).

**3.1. `src/components/ThemeToggle.tsx`** (новий файл). Props немає. Імпорти: `Button` з `'./ui'`, `useTheme` з `'../context'`.
1. Деструктуризуй `theme` і `toggleTheme` з `useTheme()`.
2. Константа `isDark`: чи дорівнює `theme` значенню `'dark'`.
3. Поверни `Button` з такими props:

| Prop | Значення |
|---|---|
| `size` | `"sm"` |
| `variant` | `'primary'`, якщо `isDark`, інакше `'default'` |
| `pressed` | `isDark` |
| `onClick` | `toggleTheme` (передай функцію як є: аргументів вона не потребує, тож обгортка не потрібна) |

**Верстка (готова, встав у `return`):**
```tsx
<Button size="sm" /* variant, pressed, onClick — з таблиці вище */>
  <span aria-hidden="true">🌙</span>
  Темна тема
</Button>
```
Емодзі з `aria-hidden="true"`: воно декоративне, скрінрідер його не читає. Текст «Темна тема» не змінюється разом із темою (теорія 8).

**3.2.** У `src/components/index.ts` додай `export { default as ThemeToggle } from './ThemeToggle'`.

**3.3. `src/components/Header.tsx`:**
1. Імпортуй `ThemeToggle` з `'./ThemeToggle'` (із сусіднього файлу, як `TaskCard` у `TaskList`).
2. `<div>` статусу (`app-header__status`) обгорни новим `<div>` з класом `app-header__actions`. Усередині спершу `<div>` статусу (як був), потім `<ThemeToggle />`. Перемикач стоїть останнім, тож бейдж «Офлайн» з'являється зліва від нього і не зсуває кнопку.

**Верстка (готова, встав у `return`):**
```tsx
<header className="app-header">
  <div className="app-header__text">
    <h1 className="app-header__title">{/* title */}</h1>
    {/* показувати тільки якщо є subtitle (як було) */}
    <p className="app-header__subtitle">{/* subtitle */}</p>
  </div>
  <div className="app-header__actions">
    <div className="app-header__status" role="status">
      {/* показувати тільки якщо мережі немає (як було) */}
      <span className="app-header__offline">Офлайн</span>
    </div>
    <ThemeToggle />
  </div>
</header>
```

**3.4. `src/main.tsx`:** імпортуй `ThemeProvider` з `'./context'` і загорни `<App />` у `<ThemeProvider>` усередині `<StrictMode>`.

**Що має вийти в браузері** (Elements, світла тема):
```html
<html lang="uk" data-theme="light">
…
<div class="app-header__actions">
  <div class="app-header__status" role="status"></div>
  <button type="button" aria-pressed="false" class="btn btn--sm"><span aria-hidden="true">🌙</span>Темна тема</button>
</div>
```
Після кліку: `<html lang="uk" data-theme="dark">` і `<button type="button" aria-pressed="true" class="btn btn--sm btn--primary">`.

**Перевір:**
| Дія | Результат |
|---|---|
| свіжа сторінка | світла тема; на `<html>` атрибут `data-theme="light"` |
| клік «🌙 Темна тема» | темні фон, картки й поля; кнопка підсвічена (`primary`) |
| «+ Нова задача (N)» у темній темі | модалка теж темна: атрибут стоїть на `<html>`, тож портал у `<body>` отримує змінні (теорія 3.3) |
| F5 | тема лишилась темною |
| DevTools → Application → Local Storage | ключ `taskflow:theme` зі значенням `"dark"` (з лапками, бо це JSON) |
| дві вкладки, клік у першій | друга вкладка перемикається без F5 |
| у сховищі заміни `"dark"` на `blue`, F5 | світла тема: дані не пройшли `isTheme`, тому взято `'light'` |

### Крок 4. `writeStoredValue`: запис у сховище без хука
**Загальна задача:** зараз записати в `localStorage` можна лише через `setValue`, який повертає хук, а це нова функція на кожен рендер. `TasksProvider` у кроці 6 потрібен `dispatch`, який **не змінюється ніколи** (теорія 6.3). Тому тіло `setValue` переїжджає у звичайну функцію модуля, а `setValue` лише викликає її. Поведінка хука не змінюється.

Де працюємо: `src/hooks/useLocalStorage.ts`.

**4.1.** Між `parseStoredValue` і хуком оголоси й експортуй функцію `writeStoredValue<T>` (іменований експорт, не `default`):

| Параметр | Тип | Що це |
|---|---|---|
| `key` | `string` | ключ у `localStorage` |
| `initialValue` | `T` | запасне значення, якщо в сховищі нічого немає або дані зламані |
| `isValid` | `(value: unknown) => value is T` | type guard для даних зі сховища |
| `action` | `SetStateAction<T>` | нове значення або функція-оновлювач |

Тип результату: `void`.

**4.2.** Переріж у неї без змін чотири рядки з тіла `setValue`: обчислення `current` зі сховища, обчислення `next` через `instanceof Function`, запис `JSON.stringify(next)` і `window.dispatchEvent(new StorageEvent('storage', { key }))`.

**4.3.** Тіло `setValue` у хуку тепер — один виклик `writeStoredValue` з чотирма аргументами: `key`, `initialValue`, `isValid`, `action`.

**4.4. `src/hooks/index.ts`:** рядок з `useLocalStorage` зміни так, щоб в одних фігурних дужках того самого `export { … } from './useLocalStorage'` були обидва імені: `default as useLocalStorage` і `writeStoredValue`.

**Перевір:** задачі й тема працюють як раніше (чекбокс, «Додати 3 демо-задачі» дає рівно +3, перемикач теми, дві вкладки). `npx tsc -b` і `npm run lint` чисті.

### Крок 5. `TasksContext`: два контексти і два хуки
**Загальна задача:** канали, якими задачі й функція їх зміни дійдуть до будь-якого компонента. Стан і `dispatch` лежать у **двох окремих** контекстах, тож компонент, який лише надсилає дії, не підписується на зміни задач (теорія 6.1, 6.2).

Де працюємо: новий файл `src/context/TasksContext.ts`. Імпорти: `createContext`, `use` і `type Dispatch` з `'react'`; `import type { Task } from '../types/task'`; `import type { TaskAction } from '../reducers/tasksReducer'`.

**5.1. Контексти.** Обидва експортовані, обидва зі значенням за замовчуванням `null`:

| Константа | Тип-аргумент `createContext` | Що передає |
|---|---|---|
| `TasksContext` | `Task[] \| null` | масив задач |
| `TasksDispatchContext` | `Dispatch<TaskAction> \| null` | функцію, яка приймає `TaskAction` |

**5.2. Хуки.** Обидва експортовані, будова як у `useTheme`:

| Хук | Тип результату | Читає | Текст помилки, якщо прочитано `null` |
|---|---|---|---|
| `useTasks()` | `Task[]` | `use(TasksContext)` | `useTasks має викликатися всередині <TasksProvider>` |
| `useTasksDispatch()` | `Dispatch<TaskAction>` | `use(TasksDispatchContext)` | `useTasksDispatch має викликатися всередині <TasksProvider>` |

**5.3.** У `src/context/index.ts` додай `export * from './TasksContext'`.

**Перевір:** `npx tsc -b` і `npm run lint` чисті.

### Крок 6. `TasksProvider` і `App` на контексті
**Загальна задача:** задачі переїжджають з `App` у провайдер. Він читає задачі зі сховища через `useLocalStorage` і роздає два значення: масив задач і `dispatchTasks`. Це функція **модуля**: її створено один раз, коли файл імпортовано, тож вона стабільна (теорія 6.3, 6.4). `App` отримує ті самі `tasks` і `dispatch`, але через хуки, і його обробники не змінюються. На сторінці все як раніше.

**6.1. `src/context/TasksProvider.tsx`** (новий файл). Імпорти:
- `import type { ReactNode } from 'react'`;
- `useLocalStorage` і `writeStoredValue` з `'../hooks'`;
- `mockTasks` з `'../data'`; `isTaskList` з `'../utils'`;
- `tasksReducer` і `type TaskAction` з `'../reducers/tasksReducer'`;
- `TasksContext` і `TasksDispatchContext` з `'./TasksContext'`.

Над компонентом:
1. Переріж з `App.tsx` константу `TASKS_STORAGE_KEY`. Значення те саме, `'taskflow:tasks'`, тож збережені задачі нікуди не подінуться.
2. Функція `dispatchTasks`: звичайне оголошення через `function`, **без** `export`. Параметр `action: TaskAction`, тип результату `void`. Тіло — один виклик `writeStoredValue` з чотирма аргументами:
   1. `TASKS_STORAGE_KEY`;
   2. `mockTasks`;
   3. `isTaskList`;
   4. функція-оновлювач з параметром `current`, яка повертає `tasksReducer(current, action)`.

   Це той самий `dispatch`, що був в `App`, але оголошений поза компонентом. Він нічого не бере з рендеру, тож одна функція служить увесь час роботи застосунку.
3. `interface TasksProviderProps` з полем `children: ReactNode`.

Компонент: експортуй за замовчуванням функцію `TasksProvider` з деструктуризованим `children`.
1. Виклич `useLocalStorage` з трьома аргументами: `TASKS_STORAGE_KEY`, `mockTasks`, `isTaskList`. Деструктуризуй лише перший елемент: `[tasks]`. Записує тепер `dispatchTasks`, тож сеттер хука тут не потрібен.
2. Поверни розмітку нижче.

**Верстка (готова, встав у `return`):**
```tsx
<TasksContext /* value: tasks */>
  <TasksDispatchContext /* value: dispatchTasks */>
    {/* children */}
  </TasksDispatchContext>
</TasksContext>
```
`dispatchTasks` передавай як є. Інлайн-стрілка `(action) => { … }` знову дала б нову функцію на кожен рендер (теорія 6.4); у кроці 8 в) ти це перевіриш.

У `src/context/index.ts` додай `export { default as TasksProvider } from './TasksProvider'`.

**6.2. `src/main.tsx`:** додай `TasksProvider` у той самий імпорт з `'./context'`, що й `ThemeProvider`, і загорни `<App />` у `<TasksProvider>` **усередині** `<ThemeProvider>`:
```
StrictMode → ThemeProvider → TasksProvider → App
```
Порядок цих двох провайдерів неважливий, бо вони не читають один одного (теорія 5.1).

**6.3. `src/App.tsx`:**
1. Видали константу `TASKS_STORAGE_KEY` (вона переїхала), рядок з `useLocalStorage(…)` і функцію `dispatch`.
2. Першими рядками компонента створи дві константи: `tasks` = `useTasks()` і `dispatch` = `useTasksDispatch()`. Імена ті самі, тож решта `App` (обробники, `visibleTasks`, `editingTask`, `handleCreate`) не змінюється.
3. Імпорти:
   - додай `import { useTasks, useTasksDispatch } from './context'`;
   - з імпорту хуків прибери `useLocalStorage` (лишається `useHotKey`);
   - з `'./data'` прибери `mockTasks` (лишається `demoTasks`);
   - з `'./utils'` прибери `isTaskList` (лишається `getNextId`);
   - видали імпорт з `'./reducers/tasksReducer'`: ні `tasksReducer`, ні `TaskAction` в `App` більше не потрібні.

   `noUnusedLocals` і ESLint підкажуть, якщо щось зайве лишилося.

**Перевір:**
1. Усе працює як на Дні 7: додавання (модалка, шаблон), «Додати 3 демо-задачі» (рівно +3), чекбокс, редагування з «← Попередня» / «Наступна →» і кнопкою статусу, видалення, «Скинути до початкових», прокрутка до нової задачі, F5.
2. Дві вкладки: зміна задач в одній одразу видна в іншій.
3. React DevTools → Components: над `App` тепер стоять `ThemeProvider` і `TasksProvider`.
4. `npx tsc -b` і `npm run lint` чисті.

### Крок 7. Прибрати prop drilling зі списку задач і шаблонів
**Загальна задача:** зараз `TaskList` отримує `onToggle`, `onDelete` і `onEdit`, хоча сам їх не використовує, а лише віддає кожному `TaskCard`. Так само `TaskTemplates` отримує `onAdd` тільки для `RenderStatusTemplate`. Після цього кроку картки й шаблони беруть `dispatch` з `TasksDispatchContext`, а «відкрити редагування» — з нового маленького контексту, який надає `App`. Проміжні компоненти перестають бути транзитом (теорія 1.1, 6.1, 7.2).

Між підкроками TypeScript підсвічуватиме, що props не збігаються. Це нормально: після 7.5 усе зійдеться.

**7.1. `src/context/TaskEditorContext.ts` — уже створено Claude**, разом із рядком у `context/index.ts`. Прочитай файл і переходь до 7.2. Що в ньому є. Імпорти: `createContext` і `use` з `'react'`.
1. Експортований тип `OpenTaskEditor`: функція з параметром `id: number`, яка нічого не повертає (`void`).
2. Експортована константа `TaskEditorContext` = `createContext` з типом-аргументом `OpenTaskEditor | null` і значенням `null`.
3. Експортований хук `useOpenTaskEditor()` з типом результату `OpenTaskEditor`, будова як у `useTheme`. Текст помилки: `useOpenTaskEditor має викликатися всередині <TaskEditorContext>`.
4. У `src/context/index.ts` додай `export * from './TaskEditorContext'`.

Чому окремий контекст, а не ще одна дія в `TasksDispatchContext`: `editingTaskId` — стан **інтерфейсу** `App` (яку задачу зараз редагують), а не дані задач. Йому не місце ні в reducer, ні в `localStorage`.

**7.2. `src/App.tsx`:**
1. До імпорту з `'./context'` додай `TaskEditorContext`.
2. Загорни `<TaskList … />` у `<TaskEditorContext>` зі значенням `setEditingTaskId`. Сеттер `useState` стабільний, тож значення цього контексту не змінюється ніколи (теорія 6.3). Типи сумісні: сеттер приймає `number | null` або функцію, тож вимогу «прийми `number`» він задовольняє.
3. У `TaskList` залиш лише два props: `ref` і `tasks` (значення ті самі: `taskListRef` і `visibleTasks`).
4. `<TaskTemplates />` — без props.
5. Видали `handleDelete`: тепер задачу видаляє сама картка. `handleToggle` **лишається**, бо ним користується кнопка статусу в модалці редагування. `addTask` теж лишається (демо-задачі, `handleCreate`).

**Верстка (готова, заміни нею `<TaskList … />`):**
```tsx
<TaskEditorContext /* value: setEditingTaskId */>
  <TaskList /* ref і tasks — як було */ />
</TaskEditorContext>
```

**7.3. `src/components/TaskList.tsx`:**
1. З `TaskListProps` прибери `onToggle`, `onDelete`, `onEdit`. Лишаються `tasks` і `ref`.
2. Прибери ці три імені й з деструктуризації props.
3. `TaskCard` отримує лише `task`.

Розмітка й логіка прокрутки не змінюються.

**7.4. `src/components/TaskCard.tsx`:**
1. З `TaskCardProps` прибери `onToggle`, `onDelete`, `onEdit`. Лишається `task`.
2. Імпортуй `useOpenTaskEditor` і `useTasksDispatch` з `'../context'`.
3. Першими рядками компонента, до деструктуризації `task`, створи дві константи: `dispatch` = `useTasksDispatch()` і `openTaskEditor` = `useOpenTaskEditor()`.
4. Обробники:

| Елемент | Було | Стало |
|---|---|---|
| чекбокс, `onChange` | `onToggle(id)` | `dispatch` з дією `{ type: 'toggled', id }` |
| «Редагувати», `onClick` | `onEdit(id)` | `openTaskEditor(id)` |
| «Видалити», `onClick` | `onDelete(id)` | `dispatch` з дією `{ type: 'deleted', id }` |

Розмітка картки не змінюється.

**7.5. `src/components/TaskTemplates.tsx`:**
1. Видали `interface TaskTemplatesProps`: `TaskTemplates` більше не приймає props.
2. З `RenderStatusTemplateProps` прибери `onAdd`, лишається `state`.
3. Імпортуй `useTasksDispatch` з `'../context'`.
4. У `RenderStatusTemplate` **першим рядком**, до обох ранніх `return`, створи константу `dispatch` = `useTasksDispatch()`. Після раннього `return` не можна: це хук, і ESLint `react-hooks/rules-of-hooks` дасть помилку (теорія 4.2).
5. Кнопка «Додати»: `onClick` викликає `dispatch` з дією `{ type: 'added', task: { title, priority } }`. Коментар над кнопкою, де згадано `onAdd`, онови або прибери.
6. У `TaskTemplates` рядок з `RenderStatusTemplate` передає лише `state`.

Розмітка не змінюється.

**Перевір:**
1. Чекбокс, «Редагувати», «Видалити» на картках і «Додати» біля шаблонів працюють як раніше. У модалці редагування «← Попередня» / «Наступна →» і кнопка статусу теж.
2. React DevTools → Components. `TaskList`: у props лише `tasks` (і `ref`). Будь-який `TaskCard`: лише `task`. `TaskTemplates`: props порожні.
3. Пошук по проєкту (`Ctrl+Shift+F`) за `onToggle`, `onDelete`, `onEdit` нічого не знаходить.
4. `npx tsc -b` і `npm run lint` чисті.

### Крок 8. Експерименти (тимчасово)
**а) Хук поза провайдером** (теорія 4.2).
1. У `main.tsx` тимчасово прибери обгортку `<TasksProvider>`, щоб лишилось `ThemeProvider → App`.
2. Онови сторінку. Замість застосунку порожня сторінка, а в консолі:
   ```
   Uncaught Error: useTasks має викликатися всередині <TasksProvider>
   An error occurred in the <App> component.
   Consider adding an error boundary to your tree to customize error handling behavior.
   ```
   Повідомлення одразу каже, що виправити. Із заглушками (`[]` для задач, `() => {}` для `dispatch`) застосунок мовчки показав би «Задач немає», а кнопки нічого б не робили (теорія 4.1).
3. Поки триває експеримент, TypeScript і ESLint скаржаться на невикористаний імпорт `TasksProvider`; Vite при цьому сторінку запускає. Поверни `<TasksProvider>`.

**б) Контекст крізь портал** (теорія 3.3).
1. В `App` модалці «Нова задача» тимчасово додай prop `footer={<ThemeToggle />}` (`ThemeToggle` додай до імпорту з `'./components'`).
2. Натисни N і в підвалі модалки клікни «🌙 Темна тема». Тема перемикається, а кнопка в шапці теж стає підсвіченою.
3. DevTools → Elements: модалка лежить у `<body>`, **поза** `<div id="root">`. У DOM вона не всередині `ThemeProvider`, а контекст усе одно знайшовся: React шукає провайдера по дереву компонентів, а не по DOM.
4. Прибери `footer` та імпорт `ThemeToggle`.

**в) Стабільність `dispatch`** (теорія 6.3).
1. В `App` одразу після рядка з `useTasksDispatch()` тимчасово додай ефект із залежностями `[dispatch]`, який друкує `console.log('dispatch: нова функція')`. `useEffect` додай в імпорт з `'react'`.
2. Онови сторінку: у консолі два рядки (StrictMode: mount → unmount → mount, День 5). Поклацай чекбокси, натисни «Додати 3 демо-задачі»: нових рядків **немає**. `App` ре-рендериться від кожної зміни задач, а `dispatch` лишається тією самою функцією.
3. Тепер у `TasksProvider` тимчасово заміни значення `TasksDispatchContext` на інлайн-стрілку з параметром `action`, яка викликає `dispatchTasks(action)`. Онови сторінку й поклацай чекбокси: **кожна** зміна задач друкує новий рядок. «Додати 3 демо-задачі» дає один рядок: три `dispatch` в одному обробнику React обробляє одним ре-рендером (батчинг, День 2). Функція, створена в тілі провайдера, нова на кожен його рендер, тож контекст дій «змінюється» разом із задачами. На Дні 9 це змусило б ре-рендеритися **всі** картки, навіть під `memo` (теорія 6.5).
4. Поверни `dispatchTasks` як значення `TasksDispatchContext`, прибери ефект і `useEffect` з імпорту.

**г) Хто ре-рендериться** (теорія 5.2).
1. Першим рядком в `App`, `Header` і `ThemeToggle` тимчасово додай відповідно `console.log('render: App')`, `console.log('render: Header')` і `console.log('render: ThemeToggle')`.
2. Онови сторінку й очисти консоль.
3. Клікни «🌙 Темна тема». У консолі **лише** `render: ThemeToggle`, двічі: StrictMode рендерить двічі (День 4), колір рядків не важливий. `ThemeProvider` ре-рендерився, але його `children` — елемент, створений у `main.tsx`, тож `TasksProvider`, `App` і `Header` React пропустив. Ре-рендерився тільки споживач `ThemeContext`.
4. Очисти консоль і клікни чекбокс будь-якої задачі. Тепер `render: App`, `render: Header`, `render: ThemeToggle`. `App` читає `useTasks()`, тому ре-рендериться від кожної зміни задач і тягне за собою всіх своїх дітей, навіть тих, кому задачі не потрібні. Окремий контекст тут не допоможе, бо ре-рендер іде від батька. Як це прибрати, розберемо на Дні 9.
5. Прибери всі три `console.log`.

### Крок 9. Перевірка
`npm run dev`, свіжа сторінка.
1. **Нічого не зламалось:** CRUD, фільтри, «Додати 3 демо-задачі» (рівно +3), редагування з навігацією й кнопкою статусу, шаблони (усі категорії), клавіатура (N, Escape, повернення фокусу), прокрутка до нової задачі, бейдж «Офлайн», синхронізація задач між вкладками.
2. **Нове:** перемикач теми працює після кліку, після F5 і в другій вкладці; модалки темні; `aria-pressed` змінюється.
3. **Без prop drilling:** `TaskList` отримує лише `tasks` і `ref`; `TaskCard` — лише `task`; `TaskTemplates` — нічого; `RenderStatusTemplate` — лише `state`.
4. **Контексти:** у коді немає `useContext` і `.Provider`; кожен контекст створено зі значенням `null`, і для кожного є хук, який поза провайдером падає з повідомленням; контексти й хуки лежать у `.ts`, провайдери — у `.tsx`.
5. **Нічого тимчасового:** немає `footer` з `ThemeToggle`, ефекту з `[dispatch]`, інлайн-стрілки в `TasksDispatchContext`, жодного `console.log`; `TasksProvider` на місці.
6. **Інструменти:** `npx tsc -b` і `npm run lint` без помилок і попереджень; панель Problems порожня; у консолі браузера немає помилок і попереджень.

## Готово, коли
Жоден компонент не отримує props лише для того, щоб передати їх далі, а хуки контексту падають зрозумілою помилкою поза провайдером.

## Критерії для перевірки коду
- `npx tsc -b` і `npm run lint` без помилок і попереджень. `eslint-disable-next-line` рівно два, обидва для `react-dom/no-flush-sync` з Дня 6.
- **API React 19:** провайдери записані як `<Ctx value={…}>`, без `.Provider` (`react-x/no-context-provider`); контекст читається через `use(Ctx)`, без `useContext` (`react-x/no-use-context`).
- **Типізація:** кожен контекст створено як `createContext<T | null>(null)`; для кожного є хук, який перевіряє `=== null` і кидає `Error` зі зрозумілим текстом; компоненти читають контекст лише через ці хуки. Без `as`, `!`, `any`.
- **Файли:** контексти й хуки в `.ts`; провайдери в `.tsx` експортують лише компонент (`react-refresh/only-export-components`); провайдери імпортують контекст із сусіднього файлу, а не з barrel.
- **`ThemeProvider`:** тема в `useLocalStorage('taskflow:theme', 'light', isTheme)`; ефект записує `data-theme` на `document.documentElement` із залежностями `[theme]`; `toggleTheme` працює через функцію-оновлювач; значення має тип `ThemeContextValue`.
- **`ThemeToggle`:** сталий підпис «Темна тема»; стан передають `pressed` (`aria-pressed`) і `variant`; емодзі з `aria-hidden="true"`.
- **`TasksProvider`:** два окремі контексти (стан і `dispatch`); `dispatchTasks` оголошено на рівні модуля і передано як є, без обгортки; запис через `writeStoredValue` і `tasksReducer`. В `App` немає `useLocalStorage`, `TASKS_STORAGE_KEY` і `tasksReducer`.
- **`writeStoredValue`:** логіку запису не продубльовано: `setValue` у хуку лише викликає `writeStoredValue`.
- **Без prop drilling:** `TaskList` — лише `tasks` і `ref`; `TaskCard` — лише `task`, дії через `useTasksDispatch()` і `useOpenTaskEditor()`; `TaskTemplates` без props; `RenderStatusTemplate` викликає `useTasksDispatch()` до ранніх `return`.
- **`TaskEditorContext`:** значення — сеттер `setEditingTaskId`, провайдер — `App`, навколо `TaskList`.
- Хуки викликаються лише на верхньому рівні; інлайн-обробники з фігурними дужками; типи через `import type` або `type` в імпорті; union через `type`, форми об'єктів через `interface`.

## Питання по теорії
Відповідай письмово, своїми словами. Питання перевіряють розуміння теорії дня; оцінка за них не ставиться.

1. Що таке prop drilling і чим він поганий? Як Context розв'язує цю проблему: що він робить, а чого не робить (чи зберігає він стан)? Які дві альтернативи react.dev радить спробувати перед контекстом, і в яких ситуаціях контекст зайвий?
2. Як у React 19 записують провайдер і чим `use(Context)` відрізняється від `useContext(Context)`? Які обмеження має `use`, і чому в нашому проєкті пишемо саме `use`?
3. Як компонент знаходить значення контексту: що буде, якщо провайдерів кілька, якщо провайдера немає зовсім і якщо провайдер є, але без `value`? Чи бачить контекст компонент усередині порталу? А CSS-змінні, оголошені на обгортці застосунку? Чому?
4. Як типізувати контекст, для якого немає розумного значення за замовчуванням (наприклад, `AuthContext` з теорії)? Чому `createContext<T | null>(null)` з хуком, який кидає помилку, кращий за заглушку чи `{} as T`? Чому контекст і хук лежать у файлі `.ts`, а провайдер — у `.tsx`?
5. Коли ре-рендериться споживач контексту? Чому `children`, переданий у компонент-провайдер, не ре-рендериться, коли змінюється стан провайдера? Коли значення-об'єкт `{ user, logout }`, створене під час рендеру, спричиняє зайві ре-рендери, а коли ні? Чи захищає `memo` від зміни контексту?
6. Навіщо в патерні reducer + context стан і `dispatch` кладуть у два окремі контексти (на прикладі кошика з теорії)? Яка умова має виконуватись, щоб розділення справді зменшило ре-рендери? Які функції цю умову виконують, а яка ні? Як отримати стабільний `dispatch`, коли стан живе у сховищі поза React?
