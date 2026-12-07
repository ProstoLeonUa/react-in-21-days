# День 7. Теорія: custom hooks, `useReducer` і зовнішні сховища

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-x` / `eslint-plugin-react-dom` 5.

> Приклади в теорії навмисно про інші сутності (`Product`, кошик, профіль, розмір вікна), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow:
- задачі живуть у `useState` і дзеркаляться в `localStorage` ефектом;
- шаблони вантажаться ефектом прямо в `TaskTemplates`;
- гаряча клавіша N зроблена ефектом і `useEffectEvent` в `App`;
- п'ять обробників в `App` кожен по-своєму викликають `setTasks`.

Проблеми: `App` «товстий», логіку не можна перевикористати, а дві відкриті вкладки перезаписують задачі одна одної. Сьогодні виносимо логіку з компонентів у **власні хуки** і **reducer**, а `localStorage` робимо зовнішнім сховищем, на яке компоненти **підписуються**.

1. Правила хуків і чому вони існують
2. Власні хуки: спільна логіка, а не спільний стан
3. Дизайн API хука: що приймати і що повертати
4. `useReducer`: усі зміни стану в одній чистій функції
5. Дії як discriminated union і перевірка вичерпності через `never`
6. `useSyncExternalStore`: підписка на зовнішнє джерело (і як на ньому побудовані Zustand і Redux)
7. `localStorage` як зовнішнє сховище: знімок-рядок і синхронізація вкладок
8. Мережа як зовнішнє джерело і live-регіон `role="status"`

## Додаткова література й документація
**React (основне, читати по порядку):**
- Правила хуків: https://react.dev/reference/rules/rules-of-hooks
- Як React зіставляє хуки зі станом (deep dive «How does React know which state to return?»): https://react.dev/learn/state-a-components-memory
- Власні хуки (**головне читання дня**): https://react.dev/learn/reusing-logic-with-custom-hooks
- Reducer: https://react.dev/learn/extracting-state-logic-into-a-reducer (наприкінці челендж «Implement useReducer from scratch»)
- Довідник `useReducer`: https://react.dev/reference/react/useReducer
- Довідник `useSyncExternalStore`: https://react.dev/reference/react/useSyncExternalStore
- Підписка на зовнішнє сховище замість ефекту: https://react.dev/learn/you-might-not-need-an-effect#subscribing-to-an-external-store
- Довідник `useEffectEvent` (повтор з Дня 5, тепер усередині хуків): https://react.dev/reference/react/useEffectEvent
- Dan Abramov, «Why Do React Hooks Rely on Call Order?»: https://overreacted.io/why-do-hooks-rely-on-call-order/

**ESLint-правила, які сьогодні спрацюють:**
- `react-hooks/rules-of-hooks`: https://react.dev/reference/eslint-plugin-react-hooks/lints/rules-of-hooks
- `@typescript-eslint/prefer-optional-chain`: https://typescript-eslint.io/rules/prefer-optional-chain/

**TypeScript:**
- Discriminated unions: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions
- Перевірка вичерпності через `never`: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking
- Generics: https://www.typescriptlang.org/docs/handbook/2/generics.html

**MDN:**
- Подія `storage`: https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event
- Конструктор `StorageEvent`: https://developer.mozilla.org/en-US/docs/Web/API/StorageEvent/StorageEvent
- `navigator.onLine`: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine ; подія `offline`: https://developer.mozilla.org/en-US/docs/Web/API/Window/offline_event
- Роль `status` (live-регіон): https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role

**Архітектура дій:** Redux style guide, «Model Actions as Events, Not Setters»: https://redux.js.org/style-guide/#model-actions-as-events-not-setters

**Vue для порівняння:** mixins: https://v2.vuejs.org/v2/guide/mixins.html ; `Vue.observable`: https://v2.vuejs.org/v2/api/#Vue-observable ; мутації Vuex 3 (версія для Vue 2): https://v3.vuex.vuejs.org/guide/mutations.html

---

## 1. Правила хуків і чому вони існують

### 1.1. Два правила
Хук — це функція, ім'я якої починається з `use`. Бувають вбудовані (`useState`, `useEffect`, `useRef`…) і власні (розділ 2). Для всіх діють два правила:
1. **Тільки на верхньому рівні.** Не викликай хуки в умовах, циклах, після умовного `return`, в обробниках подій, у `try/catch` і у функціях, які передаєш у `useEffect`, `useReducer` чи `useMemo`.
2. **Тільки з React-функцій:** з компонентів або з власних хуків, а не зі звичайних функцій-утиліт.

Обидва правила перевіряє лінтер: `react-hooks/rules-of-hooks` (у нашому конфігу ще й `react-x/rules-of-hooks`), рівень **error**.

### 1.2. Чому: React упізнає хуки за порядком виклику
У хуків немає імен. React зберігає дані хуків компонента як список «комірок» і на кожному рендері роздає їх **за порядком**: перший виклик хука отримує комірку 0, другий — комірку 1 і так далі.

```
Рендер 1:  useState('Олена') → комірка 0    useState(25) → комірка 1    useEffect → комірка 2
Рендер 2:  перший хук пропущено (умова)     useState(25) → комірка 0 ❌ отримає 'Олена'
```
Щойно на якомусь рендері хук пропущено, усі наступні «з'їжджають» і читають чужі дані. React у режимі розробки це помітить і впаде з помилкою на зразок `Rendered fewer hooks than expected. This may be caused by an accidental early return statement`. Краще, щоб лінтер зловив проблему ще до запуску.

### 1.3. Приклади: неправильно → правильно
**а) Хук після раннього `return`.**
```tsx
// ❌ при profile === null хуків 0, інакше 1: порядок «пливе»
export function ProfileCard({ profile }: { profile: Profile | null }) {
  if (profile === null) return <p>Гість</p>
  const [isExpanded, setIsExpanded] = useState(false)
  // …
}
// ✅ спершу всі хуки, потім умови
export function ProfileCard({ profile }: { profile: Profile | null }) {
  const [isExpanded, setIsExpanded] = useState(false)
  if (profile === null) return <p>Гість</p>
  // …
}
```
Саме тому на Дні 6 `useImperativeHandle` у `TaskList` стоїть до раннього `return` з «Задач немає».

**б) Умову переносимо всередину, а хук викликаємо завжди.**
```tsx
if (isTracking) useWindowWidth()                 // ❌ хук під умовою
const width = useWindowWidth()                    // ✅ хук завжди
const shownWidth = isTracking ? width : null      //    а умова — над результатом
```

**в) Хук у циклі → окремий компонент.**
```tsx
// ❌ кількість хуків залежить від довжини масиву
products.map((p) => { const [qty, setQty] = useState(1); /* … */ })
// ✅ кожен елемент — компонент зі своїм станом (useState усередині ProductRow)
products.map((p) => <ProductRow key={p.id} product={p} />)
```

### Vue 2 → React
```js
// Vue 2: стан має ІМЕНА, порядок оголошення неважливий
data() { return { name: 'Олена', age: 25 } }
```
```tsx
// React: стан ідентифікується ПОРЯДКОМ викликів
const [name, setName] = useState('Олена')  // хук №0
const [age, setAge] = useState(25)         // хук №1
```

**Різниця в моделі мислення.** У Vue 2 компонент — це об'єкт, а реактивність прив'язана до імен властивостей (`this.name`). Тому `data`, `computed` і `watch` можна оголошувати в будь-якому порядку, і «правил викликів» немає. У React функція компонента виконується на кожен рендер, а React зіставляє виклики хуків з їхніми даними лише за номером. Звідси обидва правила: порядок має бути однаковим на кожному рендері, і викликати хуки можна лише там, де React «веде облік», тобто під час рендеру компонента чи хука.

### Пастки Vue-розробника
**1. «Підключити» хук за умовою, як `v-if` чи умовний mixin.** Хук викликається завжди, а умова застосовується до результату або передається параметром (приклад «б»).

**2. Хук в обробнику події.**
```tsx
// ❌ хуки — тільки під час рендеру
<button type="button" onClick={() => { const [n, setN] = useState(0) }}>+</button>
```
```tsx
// ✅ хук на верхньому рівні, а в обробнику — сеттер
const [n, setN] = useState(0)
<button type="button" onClick={() => { setN((v) => v + 1) }}>+</button>
```

**3. Функція з хуком без префікса `use`.** Функцію `function getWidth() { return useSyncExternalStore(…) }` лінтер не впізнає як хук і не перевірить, де її викликають. Якщо функція викликає хук, вона сама хук і має називатися на кшталт `useWindowWidth`.

Документація: https://react.dev/reference/rules/rules-of-hooks , https://react.dev/learn/state-a-components-memory (deep dive «How does React know which state to return?»), https://overreacted.io/why-do-hooks-rely-on-call-order/

---

## 2. Власні хуки: спільна логіка, а не спільний стан

### 2.1. Ідея і навіщо
Власний хук (custom hook) — звичайна функція, ім'я якої починається з `use` і яка всередині викликає інші хуки. Він виносить з компонента повторювану логіку зі станом, ефектами чи підписками і дає їй ім'я. Після цього компонент описує, **що** йому потрібно, а не **як** це зробити:
```tsx
const width = useWindowWidth()   // «мені потрібна ширина вікна»; слухач resize і cleanup сховані в хуку
```
Результат: компоненти стають «тонкими», а логіку можна перевикористати і протестувати окремо (`renderHook`, День 28).

### 2.2. Хук чи звичайна функція
| Логіка | Що це | Приклад |
|---|---|---|
| не викликає жодного хука | звичайна функція **без** `use`, лежить в `utils/` | `formatPrice(p)`, `getNextId(items)`, type guards |
| викликає хоча б один хук | власний хук **з** `use` | `useWindowWidth()`, `useDebouncedValue(v, 300)` |

react.dev радить: якщо функція не викликає хуків, не давай їй префікс `use`. Префікс сигналізує і людині («тут діють правила хуків»), і лінтеру.

### 2.3. Головна властивість: кожен виклик має свій стан
Хуки ділять **логіку** (код), а не **дані**. Кожен виклик хука отримує окремі комірки стану в тому компоненті, який його викликав:
```tsx
export function useToggle(initial = false): [boolean, () => void] {
  const [isOn, setIsOn] = useState(initial)
  return [isOn, () => { setIsOn((v) => !v) }]
}
function FaqPage() {
  const [isShippingOpen, toggleShipping] = useToggle()   // свій стан
  const [isReturnsOpen, toggleReturns] = useToggle()     // інший, незалежний стан
  // …
}
```
Два різні компоненти, що викликають `useToggle()`, теж нічого не ділять: у кожного свій `isOn`.

**А якщо хук читає зовнішнє джерело?** Наприклад, `localStorage` чи `navigator.onLine` через `useSyncExternalStore` (розділ 6). Тоді всі виклики показують **те саме**, але не тому, що хук ділить стан. У кожного виклику своя **підписка** на одне спільне джерело правди. Ось два варіанти «хука для `localStorage`», викликані з тим самим ключем у двох компонентах:

| Реалізація | Що бачать два компоненти |
|---|---|
| `useState` + ефект запису | у кожного **своя копія** в стані; зміну в одному інший не бачить до перезавантаження |
| `useSyncExternalStore` + подія `storage` | обидва підписані на **одне** сховище; зміну бачать обидва (і інші вкладки) |

Справжній спільний стан у React роблять інакше: підйомом стану (День 3), через Context (День 8) або зовнішній стор (розділ 6, Дні 17–18).

### 2.4. Приклади
**а) Хук зі станом і ефектом, generic `<T>`: значення із затримкою.**
```tsx
export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => { setDebounced(value) }, delay)
    return () => { window.clearTimeout(id) }   // нове value раніше за delay → старий таймер скасовано
  }, [value, delay])
  return debounced
}
// const query = useDebouncedValue(search, 300)   → T = string виведено з аргументу
```

**б) Хук, що приймає функцію: `useEffectEvent` всередині.**
```tsx
export function useInterval(onTick: () => void, delay: number): void {
  const tick = useEffectEvent(onTick)                 // завжди найсвіжіша версія колбека
  useEffect(() => {
    const id = window.setInterval(() => { tick() }, delay)
    return () => { window.clearInterval(id) }
  }, [delay])                                          // перезапуск лише коли змінилась затримка
}
// useInterval(() => { setSeconds((s) => s + 1) }, 1000)   ← інлайн-стрілка нова на кожен рендер, і це ок
```
Чому не покласти `onTick` у залежності: викликач майже завжди передає інлайн-стрілку, а вона **нова на кожен рендер**. Тоді ефект перезапускався б після кожного рендеру: таймер щоразу скидався б. У хука, що вантажить дані, вийшов би нескінченний цикл: «завантажив → `setState` → рендер → нова функція → завантажив знову». А якщо прибрати `onTick` із залежностей через `eslint-disable`, отримаєш застаріле замикання (День 5). Рецепт react.dev «Passing event handlers to custom Hooks»: загорни колбек у `useEffectEvent` і викликай його **всередині ефекту**. Effect Event не має стабільної ідентичності, тому в залежності його не кладуть, і лінтер про це знає.

Межа з довідника `useEffectEvent`: не ховай так значення, від якого **має** залежати перезапуск. Правило: те, що визначає, **коли** перезапускати ефект (`delay`), іде в залежності. А те, **що зробити**, коли щось сталося (`onTick`), загортаємо в Effect Event.

**в) Ланцюжок хуків: результат одного стає аргументом іншого.**
```tsx
const [search, setSearch] = useState('')
const query = useDebouncedValue(search, 300)     // хук 1
const isWide = useWindowWidth() > 768             // хук 2 (розділ 6)
```
Mixins так не вміють: вони нічого не повертають, а «підмішують» поля в `this`.

### 2.5. Чого не робити: хуки «життєвого циклу»
```tsx
// ❌ Vue-звичка: mounted як хук; лінтер не бачить залежностей fn
function useMount(fn: () => void) { useEffect(() => { fn() }, []) }
// ✅ хук за призначенням, з чесними залежностями всередині
useChatConnection(roomId)
```
react.dev прямо каже, що власні хуки «життєвого циклу» на зразок `useMount` погано вписуються в модель React. Назва хука має говорити, **що** він дає (`useWindowWidth`, `useDebouncedValue`), а не **коли** спрацьовує.

### Vue 2 → React
```js
// Vue 2: mixin «підмішує» data, хуки і методи в this
export const windowWidthMixin = {
  data() { return { width: window.innerWidth } },
  mounted() { window.addEventListener('resize', this.onResize) },
  beforeDestroy() { window.removeEventListener('resize', this.onResize) },
  methods: { onResize() { this.width = window.innerWidth } },
}
export default { mixins: [windowWidthMixin] }   // звідки this.width? з компонента не видно
```
```tsx
// React: хук — явний виклик функції з явним результатом
const width = useWindowWidth()
```

| Проблема mixins | Як із хуками |
|---|---|
| неявне джерело: звідки `this.width`? | явний виклик, змінну називаєш сам |
| конфлікт імен (два mixins з `data.width`) | `const a = useX(); const b = useX()`: конфліктів немає |
| не можна підмішати двічі з різними параметрами | хук можна викликати скільки завгодно разів з різними аргументами |
| mixins не передають дані один одному | результат одного хука — аргумент іншого (приклад «в») |

**Різниця в моделі мислення.** Mixin зливає об'єкти опцій у компонент, а хук — це **виклик функції** під час рендеру. Тому все, що дає хук, видно в коді компонента, а стан хука належить компоненту, який його викликав.

### Пастки Vue-розробника
**1. Очікувати, що хук ділить стан між компонентами**, як mixin з `Vue.observable` чи Vuex. Кожен виклик має свої комірки (2.3). Для спільних даних потрібен спільний власник: батько, Context або зовнішнє сховище.

**2. Колбек-параметр у залежностях ефекту хука.**
```tsx
useEffect(() => { /* … */ onTick() }, [onTick, delay])   // ❌ інлайн-стрілка → перезапуск щорендеру
const tick = useEffectEvent(onTick)                        // ✅
useEffect(() => { /* … */ tick() }, [delay])
```

**3. Хуки життєвого циклу** (`useMount`, `useUpdate`) замість хуків за призначенням (2.5).

**4. Префікс `use` у функції без хуків** (`useFormatPrice`). Лінтер почне застосовувати до неї правила хуків, і її вже не можна буде викликати в циклі чи обробнику.

Документація: https://react.dev/learn/reusing-logic-with-custom-hooks (розділи «Custom Hooks let you share stateful logic, not state itself» і «Passing event handlers to custom Hooks»), https://react.dev/reference/react/useEffectEvent

---

## 3. Дизайн API хука: що приймати і що повертати

### 3.1. Що повертати
| Повертає | Коли обирати | Приклади |
|---|---|---|
| нічого (`void`) | хук лише синхронізує щось зовнішнє | `useEffect`, `useInterval(onTick, ms)` |
| одне значення | одна відповідь на одне питання | `useId()`, `useWindowWidth()`, `useDebouncedValue(v, ms)` |
| кортеж `[значення, функція]` | рівно два елементи «як у `useState`», і викликач сам їх називає (часто кілька разів в одному компоненті) | `useState`, `useReducer`, `useTransition`, `useToggle` |
| об'єкт | три і більше полів, необов'язкові поля або поля, які зручніше читати за назвою | TanStack Query `useQuery` → `{ status, data, error, … }` |

Кортеж підходить для пари, бо його легко перейменувати при деструктуризації:
```tsx
const [cart, setCart] = useCart()                       // кортеж: імена обираєш сам
const { value: cart, setValue: setCart } = useCart()    // об'єкт: перейменування багатослівне
```
Для трьох і більше полів краще об'єкт: порядок у кортежі крихкий (`const [data, , error] = …`), а поля об'єкта самі себе документують.

**Кортежу потрібен явний тип результату.** Без нього TypeScript виведе не кортеж, а масив з union-елементів:
```tsx
function useToggle(initial = false) {
  // …
  return [isOn, toggle]     // ❌ тип (boolean | (() => void))[]: після деструктуризації toggle() — помилка TS
}
function useToggle(initial = false): [boolean, () => void] {   // ✅ явний кортеж
```
Альтернатива — `return [isOn, toggle] as const`, але в курсі пишемо явний тип результату.

### 3.2. Об'єкт-результат як discriminated union
Якщо хук повертає стан запиту чи процесу, не роби набір незалежних прапорців. Зроби union з полем-дискримінантом, як `TemplatesState` на Дні 5, і неможливі комбінації зникнуть:
```ts
// ❌ можна отримати isUploading: true і url одночасно
interface UploadState { isUploading: boolean; progress?: number; url?: string; error?: string }
// ✅ кожен варіант має рівно свої поля
type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number }
  | { status: 'done'; url: string }
  | { status: 'failed'; message: string }
