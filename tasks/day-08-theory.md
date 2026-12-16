# День 8. Теорія: Context

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6, `eslint-plugin-react-x` 5, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-refresh` 0.5.

> Приклади в теорії навмисно про інші сутності (користувач, кошик, валюта, мова, щільність інтерфейсу), а не про задачі й тему із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow після Дня 7:
- задачі живуть у `useLocalStorage`, а змінюються через `tasksReducer` і саморобний `dispatch` в `App`;
- `App` передає `onToggle`, `onDelete` і `onEdit` у `TaskList`, а той їх не використовує, лише віддає кожному `TaskCard`. Так само `onAdd` проходить крізь `TaskTemplates` у `RenderStatusTemplate`;
- саморобний `dispatch` — нова функція на кожен рендер `App` (нотатки Дня 7);
- у `global.css` уже є змінні темної теми під селектором `[data-theme='dark']`, але їх ніщо не вмикає.

Сьогодні вчимося передавати дані вниз по дереву **без** проміжних props, через Context. Задачі й `dispatch` стануть доступні будь-якому компоненту під провайдером, а в застосунку з'явиться перемикач темної теми.

1. Prop drilling і ідея Context
2. API: `createContext`, провайдер `<Context value>`, читання через `use`
3. Де компонент бере значення: найближчий провайдер, значення за замовчуванням, портали
4. Типізація: `createContext<T | null>(null)` і хук, який падає поза провайдером; файли `.ts` і `.tsx`
5. Компонент-провайдер: хто ре-рендериться, значення-об'єкт, синхронізація з `<html>`
6. Reducer + Context: окремі контексти для стану і `dispatch`, стабільний `dispatch`
7. Коли Context не потрібен
8. Кнопка-перемикач: `aria-pressed`

## Додаткова література й документація
**React (основне, читати по порядку):**
- Передача даних углиб через контекст (**головне читання дня**): https://react.dev/learn/passing-data-deeply-with-context
- Reducer + Context: https://react.dev/learn/scaling-up-with-reducer-and-context
- Довідник `createContext`: https://react.dev/reference/react/createContext
- Довідник `useContext` (caveats, оптимізація значень, troubleshooting): https://react.dev/reference/react/useContext
- Читання контексту через `use`: https://react.dev/reference/react/use#reading-context-with-use
- Типізація контексту: https://react.dev/learn/typescript#typing-usecontext
- React 19, «`<Context>` as a provider»: https://react.dev/blog/2024/12/05/react-19#context-as-a-provider
- Портали і контекст: https://react.dev/reference/react-dom/createPortal
- Сховище поза React з функціями запису (приклад `todosStore`): https://react.dev/reference/react/useSyncExternalStore
- Ефект без cleanup для ідемпотентної синхронізації: https://react.dev/learn/synchronizing-with-effects#controlling-non-react-widgets
- Старі доки React, FAQ хуків «How to avoid passing callbacks down?» (чому `dispatch` у окремому контексті): https://legacy.reactjs.org/docs/hooks-faq.html#how-to-avoid-passing-callbacks-down
- Kent C. Dodds, «How to use React Context effectively» (провайдер + хук, що кидає помилку): https://kentcdodds.com/blog/how-to-use-react-context-effectively

**ESLint-правила, які сьогодні спрацюють:**
- `react-x/no-context-provider`: https://eslint-react.xyz/docs/rules/no-context-provider
- `react-x/no-use-context`: https://eslint-react.xyz/docs/rules/no-use-context
- `react-refresh/only-export-components`: https://github.com/ArnaudBarre/eslint-plugin-react-refresh
- `react-x/no-unstable-context-value` (у нашому конфігу вимкнене, але добре пояснює проблему значень-об'єктів): https://eslint-react.xyz/docs/rules/no-unstable-context-value

**TypeScript:**
- Звуження типу через перевірку на рівність (`=== null`): https://www.typescriptlang.org/docs/handbook/2/narrowing.html#equality-narrowing

**MDN:**
- `HTMLElement.dataset`: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/dataset
- CSS-змінні та їхнє успадкування: https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties
- `color-scheme`: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme
- `aria-pressed`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-pressed

---

## 1. Prop drilling і ідея Context

### 1.1. Проблема: дані, що йдуть транзитом
Дані в React течуть зверху вниз через props (День 3). Поки отримувач — дитина чи онук, це найкращий спосіб: потік даних видно прямо в коді. Проблема починається, коли значення потрібне глибоко, а компоненти між джерелом і отримувачем самі його не використовують, лише передають далі. Це називають **prop drilling** («прокидання props»).

```tsx
function App() {
  const user = useCurrentUser()
  return <Layout user={user} />                 // джерело
}
function Layout({ user }: { user: User }) {
  return <Sidebar user={user} />                // транзит: user тут не потрібен
}
function Sidebar({ user }: { user: User }) {
  return <nav><UserMenu user={user} /></nav>    // транзит
}
function UserMenu({ user }: { user: User }) {
  return <p>{user.name}</p>                     // єдиний справжній споживач
}
```
Чим це погано:
- `Layout` і `Sidebar` залежать від типу `User`, хоча він їм не потрібен;
- новий prop (наприклад, `onLogout`) доведеться додати на кожному рівні;
- компонент важко перенести в інше місце дерева: доведеться заново прокладати весь ланцюжок.

### 1.2. Ідея: канал у дереві
Context дає компоненту-предку змогу **надати** значення всьому піддереву, а будь-якому нащадку — **прочитати** його напряму, без props на проміжних рівнях:
```
<UserContext value={user}>           ← провайдер: надає значення
  App
  └── Layout                          нічого не знає про user
      └── Sidebar                     нічого не знає про user
          └── UserMenu                use(UserContext) → user
