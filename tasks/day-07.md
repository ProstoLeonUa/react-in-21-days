# День 7. Завдання: власні хуки, `tasksReducer` і синхронізація вкладок

Проєкт: `taskflow/`. Зовні TaskFlow майже не зміниться: з'явиться лише бейдж «Офлайн». Зате зміниться все всередині. `App` і `TaskTemplates` стануть «тонкими», логіка переїде в чотири хуки і reducer, а задачі синхронізуватимуться між вкладками.

## Загальне завдання

**Що видно на сторінці.**
- Усе, що було на Дні 6: CRUD, фільтри, модалки, клавіша N, фокус, прокрутка до нової задачі, шаблони.
- **Нове 1.** Немає мережі (DevTools → Network → Offline) — у правому верхньому куті шапки з'являється помаранчевий бейдж «Офлайн». Мережа повернулась — бейдж зник.
- **Нове 2.** Відкрий TaskFlow у двох вкладках. Будь-яка зміна задач в одній (додати, позначити, відредагувати, видалити, скинути) **одразу** з'являється в іншій, без F5.
- **Нове 3.** Якщо у вкладці B відкрите редагування задачі, а у вкладці A цю задачу видалили, модалка у B закривається сама, і клавіша N у B знову працює.

**Що робимо в коді.**
1. `useHotkey`: гаряча клавіша переїжджає з `App` у хук.
2. `useFetch<T>`: завантаження з ефектом переїжджає з `TaskTemplates` у generic-хук; `loading` обчислюється, а не ставиться в обробнику.
3. `tasksReducer`: усі зміни задач в одній чистій функції; дії описано discriminated union `TaskAction`.
4. `App` на `useReducer` (проміжний варіант).
5. `useOnlineStatus` і бейдж «Офлайн» у `Header`: перший `useSyncExternalStore`.
6. `useLocalStorage<T>`: generic хук на `useSyncExternalStore` і події `storage`.
7. `App`: задачі живуть у `useLocalStorage`, а змінюються через `tasksReducer`; файл `tasksStorage.ts` видаляємо.
8. Перевірка.

| Модуль | Файл | Що це | Повертає |
|---|---|---|---|
| `useHotkey` | `hooks/useHotkey.ts` | **новий**: слухач клавіші на `window` | нічого |
| `useFetch<T>`, тип `FetchState<T>` | `hooks/useFetch.ts` | **новий**: завантаження даних за ключем | об'єкт-union `FetchState<T>` |
| `useOnlineStatus` | `hooks/useOnlineStatus.ts` | **новий**: чи є мережа | `boolean` |
| `useLocalStorage<T>` | `hooks/useLocalStorage.ts` | **новий**: значення з `localStorage` з підпискою на зміни | кортеж `[value, setValue]` |
| — | `hooks/index.ts` | **новий** barrel для хуків | — |
| `tasksReducer`, тип `TaskAction` | `reducers/tasksReducer.ts` | **новий**: усі зміни задач | `Task[]` |
| `isTaskList` | `utils/task.ts` | **новий** type guard для масиву задач | `value is Task[]` |
| `Header` | `components/Header.tsx` | змінюється: бейдж «Офлайн» | — |
| `TaskTemplates` | `components/TaskTemplates.tsx` | змінюється: `useFetch` замість власного ефекту | — |
| `App` | `App.tsx` | змінюється: хуки й `dispatch` замість ефектів і `setTasks` | — |
| `loadTasks`, `saveTasks` | `utils/tasksStorage.ts` | **видаляється** в кроці 7 | — |

**Як компоненти і хуки вкладені** (нове позначено ★):
```
App                               tasks ← useLocalStorage ★ ('taskflow:tasks', mockTasks, isTaskList)
│                                 dispatch ★ → setTasks((current) => tasksReducer ★ (current, action))
│                                 useHotkey ★ ('KeyN', …)
├── Header                        useOnlineStatus ★ → бейдж «Офлайн» ★
├── TaskStats
├── <div> панель                  TaskFilters, кнопки
├── TaskList → TaskCard (×N)
├── TaskTemplates                 useFetch ★ (ключ: category)
├── Modal «Нова задача» → TaskForm
└── Modal редагування → EditTaskForm
```
У компонентах після цього дня **не залишиться жодного `useEffect`**: ефекти житимуть лише в хуках `useHotkey` і `useFetch`.

**Що вже готово (зроблено Claude):**
- `components/Header.css`: шапка — flex-контейнер, текст зліва, статус справа. Класи: `.app-header__text` (обгортка заголовка й підзаголовка), `.app-header__status` (live-регіон справа), `.app-header__offline` (помаранчевий бейдж з крапкою). Файл уже підключений у `Header.tsx`.
- Інших стилів не треба: у хуків і reducer немає розмітки.

Твоя частина: хуки, reducer, типи, перенесення логіки з `App` і `TaskTemplates`, розмітка `Header` з готової верстки.