```
Такий тип може бути generic: `type Result<T> = { ok: true; value: T } | { ok: false; error: string }`. Тоді один хук обслуговує будь-які дані, а викликач звужує тип через `if (result.ok)`.

### 3.3. Що приймати
- **1–2 обов'язкові параметри** передавай позиційно: `useDebouncedValue(search, 300)`.
- **3 і більше або необов'язкові** — об'єктом опцій: `useChatRoom({ serverUrl, roomId, onReceiveMessage })` (приклад з react.dev).
- **Функцію-параметр**, яку викликає ефект, загортай усередині в `useEffectEvent` (2.4 «б»).
- **Generic `<T>`** став, якщо хуку байдуже, які дані. TypeScript виведе `T` з аргументів: `useDebouncedValue(search, 300)` → `T = string`.
- **Дані ззовні** (JSON, сховище, URL) мають тип `unknown` (День 5). Вивести з них `T` неможливо, а `as` писати не можна. Тому хук приймає **type guard** `(value: unknown) => value is T`: з нього TypeScript виведе `T`, а в рантаймі хук перевірить дані.
  ```ts
  export function useQueryParam<T>(name: string, fallback: T, isValid: (value: unknown) => value is T): T
  // const page = useQueryParam('page', 1, isPositiveNumber)   → T = number
  ```

### 3.4. Стан, прив'язаний до ключа: як «скинути» результат без ефекту
Хук отримує **ключ** (id, категорію, рядок пошуку) і зберігає для нього результат. Коли ключ змінюється, старий результат стає чужим. Vue-звичка тут — `watch: { listId() { this.selection = [] } }`. Дослівний переклад у React — `setState` в ефекті «при зміні ключа». Але так буде зайвий рендер зі старими даними і помилка лінтера `react-hooks/set-state-in-effect` (День 5, розділ 2.4).

Краще зберігати результат **разом із ключем**, для якого його отримано, і під час рендеру перевіряти, чи результат «наш»:
```tsx
interface Selection { listId: string; ids: number[] }