```
Проміжних компонентів може бути скільки завгодно: контекст проходить крізь них.

Типові випадки (react.dev, «Use cases for context»):
- **тема** (світла / темна);
- **поточний користувач**;
- **маршрутизація**: React Router тримає поточний маршрут у контексті (День 11);
- **керування станом**: reducer разом із контекстом для складного стану, потрібного далеким компонентам (розділ 6).

### Модель мислення
Контекст — не глобальна змінна, а **канал у дереві React**. Значення, яке отримає компонент, залежить від того, **де** він стоїть: від найближчого провайдера над ним. Два однакові компоненти в різних піддеревах можуть отримати різні значення (розділ 3).

І головне: контекст **нічого не зберігає**. Він лише доставляє значення. Стан живе там, де й раніше: у `useState`, `useReducer` чи зовнішньому сховищі. Власник цього стану і є провайдером (розділ 5).

### Типові пастки
**1. Context «на всякий випадок».** Якщо значення потрібне дитині чи онуку, props простіші й прозоріші (розділ 7).

**2. Вважати контекст сховищем.** «Покласти в контекст» означає «передати вниз». Змінити значення може лише власник стану, тобто провайдер (через свій сеттер чи `dispatch`, який він теж передає вниз).

Документація: https://react.dev/learn/passing-data-deeply-with-context

---

## 2. API: створити, надати, прочитати

### 2.1. Три кроки
```tsx
type Currency = 'UAH' | 'EUR' | 'USD'

// 1. Створити: один раз, на рівні модуля, поза компонентами
export const CurrencyContext = createContext<Currency>('UAH')

// 2. Надати: у React 19 сам контекст є компонентом-провайдером
<CurrencyContext value="EUR">
  <Checkout />
</CurrencyContext>

// 3. Прочитати: у будь-якому компоненті під провайдером
const currency = use(CurrencyContext)          // 'EUR'
```
- `createContext(defaultValue)` повертає об'єкт контексту. Сам він значення не тримає: це «ключ», за яким компоненти знаходять свого провайдера.
- Аргумент `createContext` — значення **за замовчуванням**. Його отримає компонент, над яким немає жодного провайдера цього контексту (розділ 3.2).
- Тип-аргумент (`<Currency>`) задає тип значення. Без нього TypeScript виведе тип із значення за замовчуванням (react.dev, «Typing useContext»).

### 2.2. Провайдер: `<Context value>` замість `<Context.Provider value>`
До React 19 провайдер писали як `<CurrencyContext.Provider value="EUR">`. Починаючи з React 19 провайдером є сам контекст: `<CurrencyContext value="EUR">`. Довідник react.dev називає `.Provider` застарілим (legacy) способом, а в блозі React 19 сказано, що в майбутніх версіях його оголосять deprecated. У старому коді `.Provider` трапляється постійно, тож його треба впізнавати.

У нашому конфігу `.Provider` ловить правило `react-x/no-context-provider` (попередження з автовиправленням):
```
In React 19, you can render '<Context>' as a provider instead of '<Context.Provider>'
```
```tsx
<CurrencyContext.Provider value="EUR">     // ❌ legacy, react-x/no-context-provider
<CurrencyContext value="EUR">              // ✅ React 19
```
Prop називається саме `value`. Інша назва (`currency="EUR"`) або забутий `value` означають `value={undefined}` (розділ 3.2).

### 2.3. Читання: `use(Context)` і `useContext(Context)`
Прочитати контекст можна двома функціями з `'react'`:
```tsx
const currency = useContext(CurrencyContext)   // класичний хук
const currency = use(CurrencyContext)          // React 19
```
Для контексту результат однаковий. Різниця в правилах виклику. `useContext` — звичайний хук: тільки на верхньому рівні. `use`, за react.dev, **можна** викликати всередині `if` і циклів, наприклад після раннього `return`:
```tsx
function PriceTag({ product }: PriceTagProps) {
  if (product.price === null) return <span>Немає в наявності</span>
  const currency = use(CurrencyContext)        // ✅ use можна після раннього return
  return <span>{formatPrice(product.price, currency)}</span>
}
```
Обмеження `use` для контексту (react.dev, caveats): викликати лише з компонента або хука. У звичайній функції, обробнику події чи ефекті — не можна. ESLint (`react-hooks/rules-of-hooks`) скаже:
```
React Hook "use" is called in function "readCurrency" that is neither a React function component nor a custom React Hook function.
```

**У нашому проєкті пишемо тільки `use`.** Правило `react-x/no-use-context` (попередження з автовиправленням) просить замінити `useContext`:
```
In React 19, 'use' is preferred over 'useContext' because it is more flexible
```
Це конвенція правила (так прямо написано в його документації), а не вимога React: `useContext` не застарів, і в документації та чужому коді ти бачитимеш його постійно. Але `npm run lint` має бути чистим.

> `use` уміє ще й читати проміси разом із `Suspense`. Це тема Дня 19; сьогодні `use` лише для контексту.

### 2.4. Хто ре-рендериться від контексту
Коли провайдер отримує **нове** значення, React ре-рендерить **усіх** нащадків, які читають цей контекст. Старе й нове значення порівнюються через `Object.is`, як стан (День 2): об'єкт чи функція, створені заново, вважаються новими, навіть якщо вміст той самий.

Компоненти, які контекст не читають, від його зміни не ре-рендеряться (хоча можуть ре-рендеритися від батька, День 4). І навпаки: `memo` (День 9) від контексту не захищає. Якщо значення змінилось, споживач ре-рендериться навіть під `memo` (react.dev: «Skipping re-renders with `memo` does not prevent the children receiving fresh context values»). Наслідки — у розділах 5 і 6.

### Модель мислення
Три ролі:
- **контекст** — ключ, створений один раз;
- **провайдер** — місце в дереві, де цьому ключу зіставлено значення;
- **споживач** — компонент, який за ключем шукає найближче значення вгору по дереву.

Нове значення в провайдері означає ре-рендер усіх споживачів цього контексту.

### Типові пастки
**1. `createContext` усередині компонента.**
```tsx
function Shop() {
  const CartContext = createContext<CartItem[]>([])   // ❌ новий «ключ» на кожен рендер:
  // …                                                 //    провайдер і споживачі розминуться
}
export const CartContext = createContext<CartItem[]>([])   // ✅ на рівні модуля
```
react.dev: «Call `createContext` outside of any components».

**2. `.Provider` і `useContext` у новому коді.** Працює, але не проходить наш лінтер (2.2, 2.3).

**3. `use` в обробнику події.** Прочитай значення під час рендеру, а в обробнику бери його із замикання:
```tsx
const currency = use(CurrencyContext)                     // ✅ під час рендеру
const handleBuy = () => { checkout(cart, currency) }      // обробник бере значення із замикання
```

Документація: https://react.dev/reference/react/createContext , https://react.dev/reference/react/use#reading-context-with-use , https://react.dev/blog/2024/12/05/react-19#context-as-a-provider , https://eslint-react.xyz/docs/rules/no-context-provider , https://eslint-react.xyz/docs/rules/no-use-context

---

## 3. Де компонент бере значення

### 3.1. Найближчий провайдер вище
Компонент шукає провайдера **свого** контексту, піднімаючись по дереву вгору, і бере значення **найближчого**. Тому для частини дерева значення можна перевизначити:
```tsx
<CurrencyContext value="UAH">
  <Catalog />                     {/* use(CurrencyContext) → 'UAH' */}
  <CurrencyContext value="EUR">
    <ExportPrices />              {/* найближчий провайдер → 'EUR' */}
  </CurrencyContext>