## Структура файлів
```
taskflow/src/
├── App.tsx                          (ти, змінюєш)
├── hooks/                           НОВА папка
│   ├── index.ts                     (ти) barrel: export * з кожного хука
│   ├── useFetch.ts                  (ти) НОВИЙ
│   ├── useHotkey.ts                 (ти) НОВИЙ
│   ├── useLocalStorage.ts           (ти) НОВИЙ
│   └── useOnlineStatus.ts           (ти) НОВИЙ
├── reducers/                        НОВА папка
│   └── tasksReducer.ts              (ти) НОВИЙ: TaskAction + tasksReducer
├── components/
│   ├── Header.tsx                   (ти, змінюєш)
│   ├── Header.css                   (оновлено Claude)
│   └── TaskTemplates.tsx            (ти, змінюєш)
└── utils/
    ├── index.ts                     (ти, змінюєш) у кроці 7 прибрати експорт tasksStorage
    ├── task.ts                      (ти, змінюєш) + isTaskList
    └── tasksStorage.ts              ВИДАЛИТИ в кроці 7
```

### Чому саме така структура (нове)
| Папка / файл | Що там | Чому тут |
|---|---|---|
| `hooks/` | власні хуки, не прив'язані до одного компонента | Аналог у Vue 2 — `src/mixins/`. Хук — не компонент (у нього немає JSX), тож у `components/` йому не місце. Утилітою він теж не є: в `utils/` лежать чисті функції без хуків (`getNextId`, type guards), які можна викликати будь-де, а хуки викликаються лише з компонентів і хуків (правила хуків). Один хук — один файл з ім'ям хука; іменований експорт `export function useX`, як у react.dev; barrel `index.ts`, як у `components/` і `utils/`. Якби хук був потрібен лише одному компоненту, його можна було б тримати у файлі компонента. |
| `FetchState<T>` у `useFetch.ts` | тип результату хука | Це публічний API хука, і змінюється він разом із хуком, тому експортується з його файлу. У `types/task.ts` залишаються типи **даних** застосунку. |
| `reducers/tasksReducer.ts` | `TaskAction` + `tasksReducer` | Reducer — чистий TypeScript без React. Його можна використати з `useReducer` (крок 4), з `useLocalStorage` (крок 7), у Context (День 8) і протестувати без браузера (День 28). Тип дій лежить поруч із reducer, бо це його контракт: додав дію в union — TypeScript одразу вимагає новий `case` у цьому ж файлі. Аналог у Vuex: `store/modules/tasks.js` з мутаціями. Назва папки не `store/`: вона знадобиться для Zustand і Redux на Днях 17–18. |
| `isTaskList` у `utils/task.ts` | type guard масиву задач | Поруч з `isTask`: це «знання про форму задачі». Потрібен `useLocalStorage`, щоб перевірити дані зі сховища. |
| видалення `utils/tasksStorage.ts` | — | Його роботу (ключ, читання, перевірка, запис) тепер робить generic `useLocalStorage` разом з `isTaskList`. |

## Кроки

### Крок 1. `useHotkey` у `src/hooks/useHotkey.ts`
**Загальна задача:** винести гарячу клавішу з `App` у власний хук. Хук знає, **як** слухати клавішу: слухач на `window`, cleanup, ігнорування полів вводу і модифікаторів. А `App` вирішує лише, **що** робити: відкрити «Нову задачу», якщо не відкрите редагування. На сторінці нічого не змінюється (теорія 2.4 «б»).

**1.1. Сигнатура.** Оголоси й експортуй функцію `useHotkey`:

| Параметр | Тип | Що це |
|---|---|---|
| `code` | `string` | фізична клавіша, значення `e.code` (наприклад, `'KeyN'`) |
| `onPress` | `(e: KeyboardEvent) => void` | що зробити, коли клавішу натиснули |

Тип результату: `void`. `KeyboardEvent` — глобальний DOM-тип, як на Дні 5; імпортувати його не треба. З `'react'` імпортуй `useEffect` і `useEffectEvent`.

**1.2. Тіло хука.**
1. Створи Effect Event `onKeyDown` через `useEffectEvent` з параметром `e: KeyboardEvent`. Перенеси в нього з `onHotkey` в `App` перевірки, які стосуються **будь-якої** гарячої клавіші:
   - натиснуто `ctrlKey`, `metaKey` чи `altKey`, або `e.repeat`;
   - фокус у полі вводу (перевірка `e.target` через `instanceof` трьох типів, як було);
   - `e.code` не дорівнює параметру `code`.
   Якщо спрацювала хоч одна — `return`. Інакше виклич `onPress(e)`.
   Перевірки модалки редагування і `e.preventDefault()` тут **немає**: це рішення `App`.
2. Під Effect Event створи ефект: він підписує `onKeyDown` на `keydown` у `window` і знімає його в cleanup. Код ефекту перенеси з `App` як є. Масив залежностей порожній.

**1.3. `src/hooks/index.ts`** (новий файл): рядок `export * from './useHotkey'`. Інші хуки додаватимеш сюди в наступних кроках.

**1.4. `src/App.tsx`:**
1. Видали `onHotkey` і ефект з `addEventListener('keydown', …)`.
2. Імпортуй `useHotkey` з `'./hooks'`.
3. Одразу після функції `openCreate` виклич `useHotkey` з двома аргументами: перший — `'KeyN'`; другий — інлайн-стрілка з параметром `e`, у тілі якої:
   1. якщо `editingTask` не дорівнює `null` — `return`. Перевіряй саме `editingTask` (задачу, яку реально показує модалка), а не `editingTaskId`. У кроці 7 задачу можуть видалити в іншій вкладці: тоді `editingTaskId` лишиться, модалки вже не буде, і N перестала б працювати;
   2. `e.preventDefault()`;
   3. `openCreate()`.
