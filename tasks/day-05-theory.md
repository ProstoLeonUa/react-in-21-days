# День 5. Теорія: ефекти як синхронізація із зовнішніми системами

Версії проєкту: React 19.3 (`useEffectEvent` стабільний з 19.2), `@types/react` 19.3, TypeScript 6, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-x` 5.

> Приклади в теорії навмисно про інші сутності (`User`, `Product`, `ChatRoom`, `Gallery`), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow: CRUD задач у пам'яті, модалка редагування з `editingTaskId`, статистика обчислюється під час рендеру. Проблема: після F5 усе зникає, дані «зашиті» в код, а застосунок не реагує на клавіатуру. Сьогодні вперше виходимо **за межі React**: `localStorage`, мережа (`fetch`), глобальні події `window`. Для цього й існують ефекти. І так само важливо навчитися **не** писати ефект там, де він не потрібен.

1. Ефект — це синхронізація із зовнішньою системою, а не «хук життєвого циклу»
2. Масив залежностей, функція очищення, StrictMode (mount → unmount → mount)
3. Завантаження даних в ефекті: loading/error, race condition, прапорець `ignore` і `AbortController`
4. `localStorage`: лінива ініціалізація стану і збереження через ефект
5. Коли ефект НЕ потрібен (*You Might Not Need an Effect*)
6. `useEffectEvent`: нереактивна логіка всередині ефекту; глобальні гарячі клавіші
7. `useLayoutEffect` оглядово

## Додаткова література й документація
**React (основне, читати по порядку):**
- Синхронізація з ефектами: https://react.dev/learn/synchronizing-with-effects
- Життєвий цикл реактивних ефектів: https://react.dev/learn/lifecycle-of-reactive-effects
- **Вам може не знадобитися ефект** (головне читання дня): https://react.dev/learn/you-might-not-need-an-effect
- Відокремлення подій від ефектів (`useEffectEvent`): https://react.dev/learn/separating-events-from-effects
- Прибирання залежностей ефекту: https://react.dev/learn/removing-effect-dependencies
- Довідник `useEffect`: https://react.dev/reference/react/useEffect
- Довідник `useEffectEvent`: https://react.dev/reference/react/useEffectEvent
- Довідник `useLayoutEffect`: https://react.dev/reference/react/useLayoutEffect
- Лінива ініціалізація стану: https://react.dev/reference/react/useState#avoiding-recreating-the-initial-state
- `<StrictMode>` (подвійний запуск ефектів): https://react.dev/reference/react/StrictMode

**ESLint-правила, які сьогодні спрацюють:**
- `react-hooks/exhaustive-deps`: https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps
- `react-hooks/set-state-in-effect`: https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-effect
- `@typescript-eslint/no-floating-promises`: https://typescript-eslint.io/rules/no-floating-promises

**MDN:**
- Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
- `Response.ok`: https://developer.mozilla.org/en-US/docs/Web/API/Response/ok
- `AbortController`: https://developer.mozilla.org/en-US/docs/Web/API/AbortController
- `localStorage`: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- `KeyboardEvent.code`: https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code

**TypeScript:** type predicates (`value is T`): https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates ; звуження через `in`: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#the-in-operator-narrowing
**Vite:** папка `public/`: https://vite.dev/guide/assets#the-public-directory
**Vue 2 для порівняння:** життєвий цикл: https://v2.vuejs.org/v2/guide/instance.html#Lifecycle-Diagram ; watchers: https://v2.vuejs.org/v2/guide/computed.html#Watchers ; програмні слухачі подій (`$once('hook:beforeDestroy')`): https://v2.vuejs.org/v2/guide/components-edge-cases.html#Programmatic-Event-Listeners

---

## 1. Ефект — це синхронізація, а не життєвий цикл

### 1.1. Ідея і навіщо
У компоненті React є три види коду:
1. **Код рендеру** (тіло функції): чисто обчислює JSX з props і стану (День 4).
2. **Обробники подій** (`onClick`, `onSubmit`): реагують на **конкретну дію користувача**, тут можна робити побічні ефекти.
3. **Ефекти** (`useEffect`): побічні ефекти, викликані **самим фактом рендеру**, а не дією. Наприклад: «поки цей компонент на екрані, він має бути підключений до чату», «заголовок вкладки має збігатися зі станом», «стан має лежати в `localStorage`».

Ефект запускається **після коміту** (DOM уже оновлено, браузер зазвичай уже намалював екран). Тому він не блокує рендер і не порушує чистоту: React спершу обчислює UI, показує його, а потім «підтягує» зовнішній світ до нового стану.

```
setX ─► render (чисто) ─► commit (DOM) ─► paint ─► cleanup попереднього ефекту ─► новий ефект
```

**Зовнішня система** — усе, чим React не керує: DOM API поза JSX (`document.title`, `window.addEventListener`), мережа, `localStorage`, таймери, сторонні віджети (карти, графіки), WebSocket.

### 1.2. Синтаксис
```tsx
useEffect(() => {
  // setup: підключитися / підписатися / записати
  return () => {
    // cleanup: відключитися / відписатися / скасувати (необов'язково)
  }
}, [/* залежності */])
```
Функція ефекту **синхронна** і повертає або нічого, або функцію очищення. `async`-функцію передати не можна: вона повертає `Promise`, а не cleanup (розділ 3.4).

### 1.3. Приклади
**а) Найпростіше: синхронізувати заголовок вкладки.**
```tsx
export function CartBadge({ count }: { count: number }) {
  useEffect(() => {
    document.title = `Кошик (${String(count)})` // зовнішня система: document
  }, [count])                                  // пересинхронізувати, коли змінився count
  return <span className="badge">{count}</span>
}
```
(Це лише ілюстрація механіки. У React 19 для заголовка є простіший шлях: `<title>` прямо в JSX, День 11.)

**б) Підписка на подію `window` з очищенням.**
```tsx
export function WindowWidth() {
  const [width, setWidth] = useState(window.innerWidth)
  useEffect(() => {
    function handleResize() { setWidth(window.innerWidth) } // setState у КОЛБЕКУ: ок
    window.addEventListener('resize', handleResize)
    return () => { window.removeEventListener('resize', handleResize) } // та сама функція
  }, [])
  return <p>Ширина: {width}px</p>
}
```

**в) Підключення, що залежить від props (класичний приклад react.dev).**
```tsx
export function ChatRoom({ roomId }: { roomId: string }) {
  useEffect(() => {
    const connection = createConnection(roomId) // зовнішня система
    connection.connect()
    return () => { connection.disconnect() }   // від'єднатися від СТАРОЇ кімнати
  }, [roomId])                                 // змінився roomId → disconnect(старої) → connect(нової)
  return <h2>Кімната {roomId}</h2>
}
```

### Vue 2 → React
```js
// Vue 2: думаємо в моментах часу
mounted() { this.conn = connect(this.roomId) },
watch: { roomId(newId) { this.conn.disconnect(); this.conn = connect(newId) } },
beforeDestroy() { this.conn.disconnect() },
```
```tsx
// React: описуємо ОДИН процес синхронізації; React сам вирішує, коли його запустити і зупинити
useEffect(() => {
  const conn = connect(roomId)
  return () => { conn.disconnect() }
}, [roomId])
```

**Різниця в моделі мислення.** У Vue ти розкладаєш логіку по **хуках життєвого циклу компонента** (`mounted`, `watch`, `beforeDestroy`) і сам стежиш, щоб вони узгоджувались. У React ефект має **власний** цикл, незалежний від компонента: «почати синхронізацію» і «зупинити синхронізацію». Компонент монтується один раз, а ефект може почати/зупинитися багато разів (щоразу, коли змінились залежності). Питай себе не «що робити при монтуванні?», а «з чим цей компонент має бути синхронізований і як це скасувати?».

### Пастки Vue-розробника
**1. Ефект як `mounted` «для ініціалізації».** Якщо значення можна обчислити або прочитати один раз до рендеру, ефект не потрібен (розділи 4 і 5).
```tsx
// ❌ зайвий рендер з порожніми даними, потім ще один
const [user, setUser] = useState<User | null>(null)
useEffect(() => { setUser(readUserFromStorage()) }, [])
// ✅ лінива ініціалізація: значення є вже на першому рендері
const [user, setUser] = useState(() => readUserFromStorage())
```
**2. Забути cleanup.** Без `removeEventListener` кожен повторний запуск ефекту (і StrictMode) додає ще одного слухача. У Vue `beforeDestroy` викликається один раз, у React cleanup — **перед кожним** повторним запуском.

Документація: https://react.dev/learn/synchronizing-with-effects , https://react.dev/learn/lifecycle-of-reactive-effects

---

## 2. Залежності, очищення, StrictMode

### 2.1. Три варіанти масиву залежностей
| Запис | Коли запускається ефект | Коли обирати |
|---|---|---|
| `useEffect(fn)` | після **кожного** рендеру | майже ніколи; зазвичай це помилка |
| `useEffect(fn, [])` | один раз після монтування (+ cleanup при розмонтуванні) | ефект не читає жодного реактивного значення: підписка на `window`, таймер |
| `useEffect(fn, [a, b])` | після монтування і щоразу, коли `a` або `b` змінились (`Object.is`) | ефект читає `a` і `b` |

**Реактивні значення** — усе, що оголошено в тілі компонента і може змінитися між рендерами: props, стан, змінні й функції, обчислені з них. Усі реактивні значення, які **читає** ефект, мають бути в залежностях. Сеттери `useState`, `ref` і модульні константи стабільні, їх додавати не треба.

**Головне правило:** залежності не обирають, їх **описують**. Масив — це не «коли я хочу запуститись», а «що мій код читає». За цим стежить `react-hooks/exhaustive-deps`. Хочеш менше залежностей — зміни код ефекту (розділ 6), а не масив.

```tsx
export function ProductPrice({ productId, currency }: { productId: number; currency: string }) {
  const [price, setPrice] = useState<number | null>(null)
  useEffect(() => {
    const unsubscribe = priceFeed.subscribe(productId, currency, setPrice)
    return unsubscribe
  }, [productId, currency]) // обидва читаються → обидва в масиві
  return <span>{price ?? '—'}</span>
}
```

### 2.2. Функція очищення: коли викликається
1. **Перед повторним запуском** ефекту (зі **старими** значеннями props/стану із замикання).
2. **При розмонтуванні** компонента.

| Що робить setup | Що робить cleanup |
|---|---|
| `addEventListener` | `removeEventListener` з **тією самою** функцією |
| `setInterval` / `setTimeout` | `clearInterval` / `clearTimeout` |
| `connect()` | `disconnect()` |
| `fetch` | `controller.abort()` або `ignore = true` (розділ 3) |
| `localStorage.setItem` | нічого (запис ідемпотентний: повторний запис того самого нічого не ламає) |

### 2.3. Чому StrictMode робить mount → unmount → mount
У режимі розробки StrictMode **одразу після монтування** один раз викликає cleanup і знову setup. Це стрес-тест: якщо ефект написаний правильно, користувач не помітить різниці між «setup» і «setup → cleanup → setup». Якщо помітить (два слухачі, два з'єднання, дубль у списку), твій cleanup неповний. У production цього немає.

```tsx
useEffect(() => {
  console.log('підписка')
  return () => { console.log('відписка') }
}, [])
// dev + StrictMode: «підписка», «відписка», «підписка»
// production: «підписка»
```
**Не** «лікуй» подвійний запуск через `useRef(false)`-прапорець «вже запускався». Лікуй cleanup.

### 2.4. `setState` синхронно в тілі ефекту
```tsx
// ❌ react-hooks/set-state-in-effect (error) і react-x/set-state-in-effect (warning)
useEffect(() => {
  setStatus('loading')      // зайвий каскадний рендер: render → commit → effect → ще render
  fetchUser(id).then(...)
}, [id])
```
Чому погано: React щойно закомітив UI, і ефект тут же змушує рендерити ще раз. Майже завжди це ознака, що значення або можна **обчислити**, або його треба ставити **в обробнику події**, який спричинив зміну. Виклик сеттера **у колбеку** (`.then`, обробник `resize`, таймер) правило не чіпає: це і є «зовнішня система повідомила про зміну».

### Vue 2 → React
```js
watch: { productId: { handler: 'subscribe', immediate: true } } // ручний список «на що реагувати»
```
У Vue ти **вибираєш**, за чим стежити, і можеш «забути» щось навмисно. У React масив залежностей має збігатися з тим, що ефект читає; лінтер це перевіряє.

### Пастки Vue-розробника
**1. Прибрати залежність через `eslint-disable`, «бо я хочу лише при монтуванні».**
```tsx
// ❌ ефект назавжди бачить перший userId: застаріле замикання
useEffect(() => { load(userId) }, []) // eslint-disable-line react-hooks/exhaustive-deps
// ✅ чесні залежності; якщо частина логіки не має перезапускати ефект → useEffectEvent (розділ 6)
useEffect(() => { load(userId) }, [userId])
```
**2. Об'єкт або функція, створені в тілі, у залежностях.** Вони нові на кожному рендері → ефект перезапускається щоразу.
```tsx
// ❌ options — новий об'єкт кожного рендеру
const options = { roomId, serverUrl }
useEffect(() => { const c = connect(options); return () => { c.close() } }, [options])
// ✅ створи об'єкт усередині ефекту, а в залежності поклади примітиви
useEffect(() => { const c = connect({ roomId, serverUrl }); return () => { c.close() } }, [roomId, serverUrl])
```

Документація: https://react.dev/learn/lifecycle-of-reactive-effects , https://react.dev/learn/removing-effect-dependencies , https://react.dev/reference/react/StrictMode#fixing-bugs-found-by-re-running-effects-in-development

---

## 3. Завантаження даних в ефекті

### 3.1. Ідея
Завантаження «тих даних, які зараз на екрані» — синхронізація з мережею: змінився `userId` → треба інші дані. Тому ефект з `[userId]` тут доречний. (У реальних проєктах цим займається TanStack Query, День 15, але спершу треба зрозуміти, які проблеми він закриває.)

### 3.2. Стан запиту як discriminated union
Замість трьох незалежних `useState` (`data`, `isLoading`, `error`), які можуть суперечити одне одному (`isLoading: true` і водночас `error`), опиши **один** стан з union:
```tsx
type UserState =
  | { status: 'loading' }
  | { status: 'success'; user: User }
  | { status: 'error'; message: string }