</CurrencyContext>
```
Провайдер, який компонент рендерить **сам**, на нього не впливає: пошук іде строго вгору від компонента (react.dev, caveats `useContext`: «not affected by providers returned from the *same* component»).
```tsx
function PriceList() {
  const currency = use(CurrencyContext)   // значення провайдера НАД PriceList, а не 'USD'
  return (
    <CurrencyContext value="USD">
      <Prices />                           {/* а тут уже 'USD' */}
    </CurrencyContext>
  )
}
```

### 3.2. Значення за замовчуванням
Аргумент `createContext(defaultValue)` використовується **лише** тоді, коли над компонентом немає жодного провайдера цього контексту. Якщо провайдер є, але `value` забули або передали `undefined`, компонент отримає `undefined`, а не значення за замовчуванням (react.dev, troubleshooting `useContext`).
```tsx
const LocaleContext = createContext<Locale>('uk')

<Greeting />                                              // провайдера немає → 'uk'
<LocaleContext value="en"><Greeting /></LocaleContext>    // → 'en'
```
Значення за замовчуванням доречне, коли воно справді має сенс без провайдера: мова `'uk'`, валюта `'UAH'`, рівень заголовка `1`. Коли «розумного» значення немає (поточний користувач, кошик, функція `dispatch`), використовують `null` і хук із перевіркою (розділ 4).

### 3.3. Контекст проходить крізь портали, CSS-змінні — ні
`createPortal` (День 6) змінює лише **місце в DOM**. Для React портал лишається дитиною компонента, який його рендерить: він бачить контекст предків, а події спливають по дереву React (react.dev, `createPortal`: «the child can access the context provided by the parent tree»). Модалка, відрендерена в `document.body`, читає `use(CurrencyContext)` так само, як компонент усередині `#root`.

CSS живе за іншими правилами. Кастомні властивості (`--color-bg`) успадковуються по **DOM-дереву**, від батьківського елемента (MDN: «always inherits the value of its parent»). Якщо оголосити їх на обгортці застосунку, портал у `<body>` їх не отримає:
```tsx
// ❌ змінні з [data-density='compact'] діють лише всередині цього div;
//    модалка-портал у <body> лишиться зі звичайною щільністю
<div data-density={density}>
  <App />
</div>
```
Тому атрибут, від якого залежать глобальні CSS-змінні, ставлять на корінь документа `<html>` (`document.documentElement`). Його успадковують і `#root`, і все, що портали кладуть у `<body>`. Як це зробити з React, показано в розділі 5.4.

### Модель мислення
Контекст тече по **дереву компонентів React**, а CSS-змінні — по **дереву DOM**. Здебільшого ці дерева збігаються, а портал — головний випадок, коли ні.