4. З імпорту `'react'` прибери `useEffectEvent`. `useEffect` поки лишається: ним ще зберігаються задачі (до кроку 7).

**Перевір:**
1. Тимчасово додай у ефект хука `console.log('hotkey: підписка')`, а першим рядком cleanup `console.log('hotkey: відписка')`. Онови сторінку: у консолі «підписка», «відписка», «підписка» (StrictMode, День 5). Відкрий і закрий модалки, понатискай N: нових рядків немає. Хоча `App` щорендеру передає **нову** інлайн-стрілку, хук не перепідписується, бо колбек загорнуто в Effect Event. Прибери обидва `console.log`.
2. Таблиця з Дня 5–6: клік по порожньому місцю → N → модалка з курсором у полі, поле порожнє; українська «Т» працює так само; у полі «Новий план» літери друкуються; Ctrl+N модалку не відкриває; з відкритою модалкою редагування N нічого не робить.
3. `npm run lint` чистий.

### Крок 2. `useFetch<T>` у `src/hooks/useFetch.ts`
**Загальна задача:** універсальний хук завантаження. Він отримує **ключ** (від нього залежить, **коли** перезавантажувати) і **функцію** (як саме завантажити) і повертає один з трьох станів: завантаження, дані або помилка. Усередині ефект з `TaskTemplates` (День 5) з `AbortController`. Нове: `loading` ніхто не ставить в обробнику. Хук пам'ятає результат **разом із ключем**, для якого його завантажено. Якщо ключ змінився, а новий результат ще не прийшов, це і є `loading` (теорія 3.4). Після цього в `TaskTemplates` лишиться два рядки логіки.

**2.1. Типи** (у `useFetch.ts`, над хуком):
1. Експортований `type FetchState<T>`: union з трьох варіантів (як `TemplatesState` з Дня 5, тільки generic):
   - `{ status: 'loading' }`;
   - `{ status: 'success'; data: T }`;
   - `{ status: 'error'; message: string }`.
2. Неекспортований `interface FetchResult<T>` з двома полями: `key: string` і `state: FetchState<T>`.

**2.2. Сигнатура.** Оголоси й експортуй функцію `useFetch<T>`:

| Параметр | Тип | Що це |
|---|---|---|
| `key` | `string` | що завантажуємо; змінився ключ — завантажуємо заново |
| `fetcher` | `(signal: AbortSignal) => Promise<T>` | як завантажити; отримує `signal` для скасування |

Тип результату: `FetchState<T>`. **Контракт:** `fetcher` має залежати лише від того, що є в `key`. Так само влаштований TanStack Query (День 15): `queryKey` плюс `queryFn`.

**2.3. Тіло хука.** Імпорти з `'react'`: `useEffect`, `useEffectEvent`, `useState`.
1. Стан `result` / `setResult` типу `FetchResult<T> | null`, початкове значення `null`.
2. Константа `load` = `useEffectEvent(fetcher)`. Функцію-параметр хука не кладемо в залежності: `TaskTemplates` передасть інлайн-стрілку, нову на кожен рендер, і ефект перезапускався б без кінця (теорія 2.4 «б»).
3. Ефект. Переріж ефект з `TaskTemplates.tsx` (там він більше не потрібен) і встав сюди. У ньому зміни чотири місця:
   1. замість виклику `fetchTemplates(category, controller.signal)` виклич `load(controller.signal)`;
   2. у `.then` параметр назви `data`; після перевірки `aborted` виклич `setResult` з об'єктом `{ key, state: { status: 'success', data } }`;
   3. у `.catch` після перевірки `aborted` і обчислення `message` виклич `setResult` з об'єктом `{ key, state: { status: 'error', message } }`;
   4. масив залежностей — як вимагає лінтер. Підказка: там лише `key`; `load` — Effect Event, тож у залежності не йде.
   Створення `controller`, обидві перевірки `controller.signal.aborted` і cleanup з `controller.abort()` залиш як були.
4. Після ефекту — результат, обчислений під час рендеру:
   1. якщо `result` дорівнює `null` **або** `result.key` не дорівнює `key`, поверни `{ status: 'loading' }`. ESLint `prefer-optional-chain` попросить записати це одним порівнянням через `?.` (підказка: `result?.key`; теорія 3.4, перша деталь);
   2. інакше поверни `result.state`.

**2.4. `hooks/index.ts`:** додай `export * from './useFetch'` (він експортує і функцію, і тип `FetchState`).

**2.5. `src/components/TaskTemplates.tsx`:**
1. Видали `type TemplatesState`, стан `state` / `setState`, функцію `handleSelectCategory` і ефект (якщо ще не переніс), а також `useEffect` з імпорту.
2. Додай імпорт: `import { useFetch, type FetchState } from '../hooks'`.
3. Одразу після стану `category` створи константу `state` = виклик `useFetch` з двома аргументами:
   - перший — `category`;
   - другий — інлайн-стрілка з параметром `signal`, яка повертає `fetchTemplates(category, signal)`.
4. Кнопки категорій: `onClick` викликає `setCategory(value)`. Перевірка «та сама категорія» більше не потрібна: `setCategory` з тим самим значенням не дає ре-рендеру, а `loading` вручну ніхто не ставить.
5. `RenderStatusTemplate`: у `RenderStatusTemplateProps` тип поля `state` тепер `FetchState<NewTask[]>`; у гілці успіху список береться з `state.data` (раніше `state.templates`).