const [state, setState] = useState<UserState>({ status: 'loading' })
// у JSX TypeScript звужує тип: state.user доступний лише після перевірки status === 'success'
{state.status === 'success' && <p>{state.user.name}</p>}
```
Це той самий принцип з Дня 4 (*Choosing the State Structure*: «уникай суперечливого стану»). ESLint `consistent-type-definitions`: union через `type`.

### 3.3. Шар API: функція, а не `fetch` у компоненті
```tsx
// src/api/users.ts
export async function fetchUser(id: number, signal: AbortSignal): Promise<User> {
  const res = await fetch(`/api/users/${String(id)}`, { signal })
  if (!res.ok) throw new Error(`HTTP ${String(res.status)}`) // fetch НЕ кидає на 404/500!
  const data: unknown = await res.json()                     // JSON — це unknown, а не User
  if (!isUser(data)) throw new Error('Некоректний формат даних')
  return data                                                 // тут data вже User
}
```
Нюанси:
- `fetch` відхиляє проміс тільки при **мережевій** помилці (немає з'єднання, CORS, abort). 404 і 500 — це успішний проміс з `res.ok === false`, перевіряй вручну.
- `res.json()` повертає `Promise<any>`. Під `strictTypeChecked` присвоєння `any` у типізовану змінну — помилка (`no-unsafe-assignment`). Анотація `const data: unknown` дозволена, а далі звужуєш **type guard**-ом.
- Числа в шаблонних рядках через `String(...)` (`restrict-template-expressions`).

**Type guard для `unknown`** (TS: type predicates + звуження через `in`):
```tsx
export function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'number' &&
    'name' in value && typeof value.name === 'string'
  )
}
// масив: Array.isArray(data) && data.every(isUser) → TS звужує data до User[]
```

### 3.4. Race condition
Сценарій: `userId` 1 → 2 швидко. Запит для 1 повільний (1,5 с), для 2 швидкий (0,3 с). Відповідь 2 приходить першою і показується, а через секунду **приходить відповідь 1 і перезаписує її**. На екрані дані користувача 1, хоча обрано 2. Без cleanup ефект для `userId = 1` не знає, що він уже неактуальний.

**Рішення А: прапорець `ignore` (як у react.dev).**
```tsx
useEffect(() => {
  let ignore = false
  fetchUser(userId).then((user) => {
    if (!ignore) setState({ status: 'success', user }) // застаріла відповідь відкидається
  }).catch(...)
  return () => { ignore = true }  // cleanup: «ця синхронізація більше не актуальна»
}, [userId])
```
Кожен запуск ефекту має **своє** замикання і свою змінну `ignore`. Cleanup старого запуску виставляє `true` саме йому.

**Рішення Б: `AbortController`** (ще й скасовує сам запит у мережі):
```tsx
useEffect(() => {
  const controller = new AbortController()
  fetchUser(userId, controller.signal)
    .then((user) => {
      if (!controller.signal.aborted) setState({ status: 'success', user })
    })
    .catch((err: unknown) => {
      if (controller.signal.aborted) return  // скасування — не помилка, нічого не показуємо
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Невідома помилка' })
    })
  return () => { controller.abort() }
}, [userId])
```
Навіщо перевірка `signal.aborted` у `.then`: abort відхиляє проміс, лише якщо запит ще не завершився. Якщо відповідь уже прочитана, а cleanup спрацював між `await`-ами, проміс успішно завершиться зі старими даними. `signal.aborted` тут працює точно як прапорець `ignore`. Один механізм закриває обидві проблеми.

**Чому `.then().catch()`, а не `async` на ефекті:**
```tsx
useEffect(async () => { ... }, [id]) // ❌ повертає Promise, а React чекає cleanup-функцію
useEffect(() => { load() }, [id])    // ❌ no-floating-promises: проміс без обробки помилок
useEffect(() => { void load() }, [id]) // ок, якщо load сама ловить помилки (try/catch)
useEffect(() => { fetchX().then(...).catch(...) }, [id]) // ок: ланцюжок завершується .catch
```

**Де ставити `loading`.** Не в тілі ефекту (`set-state-in-effect`, розділ 2.4), а **в обробнику**, який змінює параметр запиту, плюс початкове значення `useState({ status: 'loading' })`:
```tsx
function handleSelectUser(id: number) {
  if (id === userId) return        // той самий id → ефект НЕ перезапуститься → loading «завис» би
  setUserId(id)
  setState({ status: 'loading' })  // обидва оновлення в одному батчі (День 2)
}
```

### Vue 2 → React
```js
watch: { userId: { immediate: true, async handler(id) {
  this.loading = true
  this.user = await api.getUser(id)   // теж race condition! Vue його не розв'язує за тебе
  this.loading = false
} } }
```
У React те саме + **cleanup**, який має правильне місце для «скасуй попереднє». У Vue 2 для цього довелося б вручну тримати `this.lastRequestId` або `this.controller`.

### Пастки Vue-розробника
**1. Показати помилку при скасуванні.** У StrictMode перший запит **завжди** скасовується, і без перевірки `aborted` у `catch` ти на мить побачиш «Помилка: signal is aborted…».
**2. `fetch` у тілі компонента «бо так у `created()`».** Кожен рендер — новий запит, а `setState` у відповіді → новий рендер → нескінченний цикл.
```tsx
// ❌ у тілі компонента
fetchUser(id).then(setUser)
// ✅ в ефекті з [id] і cleanup (або обробник події, якщо запит — реакція на клік)
```

Документація: https://react.dev/learn/synchronizing-with-effects#fetching-data , https://react.dev/learn/you-might-not-need-an-effect#fetching-data , MDN `AbortController`

---

## 4. `localStorage`: читаємо до рендеру, пишемо ефектом

### 4.1. Читання: лінива ініціалізація
```tsx
const [cart, setCart] = useState(loadCart())        // ❌ loadCart викликається на КОЖНОМУ рендері, результат ігнорується
const [cart, setCart] = useState(() => loadCart())  // ✅ функція-ініціалізатор: лише на першому рендері
const [cart, setCart] = useState(loadCart)          // ✅ те саме (передаємо функцію, не виклик)
```
Чому не ефект при монтуванні: перший рендер покаже порожній кошик, потім ефект прочитає сховище і викличе ще рендер (мигання + `set-state-in-effect`). Лінива ініціалізація дає правильні дані вже на першому кадрі. Читання `localStorage` у функції-ініціалізаторі не робить компонент «брудним» у практичному сенсі: значення читається один раз і стає стартовим станом. (Підписку на **зміни** сховища з інших вкладок робимо на Дні 7 через `useSyncExternalStore`.)

**Захисне читання.** У сховищі може лежати що завгодно: старий формат, ручна правка в DevTools, зламаний JSON.
```tsx
export function loadCart(): CartItem[] {
  const raw = localStorage.getItem(CART_KEY)
  if (raw === null) return []                     // ще нічого не зберігали
  try {
    const parsed: unknown = JSON.parse(raw)       // може кинути SyntaxError
    return Array.isArray(parsed) && parsed.every(isCartItem) ? parsed : []
  } catch {
    return []
  }
}
```

### 4.2. Запис: ефект
```tsx
useEffect(() => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart))
}, [cart])
```
Це і є «синхронізація стану React із зовнішньою системою»: який би обробник не змінив `cart` (додати, видалити, очистити, «демо»), сховище підтягнеться після коміту. Cleanup не потрібен.

**Чому не в кожному обробнику.** Повторення в N місцях; легко забути в новому обробнику; а головне — в обробнику ти маєш **старий знімок** стану (День 2), тож довелося б дублювати обчислення нового масиву. **Чому не в тілі компонента.** Побічний ефект під час рендеру (День 4): React може викликати рендер кілька разів або відкинути його.

### Vue 2 → React
```js
data() { return { cart: JSON.parse(localStorage.getItem('cart') || '[]') } },
watch: { cart: { deep: true, handler(v) { localStorage.setItem('cart', JSON.stringify(v)) } } },
```
Ідея та сама. Різниця: у Vue потрібен `deep: true`, бо мутації всередині масиву не міняють посилання. У React стан незмінний, тож будь-яка зміна дає **новий масив**, і `[cart]` її помічає через `Object.is`.

### Пастки Vue-розробника
**1. `||` замість `??` і «довіра» до JSON.**
```tsx
const items = JSON.parse(localStorage.getItem('k') || '[]') as Item[] // ❌ prefer-nullish-coalescing, as, any
// ✅ null-перевірка, unknown + type guard, try/catch (приклад вище)
```
**2. Мутація масиву зі стану перед збереженням** (`cart.push(x); setCart(cart)`): посилання те саме → ні рендеру, ні ефекту. Як і на Дні 2: тільки нові масиви.

Документація: https://react.dev/reference/react/useState#avoiding-recreating-the-initial-state , MDN `localStorage`

---

## 5. Коли ефект НЕ потрібен

### 5.1. Ідея
Ефект — «аварійний вихід» із React. Якщо **немає зовнішньої системи**, ефект найчастіше зайвий: він додає рендер, ускладнює потік даних і породжує баги. Два головні сигнали:
- ти перетворюєш дані для рендеру → **обчисли під час рендеру**;
- ти реагуєш на дію користувача → **обробник події**.

### 5.2. Каталог випадків (react.dev)
| Ситуація | ❌ Ефект | ✅ Натомість |
|---|---|---|
| Похідні дані (`fullName`, відфільтрований список) | `useEffect(() => setFull(...), [a, b])` | `const full = ...` у тілі (`useMemo`, якщо дорого: День 9) |
| Скинути весь стан при зміні prop | `useEffect(() => setDraft(''), [userId])` | `key={userId}` (День 3) |
| Логіка конкретної дії (POST при сабміті, тост після кліку, закрити модалку після збереження) | ефект, що «стежить» за станом | код в обробнику |
| Ланцюжок: ефект A ставить стан → ефект B реагує → … | ланцюжок ефектів | усі наступні оновлення в одному обробнику |
| Повідомити батька про зміну (`onChange`) | `useEffect(() => onChange(v), [v])` | викликати `onChange` в тому ж обробнику, де `setV` |
| Ініціалізація застосунку один раз | ефект з `[]` + прапорець | код модуля або лінива ініціалізація |
| Синхронізація з `window`, мережею, сховищем | — | ✅ **тут ефект потрібен** |

### 5.3. Приклад: «Vue-watch», перекладений дослівно
```tsx
// ❌ дублювання стану + ефект
const [visibleProducts, setVisibleProducts] = useState<Product[]>([])
useEffect(() => {
  setVisibleProducts(products.filter((p) => p.category === category))
}, [products, category])
```
Що відбувається після кліку на категорію: **рендер 1** з новою `category`, але **старим** `visibleProducts` (на екрані на мить невідповідний список) → коміт → ефект → `setVisibleProducts` → **рендер 2** з правильним списком. Два рендери, проміжний неузгоджений кадр, плюс `set-state-in-effect`.
```tsx
// ✅ один рендер, завжди узгоджено
const visibleProducts = products.filter((p) => p.category === category)
```

### 5.4. Приклад: логіка події
```tsx
// ❌ «коли список став довшим, закрий форму» — спрацює і на «демо», і на імпорт, і на F5
useEffect(() => { setIsFormOpen(false) }, [products.length])
// ✅ закрити саме тоді, коли користувач зберіг форму
function handleCreate(p: NewProduct) {
  addProduct(p)
  setIsFormOpen(false)
}
```
Питання-тест з react.dev: **«чому цей код має виконатися?»** Тому що компонент **показано** → ефект. Тому що користувач **щось зробив** → обробник.

### Vue 2 → React
`watch` у Vue — універсальний інструмент «реагуй на зміну». У React його еквівалент `useEffect` — **вузький** інструмент «синхронізуй із зовнішнім світом». Більшість `watch` з Vue-проєкту в React стають обчисленням (`computed`-подібним), `key` або кодом в обробнику.

### Пастки Vue-розробника
**1. `watch` з `immediate: true` → ефект.** Майже завжди це обчислення під час рендеру.
**2. Сповіщення батька ефектом.**
```tsx
// ❌ батько дізнається на рендер пізніше, зайвий цикл
useEffect(() => { onSelect(selectedId) }, [selectedId, onSelect])
// ✅ в обробнику
function handleClick(id: number) { setSelectedId(id); onSelect(id) }
```

Документація: https://react.dev/learn/you-might-not-need-an-effect

---

## 6. `useEffectEvent`: нереактивна логіка в ефекті

### 6.1. Проблема
Ефект підписується на `keydown` у `window`. Усередині обробника треба прочитати **поточне** значення стану (наприклад, «чи слайдшоу на паузі»). Якщо читаєш `isPaused` усередині ефекту, лінтер вимагає `[isPaused]`, і на **кожну** зміну паузи ефект відписується й підписується знову. Працює, але логічно неправильно: «бути підписаним на клавіатуру» не залежить від паузи. Пауза потрібна лише **в момент натискання**.

```tsx
// працює, але перепідписується на кожну зміну isPaused
useEffect(() => {
  function handleKeyDown(e: KeyboardEvent) {
    if (e.code === 'ArrowRight' && !isPaused) showNext()
  }
  window.addEventListener('keydown', handleKeyDown)
  return () => { window.removeEventListener('keydown', handleKeyDown) }
}, [isPaused, showNext])
```

### 6.2. Рішення
`useEffectEvent` виносить з ефекту шматок логіки, який **поводиться як обробник події**: бачить найсвіжіші props і стан, але **не є реактивним** і не потрапляє в залежності.
```tsx
const onGalleryKey = useEffectEvent((e: KeyboardEvent) => {
  if (e.code === 'ArrowRight' && !isPaused) showNext() // завжди свіжі isPaused і showNext
})

