# React + TypeScript: 21 день React + 9 днів екосистеми

**Формат:** 30 днів, приблизно 3–5 годин на день (день 11 подовжений: 5–6 годин).
- **Частина 1. React (дні 1–21):** тільки React і бібліотеки, які існують саме навколо React: модель рендеру, стан, ефекти, refs, хуки, Context, продуктивність, патерни компонентів, React Router, форми (React 19 Actions, React Hook Form), серверний стан (TanStack Query), клієнтський стан (Zustand, Redux Toolkit), Suspense, Error Boundaries і concurrent rendering.
- **Частина 2. Екосистема (дні 22–30):** те, що використовується разом з React, але React не є: Express API і Axios углиб, GraphQL і Apollo, справжня авторизація з JWT, дизайн-система углиб, анімації та drag-and-drop, тестування, продакшн.

**UI-бібліотека.** Дні 1–10 пишуться на власних компонентах і звичайному CSS, щоб ви руками зробили портали, фокус, compound components і generic-компоненти. У день 11 проєкт переходить на **Tailwind + shadcn/ui**, і далі весь UI будується на них. Готові Tailwind-класи для кожного завдання дає Claude у специфікації, а `@import "tailwindcss"` і змінні теми shadcn додаються в `src/styles/global.css`.

**Підсумок:** один повноцінний застосунок **TaskFlow**: менеджер проєктів і задач з канбан-дошкою, авторизацією, ролями та UI-бібліотекою. Кожен день додає до нього нову частину.

**Звідки дані:**
- дні 1–14: локальні моки в коді;
- дні 15–21: фейковий REST API через `json-server` (запускається однією командою з файлу `db.json`), щоб вивчати серверний стан без написання бекенду;
- з дня 22: власний Express-сервер замість `json-server`. Основні дані (проєкти, задачі, авторизація) йдуть через **REST + Axios**, а коментарі та стрічка активності — через **GraphQL + Apollo**.