Розмітка `TaskTemplates` не змінюється.

**Перевір:**
| Дія | Результат |
|---|---|
| свіжа сторінка | ~1,5 с «Завантаження шаблонів…», потім 3 шаблони фронтенду |
| «Дизайн» | **одразу** «Завантаження шаблонів…», потім 4 шаблони |
| «Фронтенд» → одразу «Бекенд» | лишаються 2 шаблони бекенду, фронтенд їх не перезаписує |
| повторний клік по обраній категорії | нічого не змінюється, «Завантаження…» не з'являється |
| «Зламана» | «Не вдалося завантажити шаблони: Некоректний формат даних» |
| Network → Offline, інша категорія | «Не вдалося завантажити шаблони: Failed to fetch»; поверни «No throttling» |
| «Додати» біля будь-якого шаблону | задача з'явилась у кінці списку |

**2.6. Експеримент «логіка, а не стан» (тимчасово, теорія 2.3).**
1. В `App` під `<TaskTemplates onAdd={addTask} />` встав ще один такий самий рядок.
2. На сторінці два блоки шаблонів. Обери в першому «Дизайн», у другому «Бекенд». Кожен блок має свою категорію і свій результат; DevTools → Network показує окремі запити від кожного блока. Обидва викликають той самий `useFetch`, але стан у кожного свій.
3. Прибери другий `<TaskTemplates />`. (Поки два блоки на сторінці, у DOM два однакові `id="task-templates-title"`. Саме тому на Дні 6 форми перейшли на `useId`.)

### Крок 3. `tasksReducer` у `src/reducers/tasksReducer.ts`
**Загальна задача:** зібрати всі зміни задач в одну чисту функцію. Зараз вони розкидані по п'яти обробниках `App`, і кожен викликає `setTasks` по-своєму. Reducer отримує поточний масив задач і дію («що сталося») і повертає новий масив. React у цьому кроці не потрібен: це чистий TypeScript (теорія 4, 5).

**3.1. Тип `TaskAction`.** Експортуй через `type` union з п'яти варіантів (ESLint `consistent-type-definitions`: union — через `type`):

| `type` | Інші поля | Що сталося |
|---|---|---|
| `'added'` | `task: NewTask` | додали задачу (форма, шаблон, демо) |
| `'toggled'` | `id: number` | перемкнули «виконано» |
| `'edited'` | `id: number`, `changes: NewTask` | зберегли редагування |
| `'deleted'` | `id: number` | видалили задачу |
| `'reset'` | — | натиснули «Скинути до початкових» |

Назви — події в минулому часі, а не сеттери (теорія 4.2).

**3.2. Функція `tasksReducer`.** Оголоси й експортуй `tasksReducer(tasks: Task[], action: TaskAction): Task[]`. Тіло — `switch (action.type)` з окремим `case` для кожної дії. Логіка — з обробників `App` (`addTask`, `handleToggle`, `handleSaveTask`, `handleDelete`, `handleReset`), але **без** `setTasks`: reducer просто повертає новий масив.

| Дія | Що повернути |
|---|---|
| `added` | новий масив: усі задачі + нова задача з полями `action.task`, `id` — `getNextId(tasks)`, `done` — `false` |
| `toggled` | масив, де в задачі з `action.id` інвертовано `done`; решта задач — ті самі об'єкти |
| `edited` | масив, де задача з `action.id` отримала поля з `action.changes` |
| `deleted` | масив без задачі з `action.id` |
| `reset` | `mockTasks` |

Імпорти: `mockTasks` з `'../data'`, `getNextId` з `'../utils'`, типи `NewTask` і `Task` через `import type`.

**3.3. `default` з перевіркою вичерпності** (теорія 5.2):
1. Гілка `default` з фігурними дужками (ESLint `no-case-declarations`).
2. Усередині константа `unknownAction` з явним типом `never` і значенням `action`.
3. Далі `throw new Error(…)` з шаблонним рядком: `Невідома дія: ` і `JSON.stringify(unknownAction)`.

**Правила для reducer:** жодних мутацій (`push`, присвоєння полям задачі), жодних побічних ефектів (`localStorage`, `fetch`). id обчислюється зі стану (`getNextId(tasks)`), а не через `Date.now()`.

**3.4. Перевір (TypeScript, тимчасово):**
1. Додай у `TaskAction` шостий варіант `| { type: 'archived'; id: number }` і запусти `npx tsc -b`. Очікувана помилка в `default`:
   ```
   Type '{ type: "archived"; id: number; }' is not assignable to type 'never'.
   ```
   Запиши її: знадобиться в питанні 4. Прибери `'archived'`.
2. `npx tsc -b` і `npm run lint` чисті. Reducer ще ніхто не використовує, це нормально.

### Крок 4. `App` на `useReducer` (проміжний варіант)
**Загальна задача:** `App` перестає змінювати задачі сам. Замість п'яти різних `setTasks` обробники надсилають дії через `dispatch`, а що робити з масивом, вирішує reducer. Сховище поки працює як на Дні 5 (ліниве читання + ефект запису); його замінимо в кроці 7. На сторінці все як раніше.

Де працюємо: `src/App.tsx`.