useEffect(() => {
  window.addEventListener('keydown', onGalleryKey)
  return () => { window.removeEventListener('keydown', onGalleryKey) }
}, []) // ✅ чесно порожній: ефект не читає реактивних значень, лінтер згоден
```
Тепер підписка відбувається один раз (у dev зі StrictMode: підписка → відписка → підписка), а логіка натискання завжди бачить актуальний стан.

**Ще один типовий приклад (react.dev):** ефект підключається до кімнати чату `[roomId]`, а при підключенні показує тост у поточній `theme`. Тема не повинна перепідключати чат → `const onConnected = useEffectEvent(() => showToast('Підключено', theme))`.

### 6.3. Правила
- Викликай Effect Event **тільки з ефектів** (або з колбеків, зареєстрованих в ефекті: слухач, таймер, `.then`). Не з `onClick` і не під час рендеру.
- **Не додавай** його в залежності: лінтер (`react-hooks` 7) знає, що він нереактивний.
- Не передавай його в інші компоненти чи хуки.
- Це **не** спосіб «заглушити» лінтер: реактивне має лишатися реактивним. Якщо зміна значення **має** перезапустити синхронізацію (новий `roomId` → нова кімната), воно лишається в залежностях.

**Legacy-код до React 19.2** робив те саме через «ref на останній обробник» (`handlerRef.current = handler` + виклик `handlerRef.current()` в ефекті). Побачиш таке — це саморобний `useEffectEvent`. Refs — День 6.

### 6.4. Глобальні гарячі клавіші: деталі
- Тип події: у `addEventListener` приходить **DOM-тип** `KeyboardEvent` (глобальний), а не `React.KeyboardEvent` (той — для `onKeyDown` у JSX).
- `e.key` — **символ** з урахуванням розкладки (`'n'`, `'N'`, `'т'`); `e.code` — **фізична клавіша** (`'KeyN'`), не залежить від розкладки й Shift. Для гарячої клавіші в українському інтерфейсі бери `e.code`.
- Ігноруй натискання з модифікаторами (`ctrlKey`, `metaKey`, `altKey`), автоповтор (`e.repeat`) і коли фокус у полі вводу (`e.target instanceof HTMLInputElement` / `HTMLTextAreaElement` / `HTMLSelectElement`), інакше користувач не зможе набрати літеру.

### Vue 2 → React
```js
mounted() { window.addEventListener('keydown', this.onKey) },
beforeDestroy() { window.removeEventListener('keydown', this.onKey) },
methods: { onKey(e) { if (!this.isPaused) this.next() } } // this.isPaused завжди свіжий
```
У Vue метод читає `this`, тож завжди бачить актуальне значення: проблеми «застарілого замикання» немає взагалі. У React кожен рендер — новий знімок, тому функція, створена на першому рендері, бачить перший `isPaused`. `useEffectEvent` дає ефекту функцію з «Vue-подібною» поведінкою: завжди свіжі значення.

### Пастки Vue-розробника
**1. «Зручний» `[]` з читанням стану всередині.**
```tsx
// ❌ exhaustive-deps; isPaused назавжди false з першого рендеру
useEffect(() => {
  const h = (e: KeyboardEvent) => { if (!isPaused) showNext() }
  window.addEventListener('keydown', h)
  return () => { window.removeEventListener('keydown', h) }
}, [])
// ✅ логіку читання стану — в useEffectEvent, ефект лишається з []
```
**2. Анонімна функція в `removeEventListener`.**
```tsx
window.addEventListener('keydown', (e) => { onKey(e) })
return () => { window.removeEventListener('keydown', (e) => { onKey(e) }) } // ❌ інша функція, слухач не знято
```

Документація: https://react.dev/learn/separating-events-from-effects , https://react.dev/reference/react/useEffectEvent

---

## 7. `useLayoutEffect` оглядово
`useLayoutEffect` має той самий API, що й `useEffect`, але запускається **після коміту, до відмальовування** браузером і блокує paint. Потрібен рідко: коли треба **виміряти DOM** і одразу щось виправити, щоб користувач не побачив «стрибок».
```tsx
export function Tooltip({ targetRect, text }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    if (ref.current) setHeight(ref.current.getBoundingClientRect().height) // виміряли до paint
  }, [])
  const top = targetRect.top - height > 0 ? targetRect.top - height : targetRect.bottom
  return <div ref={ref} style={{ top }}>{text}</div>
}
```
За замовчуванням бери `useEffect`. `useLayoutEffect` уповільнює показ кадру. У Vue 2 найближче — `mounted` + `this.$nextTick` перед вимірюванням, але прямої аналогії немає: у Vue оновлення DOM асинхронне (черга), а в React є чітке «після коміту, до paint». Refs — День 6.

Документація: https://react.dev/reference/react/useLayoutEffect

---

## Підсумок: як вирішити, чи потрібен ефект
```
Код треба виконати, бо…
├── користувач щось зробив (клік, сабміт, клавіша в полі)   → обробник події
├── це можна обчислити з props/стану                       → обчисли в тілі
├── треба скинути стан при зміні prop                      → key
└── компонент показано і він має бути узгоджений зі світом → useEffect (+ cleanup)
     └── всередині треба прочитати значення, яке не повинно
         перезапускати синхронізацію                       → useEffectEvent
```