### Типові пастки
**1. Провайдер нижче за споживача або в іншій гілці дерева.** Компонент тихо отримає значення за замовчуванням. Перевіряй у React DevTools → Components, чи є провайдер серед предків компонента.

**2. Провайдер і `use` в одному компоненті.** Значення не потрапить у цей самий компонент (3.1).

**3. Два різні об'єкти контексту.** Провайдер і споживач мають отримати **той самий** об'єкт, створений одним викликом `createContext`. Якщо їх два (контекст створюють усередині компонента; збірка продублювала модуль, наприклад через symlink), споживач не знайде провайдера (react.dev, troubleshooting «My component doesn't see the value from my provider»).

Документація: https://react.dev/reference/react/useContext#caveats , https://react.dev/reference/react/useContext#specifying-a-fallback-default-value , https://react.dev/reference/react-dom/createPortal , https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties

---

## 4. Типізація: `createContext<T | null>(null)` і хук з перевіркою

### 4.1. Проблема: яке значення за замовчуванням дати кошику?
Для `CurrencyContext` значення за замовчуванням очевидне, а для кошика чи поточного користувача — ні:
```tsx
// ❌ заглушка: поза провайдером «працює» мовчки — кнопка нічого не додає, і незрозуміло чому
const CartDispatchContext = createContext<Dispatch<CartAction>>(() => {})

// ❌ брехня типам: TypeScript вважає, що об'єкт є, а в рантаймі там {}
const AuthContext = createContext<AuthContextValue>({} as AuthContextValue)
```
Обидва варіанти ховають помилку «забули провайдер» замість того, щоб її показати. Другий ще й порушує правило проєкту «без `as`».

### 4.2. Рішення: `null` + власний хук, який кидає помилку
Рекомендація react.dev («Typing useContext»): значення за замовчуванням `null`, тип явно `T | null`, а перевірку робить власний хук, який кидає помилку, якщо провайдера немає.
```ts
export interface AuthContextValue {
  user: User | null
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = use(AuthContext)
  if (value === null) {
    throw new Error('useAuth має викликатися всередині <AuthProvider>')
  }
  return value              // тут TypeScript уже звузив тип до AuthContextValue
}
```
Що це дає:
- **тип без `null`** у кожного споживача: `const { user, logout } = useAuth()`, без `!` (ESLint `no-non-null-assertion`) і без перевірок у компонентах;
- **гучна помилка** з повідомленням, яке одразу каже, що виправити, а не тихий збій;
- **один вхід**: компоненти імпортують не сам контекст, а хук. Якщо колись зміниться джерело даних (наприклад, TanStack Query на Дні 15), споживачі цього не помітять.

Перевіряй саме `=== null`, а не `!value`: явне порівняння однозначне й не зламається, якщо значенням контексту колись стане щось «хибне» (`0`, `''`, `false`).

`useAuth` — звичайний власний хук (День 7): ім'я з `use`, і для нього діють правила хуків. Сам `use` усередині можна було б викликати й умовно, але компонент мусить викликати `useAuth()` на верхньому рівні, **до** будь-якого раннього `return`:
```tsx
function CheckoutButton({ isLoading }: CheckoutButtonProps) {
  if (isLoading) return <Spinner />
  const { user } = useAuth()          // ❌ хук після раннього return
  // …
}
```
Лінтер (`react-hooks/rules-of-hooks` і `react-x/rules-of-hooks`):
```
React Hook "useAuth" is called conditionally. React Hooks must be called in the exact same order in every component render. Did you accidentally call a React Hook after an early return?
```

### 4.3. Як типізувати значення
| Що передаємо | Як описати тип | Приклад |
|---|---|---|
| примітив або union | `type` | `type Currency = 'UAH' \| 'EUR' \| 'USD'` |
| об'єкт | `interface` (ESLint `consistent-type-definitions`) | `interface AuthContextValue { user: User \| null; logout: () => void }` |
| масив сутностей | тип сутності | `createContext<CartItem[] \| null>(null)` |
| функція `dispatch` | `Dispatch<A>` з `'react'` | `createContext<Dispatch<CartAction> \| null>(null)` |
| інша функція | `type` із сигнатурою | `type OpenProductPreview = (id: number) => void` |

`Dispatch<A>` — це просто `(value: A) => void`. Імпорт: `import { type Dispatch } from 'react'` (з `verbatimModuleSyntax` тип імпортують через `type`).

### 4.4. Де лежать файли: `.ts` для контексту й хука, `.tsx` для провайдера
react.dev у «Scaling Up with Reducer and Context» кладе контекст, провайдер і хуки в один файл. У Vite-проєкті з нашим конфігом так не вийде: правило `react-refresh/only-export-components` (рівень **error**) перевіряє файли `.tsx` і вимагає, щоб вони експортували **лише компоненти**. Експорт контексту і експорт хука з файлу провайдера дадуть дві помилки:
```
Fast refresh only works when a file only exports components. Move your React context(s) to a separate file
Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components
```
Причина у Fast Refresh. Vite оновлює «на льоту», зі збереженням стану, лише модулі, які експортують компоненти. Якщо файл експортує ще й хук чи контекст, то після збереження такого файлу Vite пише в консоль `Could not Fast Refresh ("useAuth" export is incompatible)` і перезавантажує імпортерів аж до всієї сторінки, а стан компонентів губиться.

Типи (`export type`, `export interface`) правило не рахує: у рантаймі їх немає. Файли `.ts` (без JSX) правило не перевіряє взагалі. Тому:
```
context/
├── AuthContext.ts      createContext + useAuth + типи значення (без JSX)
└── AuthProvider.tsx    лише компонент AuthProvider
```
Провайдер імпортує контекст із сусіднього файлу (`'./AuthContext'`), а не з barrel `index.ts` своєї ж папки. Інакше barrel імпортував би провайдер, а провайдер — barrel, і вийшов би циклічний імпорт.

### Модель мислення
Тип `T | null` чесно описує рантайм: поза провайдером значення справді `null`. Хук в одному місці перетворює «може бути `null`» на «точно `T` або виняток», а компоненти працюють уже зі звуженим типом.

### Типові пастки
**1. Голий контекст для споживачів.** Кожен компонент пише `use(AuthContext)` і сам перевіряє `null`. Контекст експортують для провайдера, а споживачам дають хук.

**2. Хук без `throw`, що повертає `T | null`.** Перевірка розмазується по компонентах або її підміняють `!`.

**3. Контекст і хук у `.tsx` поруч із провайдером.** ESLint `react-refresh/only-export-components` (4.4).

**4. Хук контексту після раннього `return`.** `use` гнучкий, а твій `useX()` — ні, бо це хук (4.2).

Документація: https://react.dev/learn/typescript#typing-usecontext , https://github.com/ArnaudBarre/eslint-plugin-react-refresh , https://kentcdodds.com/blog/how-to-use-react-context-effectively

---

## 5. Компонент-провайдер

### 5.1. Ідея: стан + контекст + `children`
Значення контексту зазвичай чийсь стан. Його власника оформлюють окремим компонентом-провайдером: він тримає стан, загортає `children` у контекст і більше нічого не рендерить.
```tsx
interface AuthProviderProps {
  children: ReactNode
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const logout = () => { setUser(null) }
  const value: AuthContextValue = { user, logout }
  return <AuthContext value={value}>{children}</AuthContext>
}
```
```tsx
// main.tsx
<AuthProvider>
  <App />
</AuthProvider>
```
Явний тип у `const value: AuthContextValue` змушує TypeScript перевірити об'єкт одразу там, де його створено.

Провайдери ставлять якомога вище, зазвичай у `main.tsx` навколо `<App />`. Кілька незалежних провайдерів просто вкладають один в одного. Порядок має значення лише тоді, коли один провайдер сам читає інший контекст: тоді той, хто читає, має бути всередині.

### 5.2. Хто ре-рендериться, коли змінюється стан провайдера
Подивимось, що відбувається після `logout()`:
1. Змінився стан `AuthProvider` → React знову викликає `AuthProvider`.
2. `children` — це елемент `<App />`, створений **у `main.tsx`**, а не в `AuthProvider`. `main.tsx` не ре-рендерився, тож `children` — той самий об'єкт, що й минулого разу. React бачить той самий елемент і **не** ре-рендерить `App` заради батька.
3. Змінився `value` → React знаходить **споживачів** `AuthContext` будь-де нижче і ре-рендерить лише їх (разом з їхніми дітьми).

```
logout()
AuthProvider            ✔ ре-рендер: свій стан
└── App                 ✖ той самий елемент children
    ├── Header          ✖
    │   └── UserMenu    ✔ читає useAuth()
    └── Catalog         ✖
```
Це головна властивість патерну: провайдер із власним станом і `children` ре-рендерить **адресно**, лише тих, хто читає контекст. Порівняй: якби стан `user` жив в `App`, кожна його зміна ре-рендерила б усе піддерево `App` (День 4).

### 5.3. Значення-об'єкт
`{ user, logout }` — новий об'єкт на кожен рендер провайдера, а `logout` — нова функція. Для `Object.is` таке значення завжди «змінилося», тож споживачі ре-рендеряться **щоразу, коли рендериться провайдер**.

**Коли це не проблема:** провайдер ре-рендериться **лише від свого стану** (схема 5.2). Новий об'єкт з'являється рівно тоді, коли `user` справді змінився, і споживачам однаково треба оновитися.

**Коли проблема:** провайдер ре-рендериться ще й з іншої причини. Наприклад, контекст надає компонент, у якого є інший стан, що часто змінюється:
```tsx
function Page({ children }: PageProps) {
  const scrollY = useScrollY()                     // новий рендер Page на кожну прокрутку
  const [user, setUser] = useState<User | null>(null)
  const logout = () => { setUser(null) }
  return (
    <AuthContext value={{ user, logout }}>        {/* ❌ новий об'єкт на кожну прокрутку */}
      <ScrollProgress y={scrollY} />
      {/* children від прокрутки не ре-рендеряться, але кожен useAuth() у них — так */}
      {children}
    </AuthContext>
  )
}
```
Виправлення:
- **дешеве:** винести `user` в окремий `AuthProvider` (5.1). Тоді він рендериться лише від `user`, а прокрутка живе своїм життям;
- **мемоізація:** загорнути значення в `useMemo`, а функції в `useCallback` (react.dev, «Optimizing re-renders when passing objects and functions»). Це тема Дня 9.

### 5.4. Провайдер синхронізує зовнішній світ: атрибут на `<html>`
Іноді значення має впливати не лише на компоненти, а й на те, що лежить **поза** React: атрибут на `<html>` (розділ 3.3), `document.title`, мову документа. Це синхронізація із зовнішньою системою, тобто рівно те, для чого існують ефекти (День 5). Ефект живе в самому провайдері, бо саме він володіє станом:
```tsx
export default function DensityProvider({ children }: DensityProviderProps) {
  const [density, setDensity] = useState<Density>('comfortable')

  useEffect(() => {
    document.documentElement.dataset.density = density   // <html data-density="compact">
  }, [density])

  // … значення і <DensityContext value={value}>{children}</DensityContext>
}
```
- `dataset.density = …` записує атрибут `data-density` (MDN, `HTMLElement.dataset`). У CSS його ловить селектор `[data-density='compact']`.
- **Cleanup не потрібен.** Ефект ідемпотентний: повторний запис того самого значення нічого не змінює, тож подвійний запуск у StrictMode нешкідливий. Так само react.dev пояснює приклад з `map.setZoomLevel(zoomLevel)` у розділі «Controlling non-React widgets»: «there is no cleanup needed in this case».
- **Чому не в обробнику кліку:** значення змінюється не лише від кліку, а й при першому завантаженні (зі сховища) чи з іншої вкладки. Ефект синхронізує атрибут за **будь-якої** причини зміни.
- Поруч зі змінними в CSS зазвичай ставлять `color-scheme` (MDN). Тоді браузер сам перефарбовує нативні елементи: смуги прокрутки, `<select>`, чекбокси.

**Збереження між перезавантаженнями.** Замість `useState` провайдер може взяти твій `useLocalStorage` з Дня 7. Тоді значення переживе F5, а завдяки події `storage` ще й синхронізується між вкладками.

**Мерехтіння при F5.** Ефект працює після першого відмальовування, тож на мить можна побачити значення за замовчуванням (наприклад, світлий фон перед темним). Остаточно це лікують маленьким скриптом в `index.html`, який ставить атрибут ще до завантаження React. У курсі ми цього не робимо: досить знати, звідки мерехтіння береться.

### Модель мислення
Провайдер = власник стану + канал у дерево. Розмітки він не рендерить, а його `children` приходять ззовні, тому зміна його стану зачіпає лише споживачів. Усе, що стан має синхронізувати поза React, робить ефект у тому ж провайдері.

### Типові пастки
**1. Провайдер, що ре-рендериться не лише від свого стану, плюс значення-об'єкт** (5.3).

**2. `data`-атрибут на обгортці замість `<html>`.** Портали лишаються без змінних (3.3).

**3. Ефект там, де він не потрібен.** Якщо значення потрібне лише компонентам, вони просто читають контекст. Ефект — тільки для зовнішнього: DOM поза коренем React, сховище, API браузера.

Документація: https://react.dev/reference/react/useContext#optimizing-re-renders-when-passing-objects-and-functions , https://react.dev/learn/synchronizing-with-effects#controlling-non-react-widgets , https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/dataset , https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme

---

## 6. Reducer + Context: окремі контексти для стану і `dispatch`

### 6.1. Патерн з react.dev
«Scaling Up with Reducer and Context» поєднує дві речі з попередніх днів:
- **reducer** (День 7) описує всі зміни стану в одній чистій функції;
- **контекст** доставляє стан і функцію змін будь-якому компоненту нижче.

Стан і `dispatch` кладуть у **два окремі** контексти і читають через два хуки:
```ts
// CartContext.ts
export const CartContext = createContext<CartItem[] | null>(null)
export const CartDispatchContext = createContext<Dispatch<CartAction> | null>(null)

export function useCart(): CartItem[] { /* use + перевірка на null, як у 4.2 */ }
export function useCartDispatch(): Dispatch<CartAction> { /* так само */ }
```
```tsx
// CartProvider.tsx
export default function CartProvider({ children }: CartProviderProps) {
  const [items, dispatch] = useReducer(cartReducer, [])
  return (
    <CartContext value={items}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartContext>
  )
}
```
Тепер будь-який компонент під `CartProvider` працює з кошиком без props:
```tsx
function AddToCartButton({ product }: AddToCartButtonProps) {
  const dispatch = useCartDispatch()                 // лише дії
  const handleClick = () => { dispatch({ type: 'added', product }) }
  return <button type="button" onClick={handleClick}>У кошик</button>
}

function CartBadge() {
  const items = useCart()                            // лише стан
  return <span className="badge">{items.length}</span>
}
```

### 6.2. Навіщо два контексти
Компоненти бувають трьох видів: ті, що читають стан (`CartBadge`), ті, що лише надсилають дії (`AddToCartButton`), і ті, що роблять і те, і те. Кнопці «У кошик» вміст кошика не потрібен. Якби стан і `dispatch` лежали в одному об'єкті `{ items, dispatch }`, кожна зміна кошика створювала б новий об'єкт, і **всі** кнопки «У кошик» у каталозі (їх може бути сотня) ре-рендерилися б разом із лічильником.

З двома контекстами компонент підписується лише на те, що читає. Старі доки React (FAQ хуків) формулюють це так: якщо через контекст передаєш і стан, використовуй два різні контексти; контекст `dispatch` ніколи не змінюється, тож компоненти, які читають лише його, не ре-рендеряться, якщо їм не потрібен ще й стан.

### 6.3. Умова: `dispatch` мусить бути стабільним
Розділення працює, лише якщо значення контексту дій **не змінюється** між рендерами провайдера. Інакше контекст дій «змінюється» разом зі станом, і всі його споживачі ре-рендеряться так само, як з одним об'єктом.

| Звідки функція | Стабільна? |
|---|---|
| `dispatch` з `useReducer` | так (react.dev: «stable identity») |
| сеттер з `useState` | так |
| функція, оголошена **на рівні модуля** | так: створюється один раз, коли файл імпортують |
| функція, створена **в тілі** провайдера (`const dispatch = (action) => …`) | **ні**: нова на кожен рендер |
| функція в `useCallback` | так, поки не змінились залежності (День 9) |

```tsx
// ❌ стан у сховищі через власний хук, а «dispatch» створюється на кожен рендер провайдера
export default function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useStoredCart()
  const dispatch = (action: CartAction) => {
    setItems((current) => cartReducer(current, action))
  }
  // … <CartDispatchContext value={dispatch}> — нове значення при кожній зміні кошика
}
```

### 6.4. Стабільний `dispatch` для сховища поза React
Коли стан живе **поза React** (`localStorage`, власний стор), функцію запису можна оголосити на рівні модуля: їй нічого не потрібно з рендеру. Так влаштований приклад `todosStore` у довіднику `useSyncExternalStore`: читання йде через хук із підпискою, а запис — звичайними функціями сховища.
```ts
// favoritesStore.ts — сховище поза React
let favorites: number[] = []
const listeners = new Set<() => void>()

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function getSnapshot() { return favorites }

export function dispatchFavorites(action: FavoritesAction) {   // одна функція на весь час роботи
  favorites = favoritesReducer(favorites, action)               // той самий чистий reducer
  listeners.forEach((listener) => { listener() })
}
```
```tsx
// FavoritesProvider.tsx: стан читається через підписку, а dispatch — функція модуля
export default function FavoritesProvider({ children }: FavoritesProviderProps) {
  const favorites = useSyncExternalStore(subscribe, getSnapshot)
  return (
    <FavoritesContext value={favorites}>
      <FavoritesDispatchContext value={dispatchFavorites}>{children}</FavoritesDispatchContext>
    </FavoritesContext>
  )
}
```
`dispatchFavorites` передається як є, без обгортки: `value={(action) => { dispatchFavorites(action) }}` знову дав би нову функцію на кожен рендер.

**Навіщо тоді контекст, якщо сховище доступне з будь-якого модуля?**
- **Один вхід.** Ключ, перевірка даних і reducer зібрані в одному місці, а компоненти знають лише `useFavorites()`.
- **Одне значення на всіх.** Провайдер читає сховище один раз, і всі споживачі отримують **той самий** масив. Якби кожен компонент сам читав `localStorage`, кожен робив би свій `JSON.parse` і отримував окрему копію.
- **Точка підміни.** У тестах (День 28) чи при переході на серверні дані (День 15) змінюється лише провайдер, а споживачі — ні.

### 6.5. Контекст «пробиває» `memo`
На Дні 9 картки довгого списку загорнемо в `memo`, щоб вони не ре-рендерилися, коли змінюється сусідня картка. Але `memo` не зупиняє контекст (2.4). Якщо картка читає `dispatch` з контексту, а він нестабільний, будь-яка зміна стану ре-рендерить **усі** картки, з `memo` чи без. Стабільний `dispatch` — передумова оптимізацій Дня 9.

### Модель мислення
Стан тече вниз одним контекстом, дії — іншим. Стан змінюється часто, дії — ніколи. Тому компоненти, які лише «натискають кнопки», лишаються спокійними, поки змінюється стан.

### Типові пастки
**1. `{ state, dispatch }` в одному контексті.** Усі, хто лише надсилає дії, ре-рендеряться від кожної зміни стану (6.2).

**2. `dispatch`, створений у тілі провайдера.** Розділення є, а користі немає (6.3).

**3. Компонент «про всяк випадок» читає і стан, і `dispatch`.** Він підписався на зміни стану, хоча потребує лише дій.

**4. Логіка змін у провайдері замість reducer.** Провайдер лише з'єднує сховище з деревом, а що робити з даними, вирішує reducer (День 7).

Документація: https://react.dev/learn/scaling-up-with-reducer-and-context , https://react.dev/reference/react/useReducer , https://react.dev/reference/react/useSyncExternalStore , https://legacy.reactjs.org/docs/hooks-faq.html#how-to-avoid-passing-callbacks-down

---

## 7. Коли Context не потрібен

### 7.1. Спершу props і композиція
react.dev («Before you use context») радить спробувати дві речі, перш ніж братися за контекст:
1. **Просто передай props.** Явний потік даних легко простежити: видно, хто від чого залежить. Передати десяток props крізь кілька компонентів — нормально.
2. **Винеси компоненти й передай JSX через `children`** (композиція, День 3). Проміжний компонент не мусить знати про дані, якщо отримує вже готовий елемент:
```tsx
// ❌ Layout отримує products лише для того, щоб передати їх у ProductGrid
<Layout products={products} />

// ✅ App сам рендерить ProductGrid і передає його в Layout як children
<Layout>
  <ProductGrid products={products} />
</Layout>
```
Тепер `Layout` нічого не знає про `Product`, а дані йдуть напряму з `App` у `ProductGrid`. Тільки якщо жоден із варіантів не підходить, react.dev радить контекст.

### 7.2. Ознаки, що контекст тут зайвий
- Значення потрібне **одному-двом** близьким компонентам: props.
- Компонент **презентаційний** (картка, статистика, список). З props його легко перевикористати з будь-якими даними (наприклад, статистика лише одного каталогу), а з контекстом він прив'язаний до одного джерела.
- Компонент-**форма** повідомляє «збережи» через callback-prop (`onSave`). Що робити після збереження (закрити модалку, прокрутити список), вирішує батько, а не форма. Такий prop форма використовує сама, тож це не прокидання.
- Стан потрібен лише одному піддереву: тримай його в корені цього піддерева.

Prop drilling — це саме **транзит**: компонент отримує prop лише для того, щоб віддати його далі. Якщо компонент сам має дані (наприклад, читає їх із контексту) і передає їх своїй дитині, це звичайний потік даних, а не прокидання.

### 7.3. Чого Context не вміє
- **Немає селекторів.** Компонент не може підписатися на частину значення: змінилося хоч одне поле — ре-рендеряться всі споживачі. Для великого глобального стану, з якого різні компоненти читають різні шматки, беруть Zustand або Redux (Дні 17–18): вони мають селектори.
- **Часті зміни** (позиція миші, текст поля під час набору, таймер) у контексті ре-рендерять усіх споживачів на кожну зміну.
- **Контекст — не менеджер стану.** Він лише доставляє значення (dependency injection). Сам стан живе в `useState` / `useReducer` провайдера чи в сховищі. Дані з сервера — окрема тема: TanStack Query (День 15).

### 7.4. Як обрати
| Ситуація | Інструмент |
|---|---|
| значення потрібне дитині чи онуку | props |
| проміжний компонент лише «тримає місце» для вмісту | `children` або prop-слот з JSX |
| значення потрібне багатьом компонентам на різній глибині і змінюється рідко (тема, мова, користувач) | Context |
| складний спільний стан піддерева | reducer + два контексти (розділ 6) |
| великий глобальний стан, різні компоненти читають різні частини | Zustand / Redux (Дні 17–18) |
| дані з сервера | TanStack Query (День 15) |

### Модель мислення
Props — явний дріт від джерела до отримувача. Context — неявний канал: зручний, але приховує, хто від чого залежить. Тому за замовчуванням props, а контекст — коли дріт проходить крізь компоненти, яким він не потрібен.

### Типові пастки
**1. Один `AppContext` на все** (тема, користувач, кошик, фільтри). Зміна будь-чого ре-рендерить усіх споживачів. Діли контексти за змістом і частотою змін.

**2. Контекст для презентаційного компонента**, якого зручніше годувати через props (7.2).

**3. Контекст замість підйому стану на один рівень.** Якщо дані потрібні двом сусідам, потрібен спільний батько і props (День 3).

Документація: https://react.dev/learn/passing-data-deeply-with-context#before-you-use-context , https://react.dev/learn/passing-data-deeply-with-context#use-cases-for-context

---

## 8. Кнопка-перемикач: `aria-pressed`
Кнопка, яка вмикає й вимикає режим («жирний», «тільки улюблені», «компактний вигляд»), має для скрінрідера стан «натиснута / ні». Його передає атрибут `aria-pressed`. На Дні 3 саме так зроблено кнопки фільтра через prop `pressed` у твоєму `Button`.
```tsx
<button type="button" aria-pressed={isCompact} onClick={toggleDensity}>
  <span aria-hidden="true">↕</span>
  Компактний режим
</button>
```
- `aria-pressed={true}` або `{false}`: скрінрідер оголосить «Компактний режим, кнопка-перемикач, натиснута».
- **Підпис не змінюється** разом зі станом (MDN: «Do not change the contents of the label on a toggle when the state changes»). Стан передає `aria-pressed`, а не текст. Якщо хочеться змінювати текст («Увімкнути» / «Вимкнути»), тоді `aria-pressed` не ставлять узагалі.
- Декоративна іконка чи емодзі — з `aria-hidden="true"`, щоб скрінрідер не читав її назву.
- Стан має бути видно й очима (наприклад, інший `variant` кнопки), а не лише скрінрідеру.

### Пастка
```tsx
<button type="button" aria-pressed={isCompact}>
  {isCompact ? 'Звичайний режим' : 'Компактний режим'}     {/* ❌ змінюються і текст, і стан */}
</button>
<button type="button" aria-pressed={isCompact}>
  Компактний режим                                         {/* ✅ сталий підпис, стан в aria-pressed */}
</button>
```

Документація: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-pressed

---

## Підсумок: що обрати
| Ситуація | Рішення |
|---|---|
| значення потрібне глибоко, а проміжним компонентам — ні | Context |
| значення потрібне дитині чи онуку | props |
| проміжний компонент лише обгортає вміст | `children` |
| провайдер у React 19 | `<Ctx value={…}>`, не `<Ctx.Provider>` |
| читання контексту в нашому проєкті | `use(Ctx)` усередині власного хука `useX()` |
| немає розумного значення за замовчуванням | `createContext<T \| null>(null)` + хук із `throw` |
| де лежить код | контекст + хук у `.ts`, провайдер у `.tsx` (`react-refresh/only-export-components`) |
| стан і дії для піддерева | reducer + два контексти, стабільний `dispatch` |
| значення має вплинути на DOM поза React (`<html>`) | ефект у провайдері |
| великий глобальний стан із селекторами | Zustand / Redux (Дні 17–18) |