**4.1. Стан задач.** Рядок `const [tasks, setTasks] = useState(loadTasks)` заміни на `useReducer` з трьома аргументами: `tasksReducer`, `null`, `loadTasks` (теорія 4.4: лінива ініціалізація; `null`, бо `loadTasks` аргумент не потрібен). Результат деструктуризуй як `[tasks, dispatch]`.

**4.2. Обробники.** Тіло кожного — один виклик `dispatch`:

| Обробник | Дія для `dispatch` |
|---|---|
| `addTask(newTask: NewTask)` | `{ type: 'added', task: newTask }` |
| `handleToggle(id: number)` | `{ type: 'toggled', id }` |
| `handleDelete(id: number)` | `{ type: 'deleted', id }` |
| `handleSaveTask(id: number, changes: NewTask)` | `{ type: 'edited', id, changes }`, після нього, як і раніше, `handleCloseEdit()` |
| `handleReset()` | `{ type: 'reset' }` |

`handleAddDemo`, `handleCreate`, `openCreate` не змінюються: вони й далі викликають `addTask`. Ефект зі `saveTasks(tasks)` лишається.

**4.3. Імпорти:** у `'react'` додай `useReducer`; додай `import { tasksReducer } from './reducers/tasksReducer'`. `mockTasks` в `App` більше не потрібен, бо скидання тепер у reducer: прибери його з імпорту (у кроці 7 він повернеться). `noUnusedLocals` і ESLint підкажуть усе зайве.

**4.4. Перевір:**
1. Усе працює як раніше: додавання (модалка, шаблон), «Додати 3 демо-задачі» (рівно 3), чекбокс, редагування («Зберегти», «← Попередня» / «Наступна →», кнопка статусу), видалення, «Скинути до початкових», F5 (задачі на місці), прокрутка до нової задачі.
2. **TypeScript (тимчасово):** у `handleToggle` напиши `dispatch({ type: 'toggled' })`. Очікувана помилка:
   ```
   Property 'id' is missing in type '{ type: "toggled"; }' but required in type '{ type: "toggled"; id: number; }'.
   ```
   Поверни `id`.
3. **StrictMode і чистота (тимчасово):** першим рядком `tasksReducer` додай `console.log('reducer:', action.type)`. Клікни по чекбоксу: у консолі **два** рядки `reducer: toggled`. «Додати 3 демо-задачі»: **шість** рядків `reducer: added`, а задач додалося рівно **три**. Колір рядків не важливий: обидва можуть бути звичайними (сірими другий рядок робить лише React DevTools, і не для всіх викликів). Чому так, пояснює теорія 4.5. Прибери `console.log`.

### Крок 5. `useOnlineStatus` і бейдж «Офлайн» у `Header`
**Загальна задача:** перший `useSyncExternalStore`. Джерело — браузер (`navigator.onLine`), а про зміни він повідомляє подіями `online` і `offline` на `window`. `Header` показує бейдж «Офлайн», коли мережі немає (теорія 6, 8).

**5.1. `src/hooks/useOnlineStatus.ts`:**
1. Функція `subscribe` **поза хуком**, на рівні модуля (чому — теорія 6.3), з параметром `onStoreChange: () => void`. Вона підписує `onStoreChange` на події `online` і `offline` у `window` і повертає функцію, яка відписує від обох.
2. Функція `getSnapshot` поза хуком, без параметрів: повертає `navigator.onLine`.
3. Експортована функція `useOnlineStatus(): boolean`: повертає `useSyncExternalStore(subscribe, getSnapshot)`.
4. У `hooks/index.ts` додай `export * from './useOnlineStatus'`.

**5.2. `src/components/Header.tsx`:**
1. Імпортуй `useOnlineStatus` з `'../hooks'`.
2. Першим рядком компонента створи константу `isOnline` = `useOnlineStatus()`.
3. Розмітка:
   1. `<h1>` і `<p>` підзаголовка обгорни в `<div>` з класом `app-header__text`. Умова показу підзаголовка як була.
   2. Після нього `<div>` з класом `app-header__status` і `role="status"`. Цей `div` рендериться **завжди**, навіть порожній: скрінрідер оголошує зміни лише в live-регіоні, який уже є в DOM (теорія 8.2).
   3. Усередині `<span>` з класом `app-header__offline`, текст «Офлайн». Показуй його **тільки якщо** `isOnline` дорівнює `false`.

**Верстка (готова, встав у `return`):**
```tsx
<header className="app-header">
  <div className="app-header__text">
    <h1 className="app-header__title">{/* title */}</h1>
    {/* показувати тільки якщо є subtitle (як було) */}
    <p className="app-header__subtitle">{/* subtitle */}</p>
  </div>
  <div className="app-header__status" role="status">
    {/* показувати тільки якщо мережі немає (isOnline = false) */}
    <span className="app-header__offline">Офлайн</span>
  </div>
</header>
```

**Що має вийти в браузері** (DevTools → Network → Offline):
```html
<header class="app-header">
  <div class="app-header__text">
    <h1 class="app-header__title">TaskFlow</h1>
    <p class="app-header__subtitle">Менеджер проєктів і задач</p>
  </div>
  <div class="app-header__status" role="status">
    <span class="app-header__offline">Офлайн</span>
  </div>
</header>
```
Коли мережа є, `<div class="app-header__status" role="status"></div>` порожній.

**Перевір:**
1. DevTools → Network → у списку throttling («No throttling») обери **Offline**: справа в шапці помаранчевий бейдж «Офлайн». У Console `navigator.onLine` дає `false`.
2. Поверни «No throttling»: бейдж зник.