export function useSelection(listId: string) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const selectedIds = selection?.listId === listId ? selection.ids : []   // чужий ключ → порожньо
  const toggle = (id: number) => {
    const ids = selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]
    setSelection({ listId, ids })                                          // запам'ятали разом з ключем
  }
  return { selectedIds, toggle }
}
```
Змінився `listId`, і вже на **тому самому** рендері `selection.listId !== listId`, тож вибір порожній. Без ефекту і без зайвого рендеру. Так само працює з асинхронними даними: зберігай `{ key, … результат }`. Якщо збережений ключ не дорівнює поточному, результату для цього ключа ще немає, тобто йде «завантаження».

Дві деталі:
- Пиши `selection?.listId === listId`, а не `selection !== null && selection.listId === listId`: цього вимагає ESLint `@typescript-eslint/prefer-optional-chain`. TypeScript при цьому розуміє, що в гілці «так» `selection` не `null`, бо `listId` має тип `string`, а не `undefined`. Те саме з `if (selection?.listId !== listId) return …`: після такого раннього `return` `selection` вже не `null`.
- Ще один відомий спосіб — скинути весь стан компонента через `key` (День 3). Але хук не керує `key` свого компонента, тому всередині хука використовують «результат + ключ».

### Vue 2 → React
У Vue 2 mixin нічого не повертає, а додає поля в `this`, і їхні назви диктує mixin. Хук **повертає** значення, тож форму API (`void`, значення, кортеж чи об'єкт) обирає автор хука, а імена змінних — викликач.

### Пастки Vue-розробника
**1. Кортеж без явного типу результату**: `(A | B)[]` замість `[A, B]` (3.1).

**2. Незалежні прапорці замість union** (3.2).

**3. Довгий ряд позиційних параметрів.** Виклик `useFetch(url, true, false, 300)` нечитабельний. Від трьох параметрів переходь на об'єкт опцій.

**4. `watch` на ключ → `setState` в ефекті.** Обчислюй під час рендеру (3.4).

Документація: https://react.dev/learn/reusing-logic-with-custom-hooks , https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes , https://www.typescriptlang.org/docs/handbook/2/generics.html

---

## 4. `useReducer`: усі зміни стану в одній чистій функції

### 4.1. Ідея і навіщо
Коли стан змінюється багатьма способами (додати, видалити, змінити кількість, очистити), логіка оновлень розповзається по обробниках, і в кожного свій `setItems(…)`. Щоб зрозуміти, як може змінитися кошик, доводиться читати весь компонент. `useReducer` збирає **всі переходи** в одну функцію-reducer `(стан, дія) => новий стан`, а обробники лише повідомляють, **що сталося**:
```tsx
const [items, dispatch] = useReducer(cartReducer, [])   // reducer і початковий стан
dispatch({ type: 'added', product })                    // «користувач додав товар»
```

### 4.2. Три частини
| Частина | Що це | Правила |
|---|---|---|
| стан | поточне значення | не мутується |
| дія (action) | об'єкт «що сталося»: `{ type: 'added', product }` | мінімум даних; `type` — подія в минулому часі (`added`, `removed`), а не сеттер (`setItems`) |
| reducer | чиста функція `(state, action) => newState` | без мутацій і побічних ефектів (`fetch`, `localStorage`, таймери, `Math.random()`, `Date.now()`): однакові вхідні дані → однаковий результат |

Чому дія — подія, а не сеттер: дія `{ type: 'setItems', items }` знову переносить логіку в обробник, а reducer нічого не вирішує. Дія `{ type: 'removed', productId }` каже, що сталося, а як змінити стан, вирішує reducer. Redux style guide називає це «Model Actions as Events, Not Setters».

### 4.3. Приклад: кошик
```ts
// cartReducer.ts: чистий TypeScript, React тут не потрібен
export function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'added':
      return [...items, { product: action.product, quantity: 1 }]
    case 'removed':
      return items.filter((item) => item.product.id !== action.productId)
    case 'quantityChanged':
      return items.map((item) =>
        item.product.id === action.productId ? { ...item, quantity: action.quantity } : item,
      )
    case 'cleared':
      return []
    // default з перевіркою вичерпності — розділ 5
  }
}
```
Тип `CartAction` описано в розділі 5. Компонент:
```tsx
export function ProductCard({ product }: { product: Product }) {
  const [items, dispatch] = useReducer(cartReducer, [])
  return (
    <button type="button" onClick={() => { dispatch({ type: 'added', product }) }}>
      У кошик ({items.length})
    </button>
  )
}
```

### 4.4. Початковий стан і лінива ініціалізація
```tsx
useReducer(cartReducer, [])                     // готове значення
useReducer(cartReducer, null, loadSavedCart)    // ✅ React викличе loadSavedCart(null) ОДИН раз
useReducer(cartReducer, loadSavedCart())        // ❌ loadSavedCart() виконується на КОЖЕН рендер
```
Третій аргумент `init` працює як `useState(() => …)` (День 5): React викличе `init(initialArg)` лише на першому рендері. Якщо `init` не потребує даних, другим аргументом передають `null`, як радить довідник react.dev.

### 4.5. `dispatch`
- **Стабільна ідентичність:** та сама функція на кожному рендері (так у довіднику react.dev). Її можна передавати дітям і не вказувати в залежностях ефектів.
- **Стан — знімок** (День 2): після `dispatch` змінна `items` у тому ж обробнику ще стара. Нове значення з'явиться в наступному рендері.
- **Черга:** кілька `dispatch` поспіль виконуються по черзі, і кожен виклик reducer отримує результат попереднього, як функція-оновлювач `setX((prev) => …)`. Три `dispatch({ type: 'added', … })` дадуть три товари.
- **StrictMode** у режимі розробки викликає reducer (і `init`) **двічі** на кожну дію, щоб знайти нечистоту. Чистий reducer обидва рази поверне той самий результат, і нічого не подвоїться. Нечистий видно одразу: `items.push` додасть товар двічі, а `console.log` у reducer надрукує два рядки на одну дію.

### 4.6. `useState` чи `useReducer`
| | `useState` | `useReducer` |
|---|---|---|
| обсяг коду | менше | більше: тип дій і reducer |
| читабельність | добра, поки оновлень мало | краща, коли оновлень багато: усі переходи в одному місці |
| налагодження | хто зламав стан? шукай по всіх обробниках | тимчасовий `console.log(action)` у reducer бачить кожну зміну |
| тестування | логіка всередині компонента | reducer — чиста функція, тестується без React (День 28) |

Порада react.dev: якщо через неправильні оновлення стану часто трапляються баги, а логіка розкидана по обробниках, переходь на reducer. Обидва хуки можна поєднувати: `useReducer` для списку, `useState` для прапорця «модалка відкрита».

### 4.7. Reducer не залежить від того, де живе стан
`useReducer` — це, по суті, `useState` + reducer. Так розв'язується челендж react.dev «Implement useReducer from scratch»:
```tsx
function useMyReducer<S, A>(reducer: (state: S, action: A) => S, initial: S): [S, (action: A) => void] {
  const [state, setState] = useState(initial)
  const dispatch = (action: A) => { setState((current) => reducer(current, action)) }
  return [state, dispatch]
}
```
Звідси важливий висновок: **reducer — це просто функція**, і йому байдуже, хто зберігає стан. Той самий `cartReducer` працює з `useReducer`, з будь-яким сеттером, що приймає функцію-оновлювач (`setX((current) => cartReducer(current, action))`), і з Redux (День 18). Так влаштовані сторі: сховище тримає стан, а reducer описує переходи. Одна відмінність: `dispatch` з `useReducer` стабільний, а саморобний `dispatch` — нова функція на кожен рендер. На Днях 8–9 це стане важливим.

### Vue 2 → React
```js
// Vuex (Vue 2): mutations МУТУЮТЬ state; стор глобальний
mutations: {
  added(state, product) { state.items.push({ product, quantity: 1 }) },
  removed(state, productId) { state.items = state.items.filter((i) => i.product.id !== productId) },
},
// this.$store.commit('added', product)
```
```tsx
// React: reducer ПОВЕРТАЄ новий стан; useReducer живе в компоненті
case 'added':
  return [...items, { product: action.product, quantity: 1 }]