Кожна тема частини 1 спирається на офіційну документацію: [react.dev/learn](https://react.dev/learn) і [react.dev/reference](https://react.dev/reference/react).

Кожен день має однакову структуру:
1. **Теорія**: що вивчаємо.
2. **Vue 2 → React**: паралелі.
3. **Завдання в TaskFlow**: що додати в проєкт.
4. **Готово, коли**: критерій завершення.

---

## Правила коду (ESLint + TypeScript)

Канон для всього курсу задають конфіги проєкту, а не звичка: `taskflow/eslint.config.js` і `taskflow/tsconfig.app.json`. Завдання, приклади в теорії й code review мають їм відповідати.

- **ESLint-пресети:** `typescript-eslint` `strictTypeChecked` + `stylisticTypeChecked`, `eslint-plugin-react-x` (`recommended-type-checked`), `eslint-plugin-react-dom`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`.
- **Ключові правила, що впливають на стиль:**
  - `@typescript-eslint/consistent-type-definitions`: форма об'єкта (props, сутності) через `interface`; union, примітиви, похідні типи через `type`;
  - `@typescript-eslint/no-non-null-assertion`: без `!`, натомість явна перевірка на `null`;
  - `@typescript-eslint/no-unused-vars`, `no-explicit-any`, `no-floating-promises`, `prefer-nullish-coalescing` (`??` замість `||` для значень за замовчуванням);
  - `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`.
- **TypeScript:** `verbatimModuleSyntax` → типи тільки через `import type`; `noUnusedLocals`, `noUnusedParameters`.
- **Перевірка перед здачею дня:** `npx tsc -b; npm run lint` без помилок, панель Problems у VS Code порожня.

---

## Шпаргалка: Vue 2 → React

| Vue 2 | React | Коментар |
|---|---|---|
| `.vue` SFC (template/script/style) | `.tsx`-компонент (функція, що повертає JSX) | шаблону немає, JSX — це JavaScript |
| `{{ value }}` | `{value}` | |
| `:prop="x"` / `v-bind` | `prop={x}` | |
| `$attrs` / `inheritAttrs` | `...rest` + тип `ComponentProps<'button'>` | нативні атрибути прокидаються явно |
| `@click="fn"` | `onClick={fn}` | camelCase, передаємо функцію, а не виклик |
| `@click.stop` / `.prevent` | `e.stopPropagation()` / `e.preventDefault()` | модифікаторів немає |
| `v-if` / `v-else` | `{cond && <A/>}` / `{cond ? <A/> : <B/>}` | пастка: `{0 && <A/>}` рендерить `0` |
| `v-show` | `style` / `className` / атрибут `hidden` | |
| `v-for` + `:key` | `items.map(i => <Item key={i.id} />)` | |
| `:key` на компоненті, щоб пересоздати його | `key` на компоненті, щоб скинути стан | однакова ідея, у React використовується частіше |
| `v-model` | `value` + `onChange` (керований інпут) | двостороннього зв'язування немає |
| `data()` | `useState` | стан незмінний, оновлення тільки через setter |
| `this.count++` (значення змінюється одразу) | `setCount(c => c + 1)` | стан — це знімок, нове значення буде лише в наступному рендері |
| `computed` | звичайне обчислення в тілі компонента / `useMemo` | |
| `watch` | `useEffect` з залежностями (часто він зовсім не потрібен) | головна пастка Vue-розробника |
| `mounted` | `useEffect(() => {...}, [])` | |
| `beforeDestroy` | функція очищення, яку повертає `useEffect` | |
| `this.$nextTick` | прямого аналога немає: `flushSync` / `useLayoutEffect` | |
| `this.$refs.input` | `useRef` + `ref={inputRef}` | |
| `this.$refs.child.open()` | `useImperativeHandle` | імперативний API компонента — виняток, а не норма |
| `props` + `$emit` | props + callback-props (`onSave`) | |
| `slot` / named slots | `children` / props з JSX | |
| scoped slots | render props (`renderItem={(item) => ...}`) | |
| `provide` / `inject` | Context (`createContext` + `useContext`) | |
| mixins | custom hooks | хуки явні, без конфліктів імен |
| `Vue.observable` | `useSyncExternalStore` / Zustand | |
| `<keep-alive>` | `<Activity>` (React 19.2) | |
| `<transition>` | вбудованого аналога немає: CSS або Motion | |
| `vue-meta` | `<title>` / `<meta>` прямо в компоненті (React 19) | |
| VeeValidate / Vuelidate | React 19 Actions або **React Hook Form** + Zod | |
| axios у Vuex actions / `this.$http` | axios-клієнт + TanStack Query | Axios той самий, змінюється тільки те, де живуть дані |
| vue-apollo (`apollo: {...}`, `$apollo.mutate`) | Apollo Client (`useQuery`, `useMutation`) | той самий Apollo, тільки через хуки |
| Vuex (state / getters / mutations / actions) | Redux Toolkit (state / selectors / reducers / thunks) | |
| Pinia (найближча аналогія) | **Zustand** | |
| Vue Router `beforeEach` | `ProtectedRoute` / `loader` з `redirect` | |
| `<router-link>` / `<router-view>` | `<Link>` / `<Outlet>` | |
| `this.$route` / `this.$router` | `useParams`, `useLocation` / `useNavigate` | |
| `errorCaptured` | Error Boundary | |
| `portal-vue` (у Vue 3 — `Teleport`) | `createPortal` | |
| Vue Test Utils | React Testing Library | |
| Vuetify / Element UI | shadcn/ui (або MUI) | |

**Про Pinia.** Pinia існує тільки для Vue. У React найпопулярніші такі варіанти:
- **Zustand**: простий і найближчий за відчуттям до Pinia.
- **Redux Toolkit**: стандарт у великих комерційних проєктах, за ідеєю близький до Vuex.
- **TanStack Query** (для REST) і **Apollo Client** (для GraphQL): окремі інструменти для *серверного* стану.

**Про форми.** У 2026 році:
- **React 19 Actions** (`<form action>`, `useActionState`, `useFormStatus`) — вбудований механізм React, якого вистачає для простих форм.
- **React Hook Form** — фактичний стандарт для складних форм: найпопулярніший і найшвидший завдяки некерованим полям, дуже добре працює з Zod і shadcn/ui.
- **Formik** — історично популярний і досі трапляється в старих комерційних проєктах, але майже не розвивається. Для нових проєктів його не обирають.
- **TanStack Form** — новіша бібліотека з найсильнішою типізацією, вартий уваги.

---

# Частина 1. React (дні 1–21)

## Блок 1. Основи і модель рендеру (дні 1–4)

### День 1. Старт, JSX, компоненти, props, TypeScript
- **Теорія:** `npm create vite@latest taskflow -- --template react-ts`; структура проєкту; правила JSX (один корінь, `Fragment` / `<>`, вирази в `{}`); компоненти як функції; props і їхня типізація (`interface Props {...}`); `children` і тип `ReactNode`; React DevTools.
- **Vue 2 → React:** SFC → `.tsx`; `props: { title: String }` → TS-тип props; `{{ }}` → `{}`; `class` → `className`.
- **Завдання:** створити проєкт `taskflow` у папці `react-21-days`. Зробити статичну верстку `Header`, `TaskCard`, `TaskList` з моковим масивом задач і описати тип `Task`.
- **Готово, коли:** список задач рендериться з масиву, props типізовані, у консолі немає помилок.

### День 2. Стан як знімок, події, списки
- **Теорія:**
  - `useState`; **стан як знімок** (state as a snapshot): чому після `setX` змінна `x` у тому ж обробнику стара;
  - **батчинг** оновлень і функція-оновлювач `setX(prev => ...)` (react.dev: *Queueing a Series of State Updates*);
  - незмінність: оновлення об'єктів і масивів у стані (spread, `map`, `filter`, без `push` і `splice`);
  - події та їхня типізація (`React.ChangeEvent<HTMLInputElement>`, `React.SubmitEvent<HTMLFormElement>`; `FormEvent` у `@types/react` 19.3 deprecated), спливання, `stopPropagation` / `preventDefault`;
  - умовний рендер і пастка `{count && ...}`; `map` + `key` (чому індекс як ключ ламає стан); керовані інпути.
- **Vue 2 → React:** `data` → `useState`; `this.x = y` → `setX(y)`; `@click.stop` → `e.stopPropagation()`; `v-if`, `v-for`, `v-model` (див. шпаргалку).
- **Завдання:** форма додавання задачі, перемикання статусу «виконано», видалення, фільтр «всі / активні / виконані». Кнопка «Додати 3 демо-задачі», яка викликає оновлення стану тричі поспіль і має додати рівно три задачі.
- **Готово, коли:** весь CRUD працює в пам'яті, стан ніде не мутується напряму, і ви можете пояснити, чому `setCount(count + 1)` тричі поспіль дає +1.

### День 3. Композиція і дерево стану
- **Теорія:**
  - односпрямований потік даних; підйом стану (lifting state up); єдине джерело правди; callback-props;
  - `children` і props з JSX як аналог слотів; прокидання props (prop drilling) як проблема;
  - керовані й некеровані компоненти як API компонента (`value` + `onChange` проти `defaultValue`);
  - **збереження і скидання стану** (react.dev: *Preserving and Resetting State*): стан прив'язаний до позиції в дереві, а не до змінної; `key` для скидання стану.
- **Vue 2 → React:** `$emit('save')` → `onSave()`; slots → `children`; `.sync` → `value` + `onChange`; `:key` для пересоздання компонента → `key`.
- **Завдання:** розбити на `TaskForm`, `TaskItem`, `TaskFilters`, універсальні `Modal` (через `children`) і `Button`. Редагування задачі в модальному вікні: при перемиканні на іншу задачу форма скидається через `key={task.id}`, без жодного ефекту.
- **Готово, коли:** редагування працює, компоненти перевикористовуються, і ви можете пояснити, чому форма скидається.

### День 4. Як React рендерить: під капотом
- **Теорія:**
  - цикл trigger → render → commit (react.dev: *Render and Commit*); компонент як функція від props і стану;
  - reconciliation: той самий тип на тій самій позиції зберігає стан, інший тип — розмонтовує; чому не можна оголошувати компонент усередині іншого компонента;
  - **чистота рендеру** (react.dev: *Keeping Components Pure*): що можна і що не можна робити під час рендеру; навіщо StrictMode рендерить двічі;
  - коли компонент ре-рендериться (зміна стану, ре-рендер батька, зміна контексту) і чому «змінились props» — не окрема причина;
  - структура стану (react.dev: *Choosing the State Structure*): без надлишкового і дубльованого стану, `selectedId` замість копії об'єкта, похідні дані обчислюються;
  - React DevTools: дерево компонентів, «Highlight updates».
- **Vue 2 → React:** Vue відстежує залежності і оновлює точково, а React заново викликає функцію компонента; шаблон Vue компілюється один раз, функція React викликається на кожен рендер; `computed` → обчислення в тілі компонента.
- **Завдання:** провести рефакторинг стану TaskFlow за правилами *Choosing the State Structure*: замінити збережений об'єкт вибраної задачі на `selectedTaskId`, а статистику (всього, виконано, відсоток) обчислювати під час рендеру. Експеримент: оголосити компонент усередині іншого, побачити, як інпут втрачає фокус, і виправити.
- **Готово, коли:** у стані немає даних, які можна обчислити, і для кожного ре-рендера у DevTools ви можете назвати причину.

---

## Блок 2. Ефекти, refs і хуки (дні 5–7)

### День 5. Ефекти: синхронізація із зовнішніми системами
- **Теорія:**
  - ефект — це синхронізація із зовнішньою системою, а не «хук життєвого циклу» (react.dev: *Synchronizing with Effects*, *Lifecycle of Reactive Effects*);
  - масив залежностей; функція очищення; чому StrictMode робить mount → unmount → mount;
  - race conditions при завантаженні даних: прапорець `ignore` і `AbortController`;
  - **коли ефект НЕ потрібен** (react.dev: *You Might Not Need an Effect*): похідні дані, скидання стану через `key`, логіка подій в обробниках, ланцюжки ефектів;
  - `useEffectEvent` (React 19.2): нереактивна логіка всередині ефекту; чесне прибирання залежностей без `eslint-disable`;
  - `useLayoutEffect` оглядово: вимірювання DOM до відмальовування.
- **Vue 2 → React:** `mounted`, `watch`, `beforeDestroy` → `useEffect`; `watch` з `immediate` → найчастіше обчислення або обробник події; `computed` → обчислення під час рендеру.
- **Завдання:** зберігати задачі в `localStorage`; завантаження задач з мокового JSON через `fetch` зі станами loading/error і захистом від race condition; глобальна гаряча клавіша `N` відкриває форму нової задачі (слухач на `window` з очищенням, актуальний стан читається через `useEffectEvent`).
- **Готово, коли:** дані переживають перезавантаження сторінки, жодне `eslint-disable` не вимикає правило `react-hooks`, немає ефектів, які можна замінити обчисленням.

### День 6. Refs і робота з DOM
- **Теорія:**
  - `useRef` як змінна, що не викликає ре-рендер, і як посилання на DOM; ref проти стану (react.dev: *Referencing Values with Refs*, *Manipulating the DOM with Refs*);
  - React 19: `ref` — звичайний prop, `forwardRef` більше не потрібен (але трапляється в старому коді);
  - callback refs і їхня функція очищення (React 19);
  - `useImperativeHandle`: обмежений імперативний API компонента;
  - `createPortal`; керування фокусом; `useId` для зв'язки `label` ↔ `input` і ARIA-атрибутів;
  - `flushSync`: синхронно оновити DOM перед прокруткою.
- **Vue 2 → React:** `this.$refs` → `useRef`; `this.$refs.child.open()` → `useImperativeHandle`; `portal-vue` → `createPortal`; `$nextTick` + scroll → `flushSync`.
- **Завдання:** `Modal` рендериться через портал у `document.body`, закривається по `Escape` і повертає фокус на кнопку, яка його відкрила; компонент `Input` приймає `ref` у стилі React 19; `TaskForm` надає метод `focusTitle()` через `useImperativeHandle`; після додавання задачі список прокручується до неї; усі `label` у формах зв'язані з полями через `useId`.
- **Готово, коли:** модалкою можна повністю керувати з клавіатури, і ви можете пояснити, коли ref доречний, а коли потрібен стан.

### День 7. Custom hooks, useReducer і зовнішні сховища
- **Теорія:**
  - правила хуків і чому вони існують (порядок викликів); власні хуки ділять логіку, а не стан (react.dev: *Reusing Logic with Custom Hooks*); дизайн API хука (кортеж чи об'єкт);
  - `useReducer` для складного стану; типізація actions як discriminated union; перевірка вичерпності через `never`;
  - `useSyncExternalStore`: підписка на зовнішнє джерело (`subscribe`, `getSnapshot`), чому snapshot має бути стабільним. Саме на ньому побудовані Zustand і Redux.
- **Vue 2 → React:** mixins → custom hooks; Vuex-мутації → reducer (локально); `Vue.observable` → `useSyncExternalStore`.
- **Завдання:** `useLocalStorage<T>` (синхронізується між вкладками через подію `storage` і `useSyncExternalStore`), `useFetch<T>`, `useOnlineStatus` (індикатор «Офлайн» у `Header`); перенести логіку задач у `tasksReducer`.
- **Готово, коли:** компоненти «тонкі», вся логіка живе в хуках і reducer, а зміна в одній вкладці з'являється в іншій.

---

## Блок 3. Масштабування компонентів (дні 8–10)

### День 8. Context
- **Теорія:** Context API; у React 19 `<Context>` сам є провайдером; типізація контексту (`createContext<T | null>(null)` + власний хук, який кидає помилку поза провайдером); розділення контекстів стану і `dispatch`; патерн reducer + context (react.dev: *Scaling Up with Reducer and Context*); коли Context не потрібен і достатньо композиції через `children`.
- **Vue 2 → React:** `provide/inject` → Context; у Vue inject реактивний точково, а в React зміна значення контексту ре-рендерить усіх споживачів.
- **Завдання:** `ThemeContext` (світла/темна тема); `TasksContext` з окремими контекстами для стану і `dispatch` та хуками `useTasks()` і `useTasksDispatch()`; прибрати prop drilling зі списку задач.
- **Готово, коли:** жоден компонент не отримує props лише для того, щоб передати їх далі, а хуки контексту падають зрозумілою помилкою поза провайдером.

### День 9. Продуктивність
- **Теорія:**
  - повтор моделі ре-рендерів з дня 4 на практиці; дешеві оптимізації без мемоізації: опустити стан нижче, передати важкий вміст через `children`;
  - `memo`, `useMemo`, `useCallback`: коли вони справді потрібні, а коли шкодять;
  - React Compiler: що він робить автоматично, як увімкнути у Vite, що означають правила `eslint-plugin-react-hooks` для компілятора;
  - Profiler у React DevTools і Performance Tracks у Chrome DevTools (React 19.2);
  - віртуалізація довгих списків (TanStack Virtual).
- **Vue 2 → React:** у Vue точкова реактивність дає оптимізацію «безкоштовно», у React її треба розуміти або довірити компілятору.
- **Завдання:** згенерувати 5000 задач, виміряти в Profiler, прибрати зайві ре-рендери спершу без мемоізації, потім з нею; віртуалізувати список; увімкнути React Compiler і порівняти профілі до і після.
- **Готово, коли:** список з 5000 задач прокручується плавно, і для кожної оптимізації ви можете показати вимір до і після.

### День 10. Патерни компонентів і просунутий TypeScript
- **Теорія:**
  - compound components (`<Tabs>` + `<Tabs.Tab>` через внутрішній Context): так влаштовані shadcn/ui і Radix;
  - render props; headless-компоненти і хуки; HOC оглядово, щоб читати legacy (`withAuth(Component)`);
  - компонент, який підтримує і керований, і некерований режим;
  - TypeScript для React: generic-компоненти (`<T,>` у `.tsx`), `ComponentProps<'button'>` / `ComponentPropsWithoutRef`, розширення нативних props і `...rest`, props як discriminated union (різні props для різних `variant`), `ReactNode` / `ReactElement` / `JSX.Element`; polymorphic-проп `as` оглядово.
- **Vue 2 → React:** scoped slots → render props; `$attrs` → `...rest`; mixins → хуки або (у legacy) HOC; generic-компонентів у Vue 2 немає, тому прямої аналогії тут немає.
- **Завдання:** compound-компонент `Tabs` (`Tabs`, `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`) для сторінки задачі (вкладки «Деталі», «Підзадачі», «Коментарі»); generic `Select<T>` з `getLabel` і `getValue`; `DataList<T>` з `renderItem` і `renderEmpty`; `Button`, який розширює `ComponentProps<'button'>` і має `variant`.
- **Готово, коли:** у компонентах немає `any`, тип `T` виводиться автоматично, а `Tabs` працює і як керований, і як некерований.

---

## Блок 4. Маршрутизація і форми (дні 11–14)

### День 11. Перехід на shadcn/ui і React Router: основи (подовжений день)
- **Теорія. Частина A: UI-бібліотека.**
  - Tailwind CSS v4 у Vite (`@tailwindcss/vite`) і чим утилітарні класи відрізняються від CSS-файлів компонентів;
  - shadcn/ui: CLI копіює вихідний код компонентів у `src/components/ui`, тож бібліотека — це ваш код, а не залежність; основа компонентів (Radix, Base UI або React Aria) і прапорець `--base`;
  - розбір коду `dialog.tsx`, `tabs.tsx` і `button.tsx`: де тут портал, керування фокусом, compound components, `ref` як prop, `...rest` і варіанти (`cva`), утиліта `cn()`;
  - що лишається вашим: бізнес-компоненти (`TaskCard`, `TaskList`) будуються поверх примітивів shadcn.
- **Теорія. Частина B: React Router.** `createBrowserRouter`; вкладені маршрути й layouts, `Outlet`, `Link` / `NavLink`, параметри, `useSearchParams`, `useNavigate`, lazy-маршрути, сторінка 404; document metadata React 19: `<title>` і `<meta>` прямо в компоненті.
- **Vue 2 → React:** Vuetify / Element UI (бібліотека як залежність) → shadcn/ui (компоненти належать вам); `routes` / `children` / `router-view` / `$route.params` / `$router.push` → `createBrowserRouter` / `Outlet` / `useParams` / `useNavigate`; `vue-meta` → `<title>` у компоненті.
- **Завдання. Частина A:**
  - встановити Tailwind і shadcn/ui за офіційним гайдом для Vite; `@import "tailwindcss"` і змінні теми додати в `src/styles/global.css`;
  - порівняти свої `Modal`, `Tabs`, `Select` і `Button` з версіями shadcn і записати в нотатки 3 відмінності для кожного;
  - замінити власні компоненти на shadcn: `Button`, `Input`, `Card`, `Modal` → `Dialog`, `Tabs`, `Select`; перевести `Header`, `TaskCard`, `TaskList` на Tailwind-класи і видалити їхні CSS-файли;
  - перемикач теми з `ThemeContext` (день 8) керує темною темою shadcn.
- **Завдання. Частина B:** сторінки `Dashboard`, `Projects`, `Project/:id`, `Task/:id`, `NotFound`; спільний layout із сайдбаром на компонентах shadcn; фільтри синхронізуються з URL; на кожній сторінці свій заголовок вкладки, наприклад «Задача: {назва} — TaskFlow».
- **Готово, коли:** у проєкті не лишилось власних CSS-компонентів, ви можете показати в коді shadcn портал і compound-патерн, навігація працює, фільтри зберігаються в URL, сторінки завантажуються ліниво, а заголовок вкладки змінюється.

### День 12. React Router: дані, помилки, захищені маршрути
- **Теорія:** loaders і actions; `redirect`; `useNavigation` для індикатора переходу; `useFetcher` для дій без навігації; `errorElement` і `useRouteError`; захищені маршрути і редірект на сторінку, з якої прийшли; ролі та права; приховування UI за правами. Авторизація поки фейкова (Context з вибором користувача), справжня з JWT буде в дні 25.
- **Vue 2 → React:** `router.beforeEach` і `meta: { requiresAuth }` → `ProtectedRoute` / `loader` + `redirect`; `v-if="can('edit')"` → `<Can permission="edit">` або `useCan()`.
- **Завдання:** `AuthContext` з фейковим входом (вибір ролі `admin` або `member`); `ProtectedRoute`; після входу повернення на початкову сторінку; тільки admin бачить кнопку видалення проєкту; глобальний індикатор переходу між сторінками; сторінка помилки маршруту.
- **Готово, коли:** у захищений маршрут не можна потрапити навіть прямим URL, а UI ховає дії, на які немає прав.

### День 13. Форми в React 19: Actions
- **Теорія:** керовані проти некерованих полів (повтор з дня 3 на формах); `<form action={fn}>` і `FormData`; `useActionState` (стан результату й помилок дії); `useFormStatus` (стан відправки в дочірній кнопці); `useOptimistic`; ручна валідація і коли її вже замало.
- **Vue 2 → React:** `@submit.prevent` + `v-model` на кожному полі → `action` + `FormData` без стану на кожне поле; прямого аналога Actions у Vue 2 немає.
- **Завдання:** швидке додавання задачі в `Header` через `useActionState` з показом помилки валідації; кнопка `SubmitButton` показує «Збереження…» через `useFormStatus`; нова задача з'являється одразу через `useOptimistic` (дія штучно затримана на 1 секунду).
- **Готово, коли:** форма працює без жодного `useState` для полів, і ви можете пояснити, що робить кожен із трьох хуків.

### День 14. Складні форми: React Hook Form + Zod
- **Теорія:**
  - React Hook Form: `useForm`, `register`, `handleSubmit`, `formState` (`errors`, `isDirty`, `isSubmitting`), `Controller` для сторонніх і власних компонентів (ваш `Select<T>`), `useWatch`, `reset`, `useFieldArray`, `setError`;
  - Zod: схема як єдине джерело правди, `zodResolver`, `z.infer` для типів;
  - багатокрокова форма (wizard);
  - компонент `Form` від shadcn поверх React Hook Form: `FormField`, `FormItem`, `FormMessage` і як вони отримують помилки з `formState`;
  - Formik оглядово (`useFormik`, Yup): як читати legacy-код і чим він гірший для нових проєктів (керовані поля → більше ре-рендерів); TanStack Form одним абзацом.
- **Vue 2 → React:** VeeValidate `<ValidationObserver>` / `<ValidationProvider>` → `useForm` + `register`; правила `rules="required|email"` → Zod-схема; `v-model` на кожному полі → `register('name')` без власного стану.
- **Завдання:** форми створення і редагування проєкту та задачі на RHF + Zod і shadcn `Form`; форма задачі з чеклістом підзадач (`useFieldArray`); створення проєкту як wizard на 3 кроки.
- **Готово, коли:** типи форм виводяться зі схем Zod, невалідні дані не надсилаються, і ви знаєте, коли вистачить Actions, а коли потрібен RHF.

---

## Блок 5. Серверний і клієнтський стан (дні 15–18)

### День 15. TanStack Query: читання
- **Теорія:** серверний стан проти клієнтського; фейковий REST через `json-server`; мінімальний axios-інстанс з `baseURL` (углиб у дні 22); шар API (`api/tasks.ts`) окремо від компонентів; TanStack Query: `QueryClient`, `useQuery`, фабрика ключів запитів, `staleTime` і `gcTime`, `select`, залежні запити (`enabled`), prefetch при наведенні, React Query Devtools.
- **Vue 2 → React:** axios у Vuex actions + `loading` / `error` в state → `useQuery`, де кеш і стани запиту дає бібліотека.
- **Завдання:** запустити `json-server` з `db.json` (проєкти і задачі); перевести списки й сторінки деталей з локального стану на `useQuery`; prefetch задачі при наведенні на картку.
- **Готово, коли:** повторний перехід на сторінку бере дані з кешу, компоненти не викликають Axios напряму, і ви можете пояснити різницю між `staleTime` і `gcTime`.

### День 16. TanStack Query: мутації, оптимістичні оновлення, пагінація
- **Теорія:** `useMutation`, інвалідація кешу, оптимістичні оновлення через кеш і через `variables`; порівняння з `useOptimistic` з дня 13; `useInfiniteQuery`; помилки сервера → `setError` у RHF; зв'язка з React Router loaders (`ensureQueryData`) оглядово.
- **Завдання:** повний CRUD проєктів і задач через API; оптимістичне перемикання статусу з відкатом при помилці; нескінченний скрол списку задач; серверні помилки форм показуються під відповідними полями.
- **Готово, коли:** UI одразу реагує на дії, після помилки сервера відкочується, а форма показує помилки і з клієнта, і з сервера.

### День 17. Клієнтський стан: як влаштовані сторі, Zustand
- **Теорія:** спершу написати власний міні-стор на 20 рядків через `useSyncExternalStore` (з дня 7), щоб побачити, як це працює зсередини; потім Zustand: store, actions, селектори і `useShallow` (щоб уникати зайвих ре-рендерів), middleware `persist` і `devtools`, slices, типізація.
- **Vue 2 → React:** Pinia `defineStore` → `create()`; `mapState` → селектори; реактивність Pinia проти підписки на зріз стану.
- **Завдання:** власний `createStore` у `lib/`; потім UI-store на Zustand: сайдбар, тема, фільтри дошки. Перенести тему з Context у Zustand.
- **Готово, коли:** можете пояснити, як селектор запобігає ре-рендеру, і що зберігати в Zustand, що в TanStack Query, а що в локальному стані.

### День 18. Redux Toolkit (аналог Vuex)
- **Теорія:** `configureStore`, `createSlice`, типізовані хуки, `createAsyncThunk`, мемоізовані селектори (`createSelector`) і чому `useSelector` з новим об'єктом викликає ре-рендер, Redux DevTools; коротко про RTK Query; карта рішень «де живе цей стан».
- **Vue 2 → React:** модулі / state / getters / mutations / actions → slices / state / selectors / reducers / thunks.
- **Завдання:** в окремій git-гілці переписати UI-store з Zustand на RTK і порівняти обсяг коду та зручність.
- **Готово, коли:** можете аргументовано обрати між Zustand і RTK для конкретного проєкту.

---

## Блок 6. Асинхронний і сучасний React (дні 19–21)

### День 19. Suspense і Error Boundaries
- **Теорія:**
  - `Suspense`: як проєктувати межі завантаження, вкладені межі, `lazy`, `useSuspenseQuery`, `use()` для промісів і контексту;
  - Error Boundary: досі пишеться тільки класом, тому на практиці беруть `react-error-boundary`; `resetKeys`; які помилки boundary НЕ ловить (обробники подій, асинхронний код); `QueryErrorResetBoundary`; `onCaughtError` / `onUncaughtError` у `createRoot`;
  - скелетони (`Skeleton` від shadcn), toast-сповіщення про успіх і помилки (`Sonner` від shadcn).
- **Vue 2 → React:** `errorCaptured` / `Vue.config.errorHandler` → Error Boundary; у Vue 2 немає аналога Suspense, тому різницю пояснюємо окремо.
- **Завдання:** скелетони через `Suspense`; кожен віджет Dashboard у своєму `ErrorBoundary` з кнопкою «Спробувати ще», яка повторює запит; toast після мутацій.
- **Готово, коли:** падіння одного віджета не ламає сторінку, і ви можете пояснити, яку помилку зловить boundary, а яку ні.

### День 20. Concurrent rendering
- **Теорія:** що таке переривний рендер і чим він відрізняється від синхронного оновлення у Vue; `useTransition` і `startTransition` (нетермінові оновлення, `isPending`, чому transition не показує fallback повторно); `useDeferredValue`; `<Activity>` (React 19.2); code splitting і аналіз бандла.
- **Vue 2 → React:** `<keep-alive>` → `<Activity>`; у Vue немає прямого аналога concurrent rendering.
- **Завдання:** пошук по 5000 задач з `useDeferredValue`; перемикання фільтрів дошки через `useTransition` з індикатором; вкладки сторінки задачі зберігають стан через `<Activity>`; порівняти розмір бандла до і після розбиття.
- **Готово, коли:** пошук не гальмує, і ви можете пояснити різницю між `useTransition` і `useDeferredValue`.

### День 21. Сучасний React і підсумок частини 1
- **Теорія:** React Server Components і Server Functions на рівні концепції (що змінюється в моделі мислення, чому для них потрібен фреймворк на зразок Next.js); архітектура React-застосунку: структура за фічами, межі між UI, станом і даними; підсумковий огляд моделі React від знімка стану до concurrent rendering.
- **Завдання:** реорганізувати TaskFlow у структуру за фічами (`features/tasks`, `features/projects`, `features/auth`); описати в README карту «де живе який стан і чому»; самостійне code review (`/check-my-code`).
- **Готово, коли:** можете пояснити кожне архітектурне рішення частини 1 і обґрунтувати, де живе кожен шматок стану.

---

# Частина 2. Екосистема (дні 22–30)

## Блок 7. Бекенд, GraphQL, авторизація (дні 22–25)

### День 22. Express API і Axios углиб
- **Теорія:** мінімальний Express API (`/projects`, `/tasks`, дані в JSON-файлі або SQLite) замість `json-server`; Axios: interceptors для запитів і відповідей, типізовані відповіді, `isAxiosError`, скасування через `signal`, завантаження файлів з `onUploadProgress`; єдиний формат помилок API.
- **Завдання:** замінити `json-server` на Express так, щоб фронт не змінився; interceptor, що логує помилки; прикріплення файлу до задачі з прогресом.
- **Готово, коли:** застосунок працює з вашим API без змін у компонентах.

### День 23. GraphQL і Apollo Server
- **Теорія:** GraphQL проти REST: схема, типи, query, mutation, змінні, фрагменти; over-fetching і under-fetching; Apollo Server, підключений до Express (`expressMiddleware`), `typeDefs` і `resolvers`, Apollo Sandbox.
- **Завдання:** endpoint `/graphql` з типами `Comment` і `Activity` та мутаціями для коментарів.
- **Готово, коли:** запити і мутації працюють у Sandbox, і ви можете пояснити, чим запит GraphQL відрізняється від REST-запиту.

### День 24. Apollo Client
- **Теорія:** `ApolloClient`, `InMemoryCache`, `ApolloProvider`, `useQuery`, `useMutation`; оновлення кешу (`refetchQueries`, `cache.modify`), `optimisticResponse`, `fetchMore`, `fetchPolicy`; нормалізований кеш (`__typename` + `id`) проти кешу за ключами в TanStack Query; GraphQL errors проти network errors; GraphQL Codegen; коли обирати Apollo, а коли REST + TanStack Query.
- **Vue 2 → React:** vue-apollo `apollo: { comments: { query, variables } }` → `useQuery(COMMENTS_QUERY, { variables })`; `this.$apollo.mutate({ mutation, update })` → `const [addComment] = useMutation(ADD_COMMENT, { update })`.
- **Завдання:** вкладка «Коментарі» на сторінці задачі (читання, додавання, видалення з оптимістичним оновленням, «показати ще»); стрічка активності на Dashboard; типи згенеровані Codegen.
- **Готово, коли:** після мутації UI оновлюється без перезавантаження, і ви можете аргументовано обрати між Apollo і TanStack Query.

### День 25. Справжня авторизація: JWT
- **Теорія:** login/register, JWT (access + refresh), зберігання токенів (httpOnly cookie чи пам'ять); Axios-interceptor, який при 401 оновлює токен і повторює запит; токен для Apollo через `setContext` Link і `onError` Link; перевірка токена в GraphQL-контексті.
- **Завдання:** на Express — `/auth/login`, `/auth/register`, `/auth/refresh`, `/me`; замінити фейковий `AuthContext` з дня 12 на справжній, не змінюючи `ProtectedRoute` і `useCan`; сторінки входу та реєстрації (RHF + Zod).
- **Готово, коли:** після перезавантаження сесія відновлюється, а 401 запускає оновлення токена і в REST, і в GraphQL.

## Блок 8. UI-бібліотека та інтерактивність (дні 26–27)

### День 26. Дизайн-система углиб
- **Теорія:** теми і дизайн-токени в Tailwind v4 і shadcn (CSS-змінні, власна кольорова схема); власні варіанти компонентів через `cva`; складні компоненти: Data Table на TanStack Table (сортування, фільтри, пагінація), `Command` (палітра команд), `Combobox`; MUI оглядово для порівняння, щоб читати legacy-код.
- **Vue 2 → React:** теми Vuetify (`vuetify.theme`) → CSS-змінні shadcn.
- **Завдання:** власна тема TaskFlow; таблиця задач із сортуванням, фільтрами і пагінацією; палітра команд за `Ctrl+K` (перехід до проєкту, створення задачі).
- **Готово, коли:** у застосунку одна узгоджена тема, а таблиця і палітра команд працюють з клавіатури.

### День 27. Анімації, канбан-дошка, доступність
- **Теорія:** Motion (`motion/react`): появи, зникнення (`AnimatePresence`), анімація списків; dnd-kit (сенсори миші, дотику і клавіатури); доступність: ARIA, оголошення для скрінрідерів; адаптивність.
- **Vue 2 → React:** `<transition>` / `<transition-group>` → Motion.
- **Завдання:** анімація додавання і видалення задач; канбан-дошка зі статусами `todo / in progress / done`, перетягування зберігається через API оптимістично.
- **Готово, коли:** дошка працює мишкою, клавіатурою і на мобільних.

## Блок 9. Тестування і продакшн (дні 28–30)

### День 28. Тестування компонентів і хуків
- **Теорія:** Vitest, React Testing Library (тестуємо поведінку, а не реалізацію), пріоритет запитів (`getByRole` → `getByLabelText` → ...), `user-event`, `findBy*` для асинхронності, `renderHook`, обгортка з провайдерами.
- **Vue 2 → React:** Vue Test Utils `mount` / `wrapper.find` → `render` / `screen.getByRole`.
- **Завдання:** тести `Tabs` (керування з клавіатури), `Select<T>`, форми задачі (валідація), `useLocalStorage`, `ProtectedRoute`.
- **Готово, коли:** тести проходять і не ламаються від рефакторингу внутрішньої реалізації.

### День 29. Інтеграційні тести з MSW
- **Теорія:** MSW для моків REST **і GraphQL** (`http` і `graphql` handlers); тести сценаріїв з TanStack Query і Apollo; серверні помилки; тест оптимістичного оновлення з відкатом; e2e (Playwright) оглядово.
- **Завдання:** тести форми входу (валідація і серверні помилки), списку задач (REST через MSW), коментарів (GraphQL через MSW), відкату оптимістичного оновлення.
- **Готово, коли:** ключові сценарії покриті тестами, команда `npm test` проходить.

### День 30. Продакшн і підсумок курсу
- **Теорія:** env-змінні у Vite (`VITE_API_URL`, `VITE_GRAPHQL_URL`), лінтинг, продакшн-збірка, деплой (Vercel або Netlify для фронту, Render або Railway для API); що далі: Next.js і React Server Components на практиці.
- **Завдання:** задеплоїти TaskFlow, оновити README, провести фінальне code review всього проєкту (`/check-my-code`).
- **Готово, коли:** застосунок доступний онлайн, і ви можете пояснити кожне архітектурне рішення.

---

## Прогрес

**Частина 1. React**
- Блок 1: [x] День 1 — [x] День 2 — [x] День 3 — [x] День 4
- Блок 2: [x] День 5 — [x] День 6 — [x] День 7
- Блок 3: [ ] День 8 — [ ] День 9 — [ ] День 10
- Блок 4: [ ] День 11 — [ ] День 12 — [ ] День 13 — [ ] День 14
- Блок 5: [ ] День 15 — [ ] День 16 — [ ] День 17 — [ ] День 18
- Блок 6: [ ] День 19 — [ ] День 20 — [ ] День 21

**Частина 2. Екосистема**
- Блок 7: [ ] День 22 — [ ] День 23 — [ ] День 24 — [ ] День 25
- Блок 8: [ ] День 26 — [ ] День 27
- Блок 9: [ ] День 28 — [ ] День 29 — [ ] День 30

**Нотатки та питання, до яких варто повернутися:**
- День 1: пояснювати «чому», а не лише «що» (чому один корінь у JSX, чому TS-типи props не перевіряються в рантаймі). JSX прибирає перенесення рядків між `{...}`, тому пробіл має бути частиною рядка (`'✓ '`).
- День 2: повторити механіку знімка: функція-оновлювач НЕ змінює змінну стану в обробнику (для «нового значення одразу» — локальна змінна `next`); React порівнює стан за посиланням (`Object.is`), а не «працює з DOM замість віртуального DOM». Мутація всередині `map` (`task.done = ...; return task`) — теж мутація. Чекбокс керується через `checked`, інакше розходиться з даними. Не дублювати union-типи (`SortOrder` = `TaskFilter`): одне джерело правди.
- День 3: «керований / некерований» — це про API компонента (хто володіє значенням: `value` + `onChange` чи внутрішній стан + `defaultValue`), а не синонім «стан у батька / стан у дитини»; `TaskFilters` керований, бо `filter` потрібен `App` для `visibleTasks`. `.sync` → `open` + `onOpenChange` (а `@click.self` → `e.target === e.currentTarget`). `useState(prop)` бере prop лише на першому рендері, скидання через `key`, а не `useEffect`. Стан прив'язаний до позиції в **дереві React**, а не в DOM; інший тип на позиції → стан знищено. Похідні значення перевіряти на крайовий випадок `-1` (`nextTask` при закритій модалці).
- День 4: повторити причини ре-рендеру (свій стан / рендер батька / контекст): клік по чекбоксу рендерить усе піддерево `App`, бо стан `tasks` живе в `App`, а не в чекбоксі; `Header` рендериться, але його DOM не змінюється. Trigger — лише початковий рендер або `setX`, а не «будь-яка подія»; render = виклик функцій компонентів. Чистота: побічні ефекти (`fetch`, `localStorage`, таймери) — в обробники або `useEffect`, а не «за тіло функції». Принцип з копією `editingTask` називається «уникай дублювання в стані»; `total`/`percent` у стані — «надлишковий стан» (ручна синхронізація в кожному обробнику), а не порушення чистоти. Експерименти кроків 5–6 (StrictMode, Profiler) розібрано Claude, варто повторити руками на Дні 9.
- День 5: race condition — це **проблема** (застаріла відповідь перезаписує свіжу), а не механізм скасування; `aborted` у `.catch` перевіряємо, бо `abort()` відхиляє проміс з `AbortError`. StrictMode: подвійний **рендер** (сірі логи) перевіряє чистоту, а mount → unmount → mount для **ефектів** перевіряє cleanup. `useEffectEvent` — не фільтр подій, а «читати свіже значення без перепідписки»; запис у `localStorage` — звичайний `useEffect` з `[tasks]`, без слухачів. Ефект працює **після commit**. Відповіді розходились з власним правильним кодом — тренувати формулювання «чому».
- День 6: код сильніший за відповіді (теорія 4) — повторити розділи 3.4 і 3.9. Callback ref — функція **в JSX** (`ref={fn}`), React викликає її при появі вузла, а **повернене** нею — cleanup; стрілка з `{}` без `return` губить cleanup (був баг у `TaskList`). Інлайн callback ref перевикликається на кожен рендер → «відчутні» дії (фокус) лише у стабільній функції поза компонентом. `flushSync` — «онови DOM зараз» (синхронно), а `$nextTick` — «дочекайся оновлення»; `react-dom/no-flush-sync` = error, вимикати точково з `--` причиною. `preventScroll: true` **не дає** прокрутити, `tabIndex={-1}` — фокус програмно, але не через Tab. ref vs state: видно на екрані → стан; лише для обробників → ref; `{ref.current}` у JSX → `react-hooks/refs`. Атрибути з дефісом (`aria-*`) TS не перевіряє — описки ловити очима.
- День 7: код сильний (рев'ю 8 → 10), теорія 4: відповіді без механізму «чому». Повторити: React зберігає хуки **за порядком викликів** (тому правила); `useEffectEvent` (не `useEffect`) — щоб інлайн-колбек не йшов у залежності, інакше для `fetcher` нескінченний цикл; `loading` обчислюється з `result?.key !== key`; `subscribe` поза хуком = стабільна функція; знімок має бути примітивом (новий об'єкт → «getSnapshot should be cached» → «Maximum update depth exceeded»), тому для `localStorage` знімок — рядок; свою вкладку повідомляє `dispatchEvent(new StorageEvent(...))`, а не `setItem`; оновлювач читає зі сховища, не зі знімка рендеру; reducer — функція поза React, працює і з `useReducer`, і з будь-яким сеттером. `export default` не заважає `export type` у тому ж файлі. Саморобний `dispatch` нестабільний — врахувати на Дні 8 (окремий контекст для dispatch).