**5.3. Експерименти (тимчасово):**

**а) Правила хуків** (теорія 1). У `Header` заміни рядок з `isOnline` на:
```tsx
const isOnline = subtitle ? useOnlineStatus() : true
```
Запусти `npm run lint`: дві помилки, `react-hooks/rules-of-hooks` і `react-x/rules-of-hooks`, з текстом «React Hook "useOnlineStatus" is called conditionally. React Hooks must be called in the exact same order in every component render». Поверни як було.

**б) Нестабільний знімок** (теорія 6.3). У `useOnlineStatus` тимчасово заміни рядок з `return` на два рядки:
```ts
const snapshot = useSyncExternalStore(subscribe, () => ({ isOnline: navigator.onLine }))
return snapshot.isOnline
```
Онови сторінку. Замість застосунку біла сторінка, а в консолі:
```
The result of getSnapshot should be cached to avoid an infinite loop
Uncaught Error: Maximum update depth exceeded. …
An error occurred in the <Header> component. …
```
Поки йде експеримент, `getSnapshot` не використовується, і TypeScript з ESLint скаржаться на невикористану функцію; Vite при цьому запускає сторінку. Поверни `return useSyncExternalStore(subscribe, getSnapshot)`: застосунок ожив. Відповідь «чому» знадобиться в питанні 5.

### Крок 6. `useLocalStorage<T>` у `src/hooks/useLocalStorage.ts`
**Загальна задача:** generic хук, схожий на `useState`, але значення живе в `localStorage` за ключем `key`, і всі підписники (компоненти цієї вкладки та інших вкладок) одразу бачать зміни. Повертає кортеж `[value, setValue]`; `setValue` приймає значення або функцію-оновлювач, як сеттер `useState` (теорія 3.1, 6, 7).

**6.1. Сигнатура.** Оголоси й експортуй функцію `useLocalStorage<T>`:

| Параметр | Тип | Що це |
|---|---|---|
| `key` | `string` | ключ у `localStorage` |
| `initialValue` | `T` | значення, якщо ключа немає або дані зламані |
| `isValid` | `(value: unknown) => value is T` | type guard для даних зі сховища |

Тип результату вкажи **явно**: `[T, (action: SetStateAction<T>) => void]` (теорія 3.1, чому явно). Імпорт: `import { type SetStateAction, useSyncExternalStore } from 'react'`.

**6.2. Дві допоміжні функції поза хуком** (на рівні модуля, неекспортовані):
1. `subscribe(onStoreChange: () => void)`: підписує `onStoreChange` на подію `storage` у `window` і повертає функцію відписки. Одна підписка на всі ключі: якщо змінився чужий ключ, React порівняє знімки й не перерендерить.
2. `parseStoredValue<T>(raw: string | null, fallback: T, isValid: (value: unknown) => value is T): T`, по кроках:
   1. якщо `raw` дорівнює `null`, поверни `fallback`;
   2. у блоці `try` розбери `raw` через `JSON.parse` у константу з явним типом `unknown`; якщо `isValid` для неї дає `true`, поверни її, інакше `fallback`;
   3. у `catch` (без параметра) поверни `fallback`.
   Це твій `loadTasks` з Дня 5, тільки generic.

**6.3. Тіло хука:**
1. Константа `raw` = `useSyncExternalStore` з двома аргументами: `subscribe` і інлайн-стрілка, яка повертає `localStorage.getItem(key)`. Знімок — рядок або `null`, тобто стабільний (теорія 7.3).
2. Константа `value` = `parseStoredValue(raw, initialValue, isValid)`: обчислюється під час рендеру.
3. Функція `setValue` з параметром `action: SetStateAction<T>`. Тіло по кроках:
   1. константа `current` = `parseStoredValue(localStorage.getItem(key), initialValue, isValid)`, тобто найсвіжіше значення **зі сховища**, а не `value` з рендеру. Інакше «Додати 3 демо-задачі» знову додасть одну (теорія 7.4);
   2. константа `next`: якщо `action instanceof Function`, то `action(current)`, інакше `action`. Саме `instanceof`, а не `typeof … === 'function'`: інакше TS2349 (теорія 7.4);
   3. запиши `JSON.stringify(next)` у `localStorage` за ключем `key`;
   4. повідом свою вкладку: `window.dispatchEvent(new StorageEvent('storage', { key }))` (теорія 7.2).
4. Поверни `[value, setValue]`.

**6.4.** У `hooks/index.ts` додай `export * from './useLocalStorage'`.

**Перевір:** `npx tsc -b` і `npm run lint` чисті. Хук ще ніхто не використовує.

### Крок 7. `App`: задачі в `useLocalStorage`, зміни через `tasksReducer`
**Загальна задача:** `localStorage` стає єдиним джерелом правди для задач. Замість `useReducer` і ефекту запису — `useLocalStorage`, а `dispatch` тепер твоя власна функція: вона передає reducer найсвіжіші задачі й дію та записує результат. Обробники з кроку 4 **не змінюються взагалі**: вони не знають, де живуть задачі (теорія 4.7).

**7.1. `src/utils/task.ts`:** додай і експортуй `isTaskList(value: unknown): value is Task[]`. Повертає `true`, якщо `value` — масив і **кожен** елемент проходить `isTask`. Логіка з `loadTasks`.