// dispatch({ type: 'added', product })
```

**Різниця в моделі мислення.**
- Мутація у Vuex змінює реактивний об'єкт, і Vue сам бачить, що змінилось. Reducer повертає **новий** об'єкт, а React порівнює старий і новий стан за посиланням (`Object.is`, День 2).
- Vuex — глобальний стор, а `useReducer` — локальний стан **одного** компонента. Ближчим до модуля Vuex він стане разом із Context (День 8) або в Redux (День 18).
- `commit('added', product)` має два аргументи: тип і payload. `dispatch` отримує **один** об'єкт `{ type, …payload }`, який TypeScript перевіряє як union (розділ 5).
- Прямого аналога асинхронних Vuex `actions` у `useReducer` немає. Асинхронна робота живе в обробниках, ефектах чи хуках, а в `dispatch` потрапляє вже результат.

### Пастки Vue-розробника
**1. Мутація в reducer (звичка з Vuex).**
```ts
case 'added': items.push(newItem); return items   // ❌ те саме посилання → React не перерендерить; StrictMode додасть двічі
case 'added': return [...items, newItem]          // ✅
```
**2. Побічні ефекти в reducer:** `localStorage.setItem`, `fetch`, `Date.now()` для id. Reducer лише обчислює. id можна обчислити із самого стану чистою функцією (наприклад, «максимальний id + 1») або отримати в дії від обробника.

**3. Дії-сеттери** (`{ type: 'setItems', items }`): логіка повертається в обробники (4.2).

**4. Читати стан одразу після `dispatch`.** Він ще старий (4.5).

**5. Забутий `return` у `case`**: виконання «провалюється» в наступний `case`. У нашому `tsconfig` увімкнено `noFallthroughCasesInSwitch`, тож TypeScript підкаже.

Документація: https://react.dev/learn/extracting-state-logic-into-a-reducer , https://react.dev/reference/react/useReducer , https://redux.js.org/style-guide/#model-actions-as-events-not-setters

---

## 5. Дії як discriminated union і перевірка вичерпності через `never`

### 5.1. Union дій
Кожен варіант дії має **літеральний** `type` (дискримінант) і власні поля. Тип оголошується через `type`, бо це union (ESLint `consistent-type-definitions`):
```ts
export type CartAction =
  | { type: 'added'; product: Product }
  | { type: 'removed'; productId: number }
  | { type: 'quantityChanged'; productId: number; quantity: number }
  | { type: 'cleared' }