**7.2. `src/App.tsx`:**
1. Над компонентом створи константу `TASKS_STORAGE_KEY` зі значенням `'taskflow:tasks'`. Ключ той самий, що на Дні 5, тож збережені задачі нікуди не подінуться.
2. Рядок з `useReducer(…)` заміни на виклик `useLocalStorage` з трьома аргументами: `TASKS_STORAGE_KEY`, `mockTasks`, `isTaskList`. Результат деструктуризуй як `[tasks, setTasks]`. `T` виведеться сам: `Task[]`.
3. Одразу після цього рядка створи функцію `dispatch` з параметром `action: TaskAction`. Тіло — виклик `setTasks` з функцією-оновлювачем: параметр `current`, результат `tasksReducer(current, action)`.
4. Видали ефект зі `saveTasks(tasks)`.
5. Імпорти:
   - з `'react'` прибери `useReducer` і `useEffect`;
   - у `'./hooks'` додай `useLocalStorage`;
   - імпорт reducer зміни на `import { tasksReducer, type TaskAction } from './reducers/tasksReducer'`;
   - з `'./utils'` прибери `loadTasks` і `saveTasks`, додай `isTaskList` (`getNextId` лишається для `handleCreate`);
   - поверни `mockTasks` в імпорт з `'./data'`.
6. Більше нічого в `App` не змінюється: обробники, `handleCreate` з `flushSync` і прокруткою, модалки.

**7.3. Видали `src/utils/tasksStorage.ts`** і рядок `export * from './tasksStorage'` у `src/utils/index.ts`.

Чому `handleCreate` з `flushSync` і далі прокручує до нової задачі: `setValue` синхронно пише в сховище й надсилає подію, `useSyncExternalStore` планує синхронний ре-рендер, а `flushSync` комітить його до виклику `scrollToTask`.

**7.4. Перевір:**
1. **Одна вкладка:** усе з кроку 4.4 (п. 1), зокрема «Додати 3 демо-задачі» дає **рівно +3**, а після додавання через модалку сторінка прокручується до нової задачі. F5: задачі на місці.
2. **Дві вкладки.** Відкрий `http://localhost:5173` у двох вкладках (зручно двома вікнами поруч).

| Дія у вкладці A | Що у вкладці B (без F5) |
|---|---|
| клік по чекбоксу задачі «Прочитати про props» | задача позначена, статистика оновилась |
| «Додати 3 демо-задачі» | +3 задачі |
| «+ Нова задача (N)», «Синхронізація», Enter | нова задача в кінці списку |
| «Редагувати» задачу 1 → назва «Налаштувати проєкт (A)» → «Зберегти» | назва змінилась |
| «Скинути до початкових» | 5 мокових задач |

3. **Видалення під час редагування.** У вкладці B відкрий «Редагувати» задачу 5 («Додати компонент Card»). У вкладці A видали задачу 5. У B модалка закрилась сама. Клікни в B по порожньому місцю й натисни N: відкривається «Нова задача» (перевірка `editingTask` з кроку 1).
4. **Зламані дані.** DevTools → Application → Local Storage → `taskflow:tasks`: зміни значення на `oops` і натисни F5. Застосунок не падає й показує 5 мокових задач: дані не пройшли `isTaskList`, тому взято `initialValue`. У сховищі `oops` лишиться до першої зміни задач; це нормально, бо застосунок показує запасне значення.

### Крок 8. Перевірка
`npm run dev`, свіжа сторінка.
1. **Нічого не зламалось:** CRUD, фільтри, «Додати 3 демо-задачі» (рівно 3), редагування з навігацією й кнопкою статусу, шаблони (усі категорії, гонка «Фронтенд» → «Бекенд»), клавіатура (N, Escape, повернення фокусу), прокрутка до нової задачі.
2. **Нове:** бейдж «Офлайн»; синхронізація двох вкладок; видалення в іншій вкладці закриває модалку редагування.
3. **Компоненти тонкі:** у `App`, `TaskTemplates` і `Header` немає жодного `useEffect`; в `App` немає `localStorage` і жодного `setTasks`, крім виклику в `dispatch`; у `TaskTemplates` немає `AbortController`.
4. **Нічого тимчасового:** немає `'archived'`, другого `TaskTemplates`, умовного хука, знімка `{ isOnline }`, жодного `console.log`.
5. **Інструменти:** `npx tsc -b` і `npm run lint` без помилок і попереджень; панель Problems порожня; у консолі браузера немає помилок і попереджень.

## Готово, коли
Компоненти «тонкі», вся логіка живе в хуках і reducer, а зміна в одній вкладці з'являється в іншій.

## Критерії для перевірки коду
- `npx tsc -b` і `npm run lint` без помилок і попереджень. `eslint-disable-next-line` рівно два, обидва для `react-dom/no-flush-sync` з Дня 6; жодного для правил `react-hooks`.
- **Ефекти лише в хуках:** `useHotkey` і `useFetch`. У компонентах (`App`, `TaskTemplates`, `Header`) немає `useEffect`.
- Хуки названі з `use`, викликаються лише на верхньому рівні (жодних умов, циклів, викликів після раннього `return`); лежать у `src/hooks/`, експортуються іменовано і через barrel.
- `useHotkey`: колбек через `useEffectEvent`, ефект з `[]`, слухач знімається в cleanup тією самою функцією. Перевірка модалки (`editingTask !== null`) і `e.preventDefault()` — в `App`, після всіх перевірок.
- `useFetch`: generic `T`; експортований discriminated union `FetchState<T>`; `fetcher` через `useEffectEvent` і не в залежностях; залежності `[key]`; `AbortController`, перевірка `aborted` і в `.then`, і в `.catch`, `abort()` у cleanup; жодного синхронного `setState` в тілі ефекту; `loading` обчислюється порівнянням `result?.key` з `key`.
- `TaskTemplates`: без власного ефекту, `TemplatesState` і `handleSelectCategory`; `useFetch(category, (signal) => fetchTemplates(category, signal))`.
- `tasksReducer`: чистий (без мутацій, побічних ефектів, `Date.now()` чи `Math.random()`); `TaskAction` — union з літеральним `type`; `case` для кожної дії; `default` з `never` і `throw`; для `added` id через `getNextId(tasks)`.
- `useOnlineStatus`, `useLocalStorage`: `subscribe` (і `getSnapshot` в `useOnlineStatus`) поза хуком; знімок — примітив (`boolean`, `string | null`); розбір JSON під час рендеру; дані зі сховища перевіряються type guard, без `as`.
- `useLocalStorage`: явний тип кортежу; `SetStateAction<T>` імпортовано як тип; `instanceof Function`; оновлювач отримує значення зі сховища, а не з рендеру; після запису надсилається `StorageEvent`.
- `App`: `useLocalStorage(TASKS_STORAGE_KEY, mockTasks, isTaskList)`; `dispatch` = `setTasks((current) => tasksReducer(current, action))`; тіло кожного обробника змін задач — один `dispatch`; `tasksStorage.ts` видалено.
- `Header`: контейнер `role="status"` завжди в DOM, бейдж умовний.
- Загальне: без `any`, `!`, `as`; типи через `import type` / `type` в імпорті; union через `type`, форми об'єктів через `interface`; інлайн-обробники з фігурними дужками.

## Питання
**Блок А (по теорії, відповідай письмово разом з результатами експериментів):**
1. Які два правила хуків, і чому React вимагає однаковий порядок викликів на кожному рендері (як React зберігає дані хуків)? Що сказав лінтер в експерименті 5.3 «а»? Чому у Vue 2 `data`, `computed` і `watch` можна оголошувати в будь-якому порядку?
2. Що таке власний хук і чим він відрізняється від функції-утиліти (чому `getNextId` — не хук, а `useHotkey` — хук)? Що ти побачив в експерименті 2.6 з двома `TaskTemplates`, і як це пояснює фразу «хуки ділять логіку, а не стан»? Чому тоді `useLocalStorage` з тим самим ключем у двох компонентах (і у двох вкладках) показує однакові дані? Назви дві переваги хуків над mixins.
3. Чому `useLocalStorage` повертає кортеж, `useFetch` — об'єкт-union, `useOnlineStatus` — одне значення, а `useHotkey` — нічого? Навіщо в `useHotkey` і `useFetch` функцію-параметр загортати в `useEffectEvent`, і що сталося б, якби натомість додати `fetcher` у залежності ефекту (`TaskTemplates` передає інлайн-стрілку)? Як `useFetch` визначає `loading` без `setState` в ефекті?
4. Що таке reducer і чому він має бути чистим? Чим `useReducer` відрізняється від `useState` і коли його обирати? Що ти побачив у консолі з `console.log` у reducer (крок 4.4) і чому задач при цьому не стало вдвічі більше? Як union `TaskAction` робить `{ type: 'toggled' }` без `id` помилкою, і що показав TypeScript, коли ти додав `'archived'` без `case`?
5. Що роблять `subscribe` і `getSnapshot` у `useSyncExternalStore`? Чому `subscribe` оголошено поза хуком? Що сталося в експерименті 5.3 «б» і чому? Чому в `useLocalStorage` знімок — рядок, а не розпарсений масив?
6. Коли браузер надсилає подію `storage`, і чому вкладка, яка записала значення, її не отримує? Як `useLocalStorage` повідомляє власну вкладку? Чому оновлювач у `setValue` бере значення зі сховища, а не `value` з рендеру? І чому той самий `tasksReducer` без жодної зміни працював і з `useReducer` (крок 4), і з `localStorage` (крок 7)?

**Блок Б (подумати; відповіді на Дні 8):**
7. Зараз `App` передає `tasks`, `onToggle`, `onDelete` і `onEdit` через `TaskList` до `TaskCard`, хоча самому `TaskList` обробники не потрібні (prop drilling). У Vue 2 для цього є `provide/inject`. Як у React дати `tasks` і `dispatch` будь-якому нащадку без проміжних props? І чим оновлення споживачів у React відрізнятиметься від реактивного `inject` у Vue? *(День 8: Context, патерн reducer + context)*
8. Якщо покласти в один контекст об'єкт `{ tasks, dispatch }`, кожна зміна задач ре-рендерить **усіх** споживачів, навіть кнопку, якій потрібен лише `dispatch`. Як це розв'язати? І що має статися, коли компонент викликає хук `useTasks()` поза провайдером: тихо отримати `undefined` чи щось інше? *(День 8: окремі контексти для стану і `dispatch`; `createContext<T | null>(null)` і власний хук, що кидає помилку поза провайдером)*