```
У `switch (action.type)` TypeScript звужує тип: усередині `case 'removed'` існує `action.productId`, а в `case 'cleared'` інших полів, крім `type`, немає. А в місці виклику неправильна дія не скомпілюється:
```ts
dispatch({ type: 'removed' })
// ❌ Property 'productId' is missing in type '{ type: "removed"; }' but required in type '{ type: "removed"; productId: number; }'.
dispatch({ type: 'remove', productId: 7 })     // ❌ описка в type
dispatch({ type: 'cleared', productId: 7 })    // ❌ зайве поле (excess property check)
```

### 5.2. Перевірка вичерпності через `never`
Тип `never` означає «такого значення не може бути». Якщо `switch` обробив усі варіанти union, то в `default` у змінній `action` не лишилось жодного варіанта, і TypeScript звужує її до `never`. Запиши її в змінну типу `never`:
```ts
default: {
  const unknownAction: never = action
  throw new Error(`Невідома дія: ${JSON.stringify(unknownAction)}`)
}
```
Поки всі `case` на місці, код компілюється. Але якщо хтось додасть у `CartAction` варіант `{ type: 'couponApplied'; code: string }` і забуде `case`, TypeScript одразу вкаже на `default`:
```
Type '{ type: "couponApplied"; code: string; }' is not assignable to type 'never'.
```
Помилка називає саме ту дію, яку забули обробити.

Чому код саме такий:
- **`throw`**: у рантаймі невідома дія все ж може прийти (дані з JSON, `as` десь у коді), і краще впасти з повідомленням, ніж мовчки зламати стан.
- **Змінна використана в повідомленні**, інакше `noUnusedLocals` скаже, що її ніхто не читає.
- **`JSON.stringify`**: підставити об'єкт у шаблонний рядок напряму не дасть ESLint `restrict-template-expressions`.
- **Фігурні дужки** `default: { … }`: оголошувати `const` у `case` без блоку забороняє ESLint `no-case-declarations`.

У проєктах трапляються ще два способи: функція `assertNever(value: never): never` в утилітах або ESLint-правило `@typescript-eslint/switch-exhaustiveness-check` (у нашому конфігу воно не ввімкнене).

### 5.3. Той самий прийом при рендері за статусом
```tsx
function UploadStatus({ state }: { state: UploadState }) {
  switch (state.status) {
    case 'idle':
      return null
    case 'uploading':
      return <progress value={state.progress} max={100} />
    case 'done':
      return <a href={state.url}>Файл</a>
    case 'failed':
      return <p role="alert">{state.message}</p>
    default: {
      const unknownState: never = state
      throw new Error(`Невідомий стан: ${JSON.stringify(unknownState)}`)
    }
  }
}
```

### Vue 2 → React
```js
// Vuex: тип мутації — рядок; описку видно лише в рантаймі
this.$store.commit('remove', 7)   // консоль: [vuex] unknown mutation type: remove
```
```ts
// React + TS: описка, забутий payload чи забутий case — помилка компіляції
dispatch({ type: 'removed', productId: 7 })
```

**Різниця в моделі мислення.** У Vuex `commit` і мутацію пов'язує рядок, і помилки видно лише під час виконання. Union дій робить цей зв'язок **типом**: TypeScript перевіряє і місце виклику (`dispatch`), і reducer (чи є всі `case`).

### Пастки Vue-розробника
**1. Широкий тип дії.**
```ts
interface CartAction { type: string; productId?: number; product?: Product }   // ❌ звуження немає, усе необов'язкове
type CartAction = { type: 'removed'; productId: number } | { type: 'cleared' } // ✅ union
```
**2. `default: return state`, що мовчки ігнорує невідому дію.** Локальний reducer знає всі свої дії, тож нехай TypeScript нагадує про кожну нову. (У Redux reducer за замовчуванням повертає стан, бо отримує дії **всього** застосунку; про це на Дні 18.)

**3. `as` для «виправлення» payload** (`action as { productId: number }`): ховає саме ту помилку, яку union мав показати.

Документація: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions , https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking

---

## 6. `useSyncExternalStore`: підписка на зовнішнє джерело

### 6.1. Ідея і навіщо
Деякі дані живуть **поза React**: API браузера (`navigator.onLine`, `window.innerWidth`, `matchMedia`, `localStorage`), сторонні сторі (Zustand, Redux), клієнт WebSocket. React не знає, коли вони змінюються. `useSyncExternalStore` підключає компонент до такого джерела:
```tsx
const snapshot = useSyncExternalStore(subscribe, getSnapshot)
```
- `subscribe(onStoreChange)` — почни слухати джерело; викликай `onStoreChange()`, щойно воно змінилось; поверни функцію відписки.
- `getSnapshot()` — поверни поточне значення («знімок», snapshot).

```
subscribe ──► джерело змінилось ──► onStoreChange() ──► React: getSnapshot() ──► значення інше (Object.is)? ──► ре-рендер
```
React викликає `getSnapshot` на кожному рендері і після кожного сигналу `onStoreChange`, але перерендерює компонент, лише якщо знімок **змінився**.

### 6.2. Чому не `useState` + `useEffect`
```tsx
// ❌ працює, але гірше
const [width, setWidth] = useState(window.innerWidth)
useEffect(() => {
  const onResize = () => { setWidth(window.innerWidth) }
  window.addEventListener('resize', onResize)
  return () => { window.removeEventListener('resize', onResize) }
}, [])
```
1. **Копія** зовнішнього значення в стані означає два джерела правди. Ефект підписується лише після commit, тож зміну між першим рендером і підпискою можна пропустити.
2. **Tearing («розрив»):** при переривному рендері (День 20) різні компоненти можуть прочитати різні версії джерела в межах одного рендеру. `useSyncExternalStore` гарантує, що знімок узгоджений.
3. Більше коду, і кожен компонент повторює ту саму підписку.

react.dev («You Might Not Need an Effect → Subscribing to an external store») радить для підписок саме `useSyncExternalStore`.

### 6.3. Три правила
1. **`subscribe` має бути стабільною:** оголошуй її **поза компонентом**, на рівні модуля. Якщо на рендері прийде нова функція, React **перепідпишеться** (довідник: «If a different `subscribe` function is passed during a re-render, React will re-subscribe»). Інлайн-`subscribe` означає перепідписку на кожному рендері.
2. **`getSnapshot` повертає те саме значення, поки джерело не змінилось** (довідник: «While the store has not changed, repeated calls to `getSnapshot` must return the same value»). Примітиви (`boolean`, `number`, `string`) порівнюються за значенням, тож для них це виконується саме собою. А **новий об'єкт чи масив на кожен виклик** React щоразу сприймає як «зміну» і перерендерює без кінця. У консолі буде:
   ```
   The result of getSnapshot should be cached to avoid an infinite loop
   Uncaught Error: Maximum update depth exceeded. …
   ```
   а замість застосунку — біла сторінка. Знімок має бути **незмінним** (immutable): не мутуй об'єкт, який уже віддав.
3. **`getServerSnapshot`** (третій аргумент) потрібен лише для серверного рендерингу і гідратації. У нашому Vite-SPA його не передаємо.

Сама `getSnapshot` може бути інлайн-функцією: React однаково викликає її на кожному рендері, і перепідписки через неї не буде. Стабільною обов'язково має бути `subscribe`.

### 6.4. Приклади
**а) Ширина вікна: знімок — число.**
```tsx
function subscribeToResize(onStoreChange: () => void) {     // поза компонентом → стабільна
  window.addEventListener('resize', onStoreChange)
  return () => { window.removeEventListener('resize', onStoreChange) }
}
function getWindowWidth() {
  return window.innerWidth                                  // примітив → стабільний знімок
}
export function useWindowWidth(): number {
  return useSyncExternalStore(subscribeToResize, getWindowWidth)
}
```
**б) Темна тема в ОС (`matchMedia`): знімок — boolean, `getSnapshot` інлайн.**
```tsx
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
function subscribeToScheme(onStoreChange: () => void) {
  darkQuery.addEventListener('change', onStoreChange)
  return () => { darkQuery.removeEventListener('change', onStoreChange) }
}
export function usePrefersDark(): boolean {
  return useSyncExternalStore(subscribeToScheme, () => darkQuery.matches)
}
```
**в) Кілька значень: два знімки-примітиви або кеш.**
```tsx
// ❌ новий об'єкт на кожен виклик → нескінченний цикл
useSyncExternalStore(subscribeToResize, () => ({ width: window.innerWidth, height: window.innerHeight }))
// ✅ варіант 1: два окремі знімки-примітиви
const width = useSyncExternalStore(subscribeToResize, () => window.innerWidth)
const height = useSyncExternalStore(subscribeToResize, () => window.innerHeight)
```
```ts
// ✅ варіант 2: кеш — новий об'єкт лише тоді, коли значення справді змінились
let cachedSize = { width: window.innerWidth, height: window.innerHeight }
function getSize() {
  if (cachedSize.width !== window.innerWidth || cachedSize.height !== window.innerHeight) {
    cachedSize = { width: window.innerWidth, height: window.innerHeight }
  }
  return cachedSize
}
```
Варіант 2 — це те, що роблять сторі: віддають той самий об'єкт стану, доки його не замінили.

### 6.5. Як на цьому побудовані Zustand і Redux (оглядово)
Стор — це об'єкт, який уміє три речі: віддати стан (`getState`), прийняти підписку (`subscribe`) і змінити стан, повідомивши підписників (`setState` чи `dispatch`). Хук стору в найпростішому вигляді:
```ts
function useStore<T>(selector: (state: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()))
}
// const count = useStore((state) => state.cart.length)   → ре-рендер, лише коли змінилась довжина
```
Zustand (`create`) і React Redux (`useSelector`) з часів React 18 побудовані на `useSyncExternalStore`. Звідси правило з 6.3 і для них: селектор, що повертає **новий** об'єкт (`(s) => ({ a: s.a, b: s.b })`), дає зайві рендери або той самий нескінченний цикл. Для цього в Zustand є `useShallow`, а в Redux — `createSelector` (Дні 17–18). На Дні 17 ти напишеш власний міні-стор на 20 рядків.

### Vue 2 → React
```js
// Vue 2: реактивний об'єкт поза компонентами; Vue САМ відстежує, хто його читає
export const screen = Vue.observable({ width: window.innerWidth })
window.addEventListener('resize', () => { screen.width = window.innerWidth })
// у компоненті: computed: { width() { return screen.width } }
```
```tsx
// React: компонент ЯВНО підписується; React перечитує знімок і порівнює
const width = useSyncExternalStore(subscribeToResize, getWindowWidth)
```

**Різниця в моделі мислення.** Vue відстежує залежності автоматично: прочитав `screen.width` у `computed`, і компонент оновиться при зміні. React нічого не знає про зовнішні дані, поки ти йому не скажеш: `subscribe` пояснює, **коли** перевірити, а `getSnapshot` — **що** порівняти. До того ж об'єкт Vue мутують, а знімок для React має бути незмінним і порівнюється за посиланням.

### Пастки Vue-розробника
**1. Читати зовнішнє значення під час рендеру без підписки.**
```tsx
const width = window.innerWidth                                       // ❌ не оновиться при resize
const width = useSyncExternalStore(subscribeToResize, getWindowWidth) // ✅
```
**2. `subscribe` усередині компонента**: перепідписка на кожен рендер (6.3).

**3. Новий об'єкт з `getSnapshot`**: нескінченний цикл (6.3, 6.4 «в»).

**4. Копія зовнішнього значення в `useState` через ефект** (6.2).

**5. `subscribe` без відписки.** Слухачі накопичуються. У розробці StrictMode робить subscribe → unsubscribe → subscribe, і без відписки слухачів одразу стане два.

Документація: https://react.dev/reference/react/useSyncExternalStore , https://react.dev/learn/you-might-not-need-an-effect#subscribing-to-an-external-store

---

## 7. `localStorage` як зовнішнє сховище

### 7.1. Ідея
На Дні 5 `localStorage` було **дзеркалом**: стан жив у `useState`, ефект копіював його в сховище, а читали ми сховище один раз на старті. З двома вкладками це ламається. У кожної вкладки своя копія в пам'яті, вони перезаписують одна одну (перемагає та, що записала останньою), і жодна не бачить змін іншої до F5. Якщо зробити `localStorage` **джерелом правди**, а компоненти — його **підписниками** через `useSyncExternalStore`, усі вкладки і компоненти показуватимуть одне й те саме.

### 7.2. Подія `storage`: інші вкладки отримують, своя — ні
- Коли `localStorage` змінюється, браузер надсилає подію `storage` на `window` **інших** документів того самого origin, тобто інших вкладок і вікон. MDN: «The event is *not* fired on the window that made the change».
- Поля `StorageEvent`: `key`, `oldValue`, `newValue`, `storageArea`, `url`. Після `localStorage.clear()` в іншій вкладці `key` дорівнює `null`.
- Отже, **свою** вкладку треба повідомити самому. Найпростіше — після запису надіслати синтетичну подію з тією самою назвою. Її отримають слухачі цієї вкладки, а інші вкладки отримають справжню подію від браузера. Так одна підписка на `storage` обслуговує обидва випадки.
```ts
// фрагмент з іншим ключем: записали і повідомили СВОЮ вкладку
localStorage.setItem('shop:cart', JSON.stringify(nextCart))
window.dispatchEvent(new StorageEvent('storage', { key: 'shop:cart' }))
```
Інший підхід — власний `Set` слухачів у модулі, які викликаються після кожного запису. Так зроблені сторі (День 17).

### 7.3. Знімок для `localStorage`: рядок, а не об'єкт
`JSON.parse` щоразу створює **новий** об'єкт. Якщо повертати його з `getSnapshot`, буде нескінченний цикл (6.3). Тому:
- **знімок — сирий рядок** `localStorage.getItem(key)` типу `string | null`. Рядки порівнюються за значенням, тож знімок стабільний сам собою;
- **розбір робимо під час рендеру**, як будь-яке похідне значення (День 4): `JSON.parse` → `unknown` → type guard (День 5) → дані або запасне значення. Відсутній ключ (`null`), зламаний JSON і неправильна форма дають запасне значення, а не падіння застосунку.

Ціна — розбір на кожному рендері. Для невеликих даних це непомітно. На Дні 9 виміряємо і, якщо треба, закешуємо розбір через `useMemo` за рядком.

### 7.4. Сеттер, як у `useState`: `SetStateAction<T>`
Щоб хук-сховище можна було поставити на місце `useState`, його сеттер має приймати **значення або функцію-оновлювач**. Тип для цього вже є в React:
```ts
import type { SetStateAction } from 'react'
// type SetStateAction<S> = S | ((prevState: S) => S)
```
Два важливі моменти:
1. **Оновлювач має отримати найсвіжіше значення зі сховища**, прочитане в момент виклику, а не значення з поточного рендеру. Інакше три виклики поспіль знову дадуть +1 замість +3 (День 2).
2. **`typeof action === 'function'` з generic `T` не компілюється:**
   ```
   TS2349: This expression is not callable.
     Not all constituents of type '((prevState: T) => T) | (T & Function)' are callable.
   ```
   TypeScript не знає, чи не є функцією сам `T`, тож після `typeof` у нього лишається варіант `T & Function`. Перевірка `instanceof Function` звужує правильно:
   ```ts
   function resolveNext<T>(action: SetStateAction<T>, prev: T): T {
     return action instanceof Function ? action(prev) : action
   }
   ```

### 7.5. Що класти в `localStorage`
- Лише те, що серіалізується в JSON: функції зникнуть, `Date` стане рядком, `Map` і `Set` стануть `{}`.
- Невеликі обсяги (близько 5 МБ на origin). API синхронне і блокує головний потік.
- Не секрети (токени — День 25).
- Прочитане звідти має тип `unknown`: користувач або інша версія застосунку могли записати будь-що.

### Vue 2 → React
```js
// Vue 2: пам'ять — джерело правди, сховище — копія; інші вкладки нічого не знають
created() { this.cart = JSON.parse(localStorage.getItem('cart') ?? '[]') },
watch: { cart: { deep: true, handler(v) { localStorage.setItem('cart', JSON.stringify(v)) } } },
```
```tsx
// React сьогодні: сховище — джерело правди, компонент на нього підписаний
const raw = useSyncExternalStore(subscribeToStorage, () => localStorage.getItem('shop:cart'))
```

**Різниця в моделі мислення.** У Vue 2 зазвичай синхронізують **в один бік**: пам'ять → сховище (`watch` з `deep`). З `useSyncExternalStore` напрям протилежний: сховище → підписники. Тоді синхронізація вкладок нічого не коштує: інша вкладка — це ще один підписник того самого джерела.

### Пастки Vue-розробника
**1. Чекати подію `storage` у тій самій вкладці.** Її не буде (7.2): свою вкладку повідомляй сам.

**2. Повертати розпарсений JSON з `getSnapshot`**: нескінченний цикл (7.3).

**3. `typeof action === 'function'` з generic**: помилка TS2349, потрібен `instanceof Function` (7.4).

**4. Оновлювач зі значенням з рендеру**, а не зі сховища: оновлення губляться (7.4).

**5. Довіряти даним зі сховища** (`JSON.parse(raw) as Cart`). Зламані чи застарілі дані покладуть застосунок, тому перевіряй їх тільки через type guard.

Документація: https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event , https://developer.mozilla.org/en-US/docs/Web/API/StorageEvent/StorageEvent , https://react.dev/reference/react/useSyncExternalStore

---

## 8. Мережа як зовнішнє джерело і live-регіон

### 8.1. `navigator.onLine`
- `navigator.onLine` (`boolean`) показує, чи має браузер мережеве підключення. Про зміни повідомляють події `online` і `offline` на `window`. Це класичне зовнішнє джерело для `useSyncExternalStore`: знімок — примітив, підписка — дві події.
- Значення `false` надійне: мережі точно немає. А `true` означає лише «є підключення до мережі», а не «інтернет працює» (наприклад, Wi-Fi без доступу до інтернету). Щоб дізнатися, чи доступний сервер, потрібен справжній запит.
- **Як перевірити:** DevTools → Network → випадний список throttling («No throttling») → **Offline**. Браузер емулює відсутність мережі: `navigator.onLine` стає `false`, на `window` приходить `offline`, а `fetch` падає з `Failed to fetch`. Повернути мережу: «No throttling».

### 8.2. Live-регіон `role="status"`
Коли щось з'являється на екрані **без дії користувача** (бейдж «Офлайн», «Збережено»), користувач скрінрідера про це не дізнається: фокус не змінився. Live-регіон — це елемент, зміни **вмісту** якого скрінрідер оголошує сам. `role="status"` — ввічливий (polite) регіон: оголошення почекає на паузу і не перебиватиме.
```tsx
// контейнер в DOM ЗАВЖДИ, змінюється лише вміст
<div role="status">
  {isSaved ? <span className="toast">Збережено</span> : null}
</div>
```
Контейнер з `role="status"` має бути в DOM **до** появи тексту. Якщо рендерити `{isSaved ? <div role="status">…</div> : null}`, багато скрінрідерів пропустять оголошення: регіон з'явився разом з текстом, і зміни вмісту вони не помітили.

### Vue 2 → React
Нового з боку React тут немає: `navigator.onLine` і ARIA — це API браузера. У Vue 2 ти підписався б у `mounted` і відписався в `beforeDestroy` або зробив би `Vue.observable` з двома слухачами. У React для цього хук на `useSyncExternalStore` (розділ 6).

### Пастки
**1. `role="status"` на елементі, що з'являється разом з текстом** (8.2).

**2. Вважати `navigator.onLine === true` ознакою, що сервер доступний** (8.1).

Документація: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine , https://developer.mozilla.org/en-US/docs/Web/API/Window/offline_event , https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role

---

## Підсумок: що обрати
| Ситуація | Інструмент |
|---|---|
| простий локальний стан компонента | `useState` |
| багато різних переходів одного шматка стану | `useReducer`: reducer — чиста функція, дії — union |
| однакова логіка зі станом чи ефектами в кількох компонентах | власний хук `use…` |
| дані з джерела поза React (браузер, сховище, стор) | `useSyncExternalStore`, зазвичай усередині власного хука |
| функція, яку хук отримав параметром і викликає з ефекту | `useEffectEvent` усередині хука |
| серверні дані | поки ефект у хуку, з Дня 15 — TanStack Query |
| стан, спільний для дерева компонентів | Context (День 8), Zustand чи Redux (Дні 17–18) |
