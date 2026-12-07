# День 2. Теорія: стан як знімок, події, списки, керовані інпути

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6.

> Приклади в теорії навмисно про інші сутності (`Product`, `User`, `Review`, лічильники), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow: статичний список із 5 карток з `mockTasks`, без жодної інтерактивності. Сьогодні список «оживає»: задачі можна додавати, позначати виконаними, видаляти і фільтрувати, а все це живе в стані React.

1. `useState`: стан — це пам'ять компонента; типізація; похідні дані не зберігаються в стані
2. Стан як знімок (state as a snapshot)
3. Батчинг і функція-оновлювач `setX(prev => ...)`
4. Незмінність: оновлення об'єктів і масивів у стані
5. Події: обробники, типізація, спливання, `stopPropagation` / `preventDefault`, обробник як prop
6. Умовний рендер: пастка `{count && ...}` (повтор з Дня 1 + правило ESLint)
7. Списки: чому індекс як `key` ламає стан
8. Керовані інпути і форми (замість `v-model`)

## Додаткова література й документація
**React (основне, читати по порядку):**
- Стан — пам'ять компонента: https://react.dev/learn/state-a-components-memory
- Рендер і коміт: https://react.dev/learn/render-and-commit
- Стан як знімок: https://react.dev/learn/state-as-a-snapshot
- Черга оновлень стану (батчинг, оновлювач): https://react.dev/learn/queueing-a-series-of-state-updates
- Оновлення об'єктів у стані: https://react.dev/learn/updating-objects-in-state
- Оновлення масивів у стані: https://react.dev/learn/updating-arrays-in-state
- Реакція на події: https://react.dev/learn/responding-to-events
- Ключі у списках: https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key
- Довідник `useState`: https://react.dev/reference/react/useState
- Керований `<input>`: https://react.dev/reference/react-dom/components/input#controlling-an-input-with-a-state-variable
- `<select>`: https://react.dev/reference/react-dom/components/select
- `<form>`: https://react.dev/reference/react-dom/components/form
- Типізація подій DOM: https://react.dev/learn/typescript#typing-dom-events

**TypeScript:** type predicates (`value is X`): https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates ; `Pick` / `Omit`: https://www.typescriptlang.org/docs/handbook/utility-types.html
**MDN:** спливання подій: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling ; `Array.prototype.toSorted`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted ; `Event.preventDefault`: https://developer.mozilla.org/en-US/docs/Web/API/Event/preventDefault
**ESLint-правила, які сьогодні спрацюють:** https://typescript-eslint.io/rules/no-confusing-void-expression , https://typescript-eslint.io/rules/no-deprecated , https://eslint-react.xyz/docs/rules/no-leaked-conditional-rendering , https://eslint-react.xyz/docs/rules/no-array-index-key
**Vue 2 для порівняння:** реактивність і її обмеження: https://v2.vuejs.org/v2/guide/reactivity.html ; масиви: https://v2.vuejs.org/v2/guide/list.html#Array-Change-Detection ; події й модифікатори: https://v2.vuejs.org/v2/guide/events.html ; `v-model`: https://v2.vuejs.org/v2/guide/forms.html

---

## 1. `useState`: пам'ять компонента

### 1.1. Ідея і навіщо
Компонент — це функція, і React викликає її **заново на кожен рендер**. Звичайна локальна змінна при цьому має дві проблеми:
1. вона **не зберігається** між рендерами: кожен виклик функції починає з нуля;
2. її зміна **не каже React**, що треба перемалювати UI.

```tsx
export function Counter() {
  let count = 0                         // ❌ кожен рендер знову 0
  function handleClick() {
    count = count + 1                   // змінна змінилась, але React про це не знає
  }
  return <button type="button" onClick={handleClick}>{count}</button>   // завжди 0
}
```

`useState` розв'язує обидві: React **зберігає** значення у себе (прив'язане до цього компонента в дереві) і дає функцію-сеттер, виклик якої **запускає новий рендер**.

```tsx
import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)   // [поточне значення, функція оновлення]
  function handleClick() {
    setCount(count + 1)                   // «запам'ятай 1 і перемалюй мене»
  }
  return <button type="button" onClick={handleClick}>{count}</button>
}
```
Назви за схемою `[thing, setThing]` — не лише конвенція: ESLint-правило `react-x/use-state` вимагає деструктуризації й симетричної назви сеттера.

### 1.2. Різновиди: як оголошувати і типізувати
| Варіант | Оголошення | Коли |
|---|---|---|
| Примітив, тип виводиться | `useState(0)`, `useState('')`, `useState(false)` | лічильники, текст інпута, прапорці. Тип писати не треба: `number`, `string`, `boolean` |
| Union | `useState<Size>('md')` | обмежений набір значень. Без `<Size>` TS виведе просто `string` |
| Може бути порожнім | `useState<User \| null>(null)` | «ще не вибрано / не завантажено». Без generic тип буде `null` назавжди |
| Масив | `useState<Product[]>([])` | списки. Без generic `[]` виводиться як `never[]`, і нічого додати не вийде |
| Масив з початковими даними | `useState(initialProducts)` | тип виводиться з константи (`Product[]`) |
| Об'єкт | `useState<Filters>({ query: '', onlyInStock: false })` | кілька полів, які **завжди змінюються разом** |
| Лінива ініціалізація | `useState(() => buildBigList())` | початкове значення дороге в обчисленні: функція викличеться **лише на першому рендері** |

```tsx
type Size = 'sm' | 'md' | 'lg'

const [size, setSize] = useState<Size>('md')
const [selectedUser, setSelectedUser] = useState<User | null>(null)
const [cart, setCart] = useState<Product[]>([])

// ❌ buildBigList() викликається на КОЖНОМУ рендері, результат потім викидається
const [items, setItems] = useState(buildBigList())
// ✅ функцію викличе тільки перший рендер (ESLint react-x/use-state підкаже)
const [items2, setItems2] = useState(() => buildBigList())
```

### 1.3. Кілька `useState` чи один об'єкт?
```tsx
// ✅ незалежні значення — окремі стани
const [query, setQuery] = useState('')
const [page, setPage] = useState(1)

// ✅ поля, які завжди оновлюються разом, — один об'єкт
const [position, setPosition] = useState({ x: 0, y: 0 })
```
Об'єкт у стані треба **замінювати цілком** (див. розділ 4): `setPosition({ ...position, x: 10 })`. На відміну від `this.setState` у класах, `useState` **не зливає** об'єкти сам: `setPosition({ x: 10 })` загубить `y`.

### 1.4. Похідні дані в стан не кладуть
Якщо значення можна **обчислити** з того, що вже є в стані чи props, воно не повинно бути окремим станом. Його обчислюють прямо в тілі компонента на кожному рендері.

```tsx
const [products, setProducts] = useState(initialProducts)
const [onlyInStock, setOnlyInStock] = useState(false)

// ✅ похідне значення: обчислюється під час рендеру, завжди синхронне з products
const visibleProducts = onlyInStock ? products.filter(p => p.inStock) : products
const canCheckout = visibleProducts.length > 0       // теж похідне, теж не стан

// ❌ const [visibleProducts, setVisibleProducts] = useState(...)
//    тепер його треба оновлювати вручну при кожній зміні products і onlyInStock — і колись забудеш
```
Це аналог `computed` у Vue, тільки без кешування: просто вираз. Детально правила структури стану на Дні 4.

### Vue 2 → React
```js
// Vue 2
data() { return { count: 0, user: null } },
methods: { inc() { this.count++ } }
```
```tsx
// React
const [count, setCount] = useState(0)
const [user, setUser] = useState<User | null>(null)
function inc() { setCount(count + 1) }
```

**Різниця в моделі мислення.** У Vue `data` — це реактивний об'єкт: ти **змінюєш** його поле, Vue перехоплює запис через getter/setter і сам вирішує, що перемалювати. У React стан — **незмінне значення**, яке ти **замінюєш** через сеттер, а React заново викликає функцію компонента й порівнює результат.

### Пастки Vue-розробника
**1. Присвоєння замість сеттера.**
```tsx
count = count + 1           // ❌ TS: count — const; навіть з let React нічого не дізнається
setCount(count + 1)         // ✅
```
**2. Хук в умові чи циклі.** Хуки викликаються **завжди і в тому самому порядку**: React розрізняє стани за порядком викликів, а не за назвою змінної (правило `react-hooks/rules-of-hooks`, детально на Дні 7).
```tsx
if (isAdmin) { const [x, setX] = useState(0) }   // ❌
const [x, setX] = useState(0)                    // ✅ на верхньому рівні компонента
```
**3. Копія даних у стані «про запас».** Звичка з Vue класти в `data` все підряд, включно з відфільтрованими списками. У React це дубль, який розсинхронізується (див. 1.4).

Документація: https://react.dev/learn/state-a-components-memory , https://react.dev/reference/react/useState

---

## 2. Стан як знімок

### 2.1. Ідея
Коли React викликає твій компонент, він дає йому стан **на момент цього рендеру**. Усе, що компонент повертає (JSX, обробники подій), «бачить» саме ці значення, як фотографію. `setX` не змінює змінну `x` у вже запущеному коді: він **замовляє новий рендер** з новим значенням.

Цикл, коротко (детально на Дні 4):
1. **trigger**: виклик сеттера ставить оновлення в чергу;
2. **render**: React викликає функцію компонента, `useState` повертає вже нове значення;
3. **commit**: React вносить у DOM лише різницю.

### 2.2. Приклади
**Значення після сеттера не змінюється:**
```tsx
const [count, setCount] = useState(0)

function handleClick() {
  setCount(count + 1)
  console.log(count)      // 0, а не 1: це змінна з ПОТОЧНОГО рендеру
}
```

**Навіть затримка не допомагає:**
```tsx
function handleSend() {
  setMessage('')                       // очищаємо поле
  setTimeout(() => {
    alert(`Надіслано: ${message}`)     // старий текст: замикання «запам'ятало» знімок
  }, 1000)
}
```
Це не баг, а гарантія: обробник працює з узгодженим набором значень, і стан не «пливе» посеред виконання.

**Що робити, якщо нове значення потрібне одразу:** обчисли його в локальну змінну.
```tsx
function handleAddToCart(product: Product) {
  const nextCart = [...cart, product]
  setCart(nextCart)
  sendAnalytics(nextCart.length)       // ✅ працюємо з nextCart, а не з cart
}
```

### Vue 2 → React
```js
// Vue 2
this.count++
console.log(this.count)    // 1 — дані змінились одразу (DOM оновиться пізніше, після $nextTick)
```
```tsx
// React
setCount(count + 1)
console.log(count)         // 0 — нове значення буде лише в наступному рендері
```
**Різниця в мисленні.** У Vue одна жива змінна, яку всі бачать змінену одразу. У React кожен рендер має **свою копію** стану, і обробник назавжди прив'язаний до копії того рендеру, в якому його створено.

### Пастка Vue-розробника
Логіка «встав значення і одразу прочитай його»:
```tsx
setQuery(newQuery)
search(query)              // ❌ шукає за СТАРИМ запитом
search(newQuery)           // ✅ передай значення, яке щойно встановив
```

Документація: https://react.dev/learn/render-and-commit , https://react.dev/learn/state-as-a-snapshot

---

## 3. Батчинг і функція-оновлювач

### 3.1. Батчинг: React чекає кінця обробника
React не рендерить після кожного `setX`. Він **складає оновлення в чергу** і обробляє їх разом після того, як увесь код обробника виконався. Це **батчинг**: один ре-рендер замість п'яти, і UI ніколи не показує «напівоновлений» стан. Починаючи з React 18, батчинг працює всюди: в обробниках, у `setTimeout`, у промісах.

### 3.2. Чому `setCount(count + 1)` тричі дає +1
```tsx
// count у цьому рендері = 0
function handleClick() {
  setCount(count + 1)   // setCount(0 + 1) → «заміни на 1»
  setCount(count + 1)   // setCount(0 + 1) → «заміни на 1»
  setCount(count + 1)   // setCount(0 + 1) → «заміни на 1»
}                        // результат: 1
```
`count` — знімок (розділ 2), і в усіх трьох рядках він `0`. Кожен виклик каже «заміни на 1».

### 3.3. Функція-оновлювач: `setX(prev => ...)`
Якщо передати в сеттер **функцію**, React покладе в чергу її, а не значення. Під час наступного рендеру він викличе функції по черзі, передаючи кожній результат попередньої.
```tsx
function handleClick() {
  setCount(c => c + 1)   // 0 → 1
  setCount(c => c + 1)   // 1 → 2
  setCount(c => c + 1)   // 2 → 3
}                         // результат: 3
```

**Змішування значень і функцій** (так React рахує чергу):
| Черга | Як React її проходить | Результат (старт 0) |
|---|---|---|
| `setN(n + 5); setN(m => m + 1)` | «заміни на 5», потім 5 + 1 | 6 |
| `setN(m => m + 1); setN(42)` | 0 + 1 = 1, потім «заміни на 42» | 42 |
| `setN(n + 1); setN(n + 1)` | «заміни на 1» двічі | 1 |

### 3.4. Коли потрібен оновлювач
- Нове значення залежить від попереднього **і** оновлень кілька підряд (кнопка «+3», виклик однієї функції-хелпера в циклі).
- Оновлення відбувається «пізніше» (у `setTimeout`, після `await`), де знімок уже застарів.
- Для масивів і об'єктів у стані це особливо важливо: кожен наступний виклик має отримати масив **з урахуванням** попередніх змін.

```tsx
// хелпер додає запис у лог; його викликають кілька разів поспіль
function addLog(text: string) {
  setLogs([...logs, text])          // ❌ кожен виклик бере той самий старий logs → лишиться тільки останній
  setLogs(prev => [...prev, text])  // ✅ кожен виклик додає до результату попереднього
}

function handleImport() {
  addLog('Початок імпорту')
  addLog('Завантажено 10 записів')  // з ❌-версією в лозі буде лише цей рядок
}
```
Те саме стосується **всього**, що обчислюється з попереднього стану всередині хелпера (наприклад, новий `id` як «максимальний + 1»): рахуй це з `prev` всередині оновлювача, а не зі знімка.

**Назва аргументу.** Пишуть першу літеру (`c => c + 1`), `prev`, або повну назву (`prevLogs`). Головне — не називати його так само, як змінну стану, щоб не плутати.

**Оновлювач має бути чистим.** Без побічних ефектів (запитів, `console.log` з логікою, мутацій зовнішніх змінних): у `StrictMode` React навмисно викликає його двічі, щоб виявити домішки.

### Vue 2 → React
У Vue прямого аналога немає, бо проблеми немає: `this.count++` тричі одразу змінює дані тричі. Vue теж батчить, але **оновлення DOM**, а не дані. У React батчиться саме **стан**: дані до кінця обробника не змінюються.

### Пастка Vue-розробника
Думати, що `setX` — це «присвоєння, яке ще й перемальовує». Насправді це **замовлення на майбутнє**. Якщо оновлень кілька і вони залежать від попереднього значення, пиши `setX(prev => ...)`.

Документація: https://react.dev/learn/queueing-a-series-of-state-updates

---

## 4. Незмінність: об'єкти й масиви в стані

### 4.1. Ідея і навіщо
React вирішує, чи треба ре-рендер, порівнюючи старий і новий стан через `Object.is` (тобто **за посиланням** для об'єктів і масивів). Якщо змінити масив «на місці» і передати той самий масив у сеттер, посилання не змінилось, і React вирішить, що нічого не сталося.

```tsx
products.push(newProduct)
setProducts(products)          // ❌ той самий масив → React пропускає ре-рендер
setProducts([...products, newProduct])   // ✅ новий масив → новий рендер
```
ESLint такий `push` **не ловить**, тож це на твоїй відповідальності.

Ще причини незмінності: старі знімки стану лишаються правильними (розділ 2), DevTools показують історію змін, а на Дні 9 `memo` зможе швидко порівнювати props за посиланням.

### 4.2. Об'єкти
```tsx
const [user, setUser] = useState<User>({ name: 'Олена', address: { city: 'Київ', zip: '01001' } })

// змінити одне поле: копія + перевизначення
setUser({ ...user, name: 'Ірина' })

// вкладений об'єкт: копіюємо КОЖЕН рівень, який змінюється
setUser({ ...user, address: { ...user.address, city: 'Львів' } })

// ❌ user.address.city = 'Львів'; setUser({ ...user })
//    зовнішній об'єкт новий, але вкладений той самий і змінений на місці: старий знімок теж «зламано»
```
Spread копіює **поверхнево**: вкладені об'єкти лишаються спільними. Тому копіюй ланцюжок до місця зміни.

### 4.3. Масиви: шпаргалка
| Операція | ❌ Мутує (не використовуй для стану) | ✅ Повертає новий масив |
|---|---|---|
| Додати в кінець | `push` | `[...arr, item]` |
| Додати на початок | `unshift` | `[item, ...arr]` |
| Видалити | `splice`, `pop`, `shift` | `filter` |
| Замінити / оновити елемент | `arr[i] = x`, `item.field = x` | `map` |
| Вставити в середину | `splice` | `[...arr.slice(0, i), item, ...arr.slice(i)]` або `toSpliced` |
| Сортувати / розвернути | `sort`, `reverse` | `toSorted`, `toReversed` (ES2023, у проєкті доступні) або `[...arr].sort()` |

### 4.4. Приклади на `Product`
```tsx
interface Product { id: string; name: string; inStock: boolean }

// видалити за id
setProducts(prev => prev.filter(p => p.id !== id))

// оновити один елемент: для потрібного — НОВИЙ об'єкт, решту повертаємо як є
setProducts(prev => prev.map(p =>
  p.id === id ? { ...p, inStock: !p.inStock } : p
))

// відсортований вигляд для рендеру (стан не змінюється)
const sorted = products.toSorted((a, b) => a.name.localeCompare(b.name))
```
Зверни увагу на `map`: `p.inStock = !p.inStock; return p` — теж мутація, хоч і всередині `map`. Новий об'єкт через spread обов'язковий.

### Vue 2 → React
```js
// Vue 2: мутація — це і є спосіб оновлення
this.products.push(product)
this.products.splice(i, 1)
this.$set(this.products, i, newProduct)   // обхід обмеження реактивності для arr[i] = x
```
```tsx
// React: тільки заміна
setProducts(prev => [...prev, product])
setProducts(prev => prev.filter(p => p.id !== id))
setProducts(prev => prev.map(p => (p.id === id ? newProduct : p)))
```
**Різниця в мисленні.** Vue 2 обгортає масиви й об'єкти, перехоплює `push` і запис у поля, тому мутація = оновлення (крім відомих винятків, для яких є `Vue.set`). React нічого не перехоплює: він бачить лише те, що ти передав у сеттер, і порівнює посилання.

### Пастки Vue-розробника
**1. `push` / `splice` за звичкою.** Див. 4.1. Симптом: дані «змінились» (видно в `console.log`), а екран ні.

**2. `sort()` під час рендеру.**
```tsx
const sorted = products.sort(byName)       // ❌ мутує масив зі стану прямо в рендері
const sorted = products.toSorted(byName)   // ✅ копія
```

**3. Копія масиву, але мутація елемента.**
```tsx
const next = [...products]
next[0].inStock = false        // ❌ next новий, але next[0] — той самий об'єкт, що й у старому стані
setProducts(next)
```
Правильно: `map` з новим об'єктом для зміненого елемента (4.4).

Для глибоко вкладеного стану існує бібліотека Immer (дозволяє писати «мутаційно», а створює копії), її ж використовує Redux Toolkit (День 18). Поки обходимось spread.

Документація: https://react.dev/learn/updating-objects-in-state , https://react.dev/learn/updating-arrays-in-state

---

## 5. Події

### 5.1. Обробник: передати функцію, а не викликати
```tsx
function handleClick() { console.log('click') }

<button type="button" onClick={handleClick}>OK</button>        // ✅ функція
<button type="button" onClick={handleClick()}>OK</button>      // ❌ виклик під час рендеру
<button type="button" onClick={() => { remove(user.id) }}>×</button>  // ✅ потрібен аргумент → обгортка
```
**Фігурні дужки в стрілці обов'язкові**, якщо функція всередині повертає `void` (сеттери, більшість обробників). `onClick={() => setOpen(true)}` ESLint позначить помилкою `@typescript-eslint/no-confusing-void-expression`: стрілка без дужок «повертає» результат `setOpen`, який є `void`. Пиши `onClick={() => { setOpen(true) }}`.

**Конвенція назв:**
- функція-обробник у компоненті: `handleЩось` (`handleSubmit`, `handleDeleteClick`);
- prop, що приймає обробник: `onЩось` (`onDelete`, `onToggle`), як у вбудованих `onClick`.

### 5.2. Типізація подій
Якщо обробник написано **інлайн**, TS сам виведе тип події з атрибута:
```tsx
<input value={name} onChange={e => { setName(e.target.value) }} />   // e: ChangeEvent<HTMLInputElement>
```
Якщо обробник — окрема функція, тип пишеш сам. Типи імпортуй через `import type` (TS `verbatimModuleSyntax`):
```tsx
import type { ChangeEvent, MouseEvent, SubmitEvent } from 'react'

function handleNameChange(e: ChangeEvent<HTMLInputElement>) { setName(e.target.value) }
function handleSizeChange(e: ChangeEvent<HTMLSelectElement>) { /* e.target.value: string */ }
function handleRowClick(e: MouseEvent<HTMLLIElement>) { /* ... */ }
function handleSubmit(e: SubmitEvent<HTMLFormElement>) { e.preventDefault() }
```
| Подія | Тип | Елемент у generic |
|---|---|---|
| `onChange` інпута / textarea / select | `ChangeEvent<T>` | `HTMLInputElement`, `HTMLTextAreaElement`, `HTMLSelectElement` |
| `onClick` | `MouseEvent<T>` | `HTMLButtonElement`, `HTMLLIElement`, ... |
| `onSubmit` форми | `SubmitEvent<HTMLFormElement>` | |
| `onKeyDown` | `KeyboardEvent<T>` | |

**Важливо: `FormEvent` застарів.** У старих статтях і в багатьох проєктах пишуть `React.FormEvent<HTMLFormElement>`. У `@types/react` 19.3 він позначений `@deprecated` (такої події в DOM немає), і наш ESLint видасть помилку `@typescript-eslint/no-deprecated`. Для `onSubmit` використовуй `SubmitEvent`, для `onChange` — `ChangeEvent`.

Ці `MouseEvent`, `SubmitEvent` — **синтетичні** події React (обгортки над нативними з тим самим API), тому імпортуються з `react`, а не беруться з глобальних типів DOM.

### 5.3. Спливання, `stopPropagation`, `preventDefault`
Подія спливає від елемента, на якому сталась, вгору по дереву: клік по кнопці всередині рядка спрацює і на кнопці, і на рядку.
```tsx
<li className="row" onClick={() => { openProduct(product.id) }}>
  {product.name}
  <button type="button" onClick={e => {
    e.stopPropagation()       // клік не дійде до <li>: товар не відкриється
    removeProduct(product.id)
  }}>
    Видалити
  </button>
</li>
```
- `e.stopPropagation()` — зупиняє спливання до батьківських обробників.
- `e.preventDefault()` — скасовує **дію браузера за замовчуванням**: відправку форми з перезавантаженням сторінки, перехід за посиланням. На спливання не впливає.
- `e.target` — елемент, де подія сталась; `e.currentTarget` — елемент, на якому висить обробник.

```tsx
function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
  e.preventDefault()          // без цього браузер відправить форму і перезавантажить сторінку,
  saveComment(text)           // а весь стан React зникне
}
<form onSubmit={handleSubmit}> ... <button type="submit">Надіслати</button></form>
```
`onSubmit` вішають на `<form>`, а не `onClick` на кнопку: так форма відправляється і кліком, і клавішею Enter у полі.

### 5.4. Обробник як prop
Дочірній компонент не змінює стан батька напряму. Батько передає йому **функцію**, а дитина її викликає. Це аналог `$emit` (детально, з підйомом стану, на Дні 3).
```tsx
interface ReviewItemProps {
  review: Review
  onDelete: (id: number) => void     // «коли треба видалити — виклич це з id»
}

export function ReviewItem({ review, onDelete }: ReviewItemProps) {
  return (
    <li>
      {review.text}
      <button type="button" onClick={() => { onDelete(review.id) }}>×</button>
    </li>
  )
}

// у батька: стан і логіка видалення живуть тут
<ReviewItem review={r} onDelete={handleDeleteReview} />
```

### Vue 2 → React
| Vue 2 | React |
|---|---|
| `@click="save"` | `onClick={save}` |
| `@click="remove(item.id)"` | `onClick={() => { remove(item.id) }}` |
| `@click.stop="..."` | `e.stopPropagation()` усередині обробника |
| `@submit.prevent="save"` | `onSubmit={e => { e.preventDefault(); save() }}` |
| `@keyup.enter="send"` | `onKeyUp={e => { if (e.key === 'Enter') send() }}` |
| `$emit('delete', id)` | виклик prop `onDelete(id)` |

**Різниця в мисленні.** Модифікаторів немає: усе, що Vue робив директивою, у React — звичайний JS в обробнику. Немає й системи подій компонентів: «подія» дитини — це просто функція з props.

### Пастки Vue-розробника
1. `onClick={remove(id)}` — у Vue `@click="remove(id)"` працює, бо Vue сам обгортає вираз у функцію. У React це виклик під час рендеру.
2. Забутий `preventDefault()` у `onSubmit`: сторінка перезавантажується, стан зникає.
3. `<button>` без `type` всередині форми за замовчуванням має `type="submit"` і відправляє форму. Кнопкам, які не відправляють форму, завжди пиши `type="button"`.

Документація: https://react.dev/learn/responding-to-events , https://react.dev/learn/typescript#typing-dom-events

---

## 6. Умовний рендер: пастка `{count && ...}` (повтор)
На Дні 1 ми бачили: `0 && <X />` повертає `0`, а число React рендерить як текст.
```tsx
{selectedCount && <p>Вибрано: {selectedCount}</p>}        // ❌ при 0 на сторінці «0»
{selectedCount > 0 && <p>Вибрано: {selectedCount}</p>}    // ✅ boolean
{selectedCount > 0 ? <p>Вибрано: {selectedCount}</p> : null}   // ✅ тернарний
```
Те саме з `NaN` і з довжиною масиву (`items.length && ...`). Наш ESLint це ловить: правило `react-x/no-leaked-conditional-rendering` («Potential leaked value ...»). Зі стрічками `&&` безпечний (`''` не рендериться), але правило може попросити явного порівняння, і це нормально.

**Vue 2:** `v-if="count"` приводить до boolean сам. У JSX `&&` повертає саме значення лівої частини.

Документація: https://react.dev/learn/conditional-rendering#logical-and-operator-

---

## 7. Списки: чому індекс як `key` ламає стан

### 7.1. Ідея
`key` каже React, **який елемент масиву є який** між рендерами. Стан елемента (текст в інпуті, фокус, локальний `useState` дочірнього компонента) прив'язаний до ключа. Якщо ключ — індекс, то ключ означає **позицію**, а не сутність.

### 7.2. Приклад поломки
```tsx
{users.map((user, index) => (
  <li key={index}>                      {/* ❌ ключ = позиція */}
    {user.name}
    <input placeholder="Нотатка" />      {/* некерований інпут: значення живе в DOM */}
    <button type="button" onClick={() => { removeUser(user.id) }}>×</button>
  </li>
))}
```
1. Список: Олена (key 0), Ірина (key 1). У нотатці Олени пишеш «зателефонувати».
2. Видаляєш Олену. Тепер Ірина має `index` 0, тобто key 0.
3. React бачить: «елемент з key 0 лишився, key 1 зник». Він оновлює текст у `li` з key 0 на «Ірина», а `<input>` **лишає старий**. Нотатка Олени «переїхала» до Ірини.

З `key={user.id}` React знає, що зник саме елемент Олени, і прибирає його разом з інпутом.

### 7.3. Правила
- Ключ — стабільний `id` із даних. ESLint попереджає про індекс: `react-x/no-array-index-key`.
- Індекс допустимий лише для статичного списку, який ніколи не змінює порядок і склад.
- **Не генеруй ключ під час рендеру** (`key={crypto.randomUUID()}`, `Math.random()`): кожен рендер дасть новий ключ, і React щоразу перестворюватиме всі елементи з їхнім станом.
- **Звідки брати `id` для нових елементів**: з сервера; `crypto.randomUUID()` (рядок) **у момент створення** об'єкта в обробнику; або числовий лічильник «максимальний id + 1». Лічильник рахуй з актуального стану (`prev` в оновлювачі), інакше кілька додавань поспіль отримають однаковий `id` (розділ 3). Однакові ключі React покаже в консолі: «Encountered two children with the same key».

### Vue 2 → React
Ідея та сама: `:key` у `v-for` у Vue ламається від індексу так само. У React це помітніше, бо списки компонентів з власним станом трапляються частіше.

Документація: https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key

---

## 8. Керовані інпути і форми

### 8.1. Ідея
Двостороннього зв'язування в React немає. **Керований** (controlled) інпут — це поле, значення якого **завжди береться зі стану**: `value={state}`, а кожне введення йде через `onChange` у сеттер. Джерело правди — стан React, а DOM лише показує його.

```tsx
const [email, setEmail] = useState('')

<input
  className="input"
  value={email}                                     // показує стан
  onChange={e => { setEmail(e.target.value) }}      // кожна клавіша → новий стан → ре-рендер
/>
```
Навіщо так складно: зі значенням можна робити що завгодно **на кожному кроці**: обрізати, валідувати, вимикати кнопку, очищати поле після відправки простим `setEmail('')`.

### 8.2. Різновиди полів
| Поле | Атрибут значення | Звідки брати нове значення |
|---|---|---|
| `<input type="text">`, `<textarea>` | `value` | `e.target.value` (рядок) |
| `<input type="checkbox">` | `checked` | `e.target.checked` (boolean) |
| `<select>` | `value` на самому `<select>` (не `selected` на `option`) | `e.target.value` (рядок) |
| `<input type="number">` | `value` | `e.target.value` — **теж рядок**, перетворюй через `Number(...)` |
| `<input type="radio">` | `checked={value === 'x'}` | `e.target.value` |

```tsx
// checkbox
<input type="checkbox" checked={agreed} onChange={e => { setAgreed(e.target.checked) }} />

// textarea: значення в атрибуті value, а не між тегами
<textarea value={bio} onChange={e => { setBio(e.target.value) }} />
```

### 8.3. `select` зі значенням-union
`e.target.value` завжди `string`, а в стані лежить `Size` (`'sm' | 'md' | 'lg'`). Передати `string` у `setSize` TS не дасть. Варіанти:
- `setSize(e.target.value as Size)` — працює, але `as` вимикає перевірку: якщо в розмітці опечатка в `value`, TS промовчить;
- **type guard** (type predicate) — функція, яка перевіряє значення в рантаймі і звужує тип:
```tsx
type Size = 'sm' | 'md' | 'lg'

function isSize(value: string): value is Size {
  return value === 'sm' || value === 'md' || value === 'lg'
}

function handleSizeChange(e: ChangeEvent<HTMLSelectElement>) {
  if (isSize(e.target.value)) {
    setSize(e.target.value)      // тут TS уже знає, що це Size
  }
}
```

### 8.4. Форма цілком
```tsx
const [text, setText] = useState('')
const isEmpty = text.trim() === ''                  // похідне значення, не стан

function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
  e.preventDefault()
  if (isEmpty) return
  addComment(text.trim())
  setText('')                                       // очищення поля = просто новий стан
}

return (
  <form onSubmit={handleSubmit}>
    <input className="input" value={text} onChange={e => { setText(e.target.value) }} />
    <button type="submit" disabled={isEmpty}>Надіслати</button>
  </form>
)
```

### 8.5. Некеровані поля (коротко)
`<input defaultValue="..." />` без `value`: значення живе в DOM, React задає лише початкове. Читають його з `FormData` або через ref. Детально на Дні 3 (як API компонента), Дні 6 (refs) і Дні 13 (форми з Actions).

### Vue 2 → React
| Vue 2 | React |
|---|---|
| `v-model="email"` | `value={email}` + `onChange={e => { setEmail(e.target.value) }}` |
| `v-model.trim` | `.trim()` вручну (зазвичай при відправці) |
| `v-model.number` | `Number(e.target.value)` вручну |
| `v-model.lazy` | прямого аналога немає: `onBlur` замість `onChange` |
| `v-model` на checkbox | `checked` + `e.target.checked` |
| `<select v-model="size">` | `<select value={size} onChange={...}>` |

**Різниця в мисленні.** `v-model` — двостороннє зв'язування: DOM і дані синхронізує Vue. У React потік **односпрямований**: стан → `value` → DOM; введення → `onChange` → сеттер → новий стан → новий рендер. Синхронізацію пишеш ти, зате вона явна і в неї можна вклинитись.

### Пастки Vue-розробника
**1. `value` без `onChange`.** Поле стає «замороженим»: React повертає в нього значення зі стану після кожного натискання. У консолі попередження: «You provided a `value` prop to a form field without an `onChange` handler».
```tsx
<input value={name} />                                       // ❌ нічого не ввести
<input value={name} onChange={e => { setName(e.target.value) }} />   // ✅
```
**2. `value={undefined}` → потім рядок.** Поле перемикається з некерованого на кероване, React попереджає. Початкове значення в стані має бути `''`, а не `undefined`.
**3. `onInput` замість `onChange`.** У React `onChange` спрацьовує на **кожне** введення (як нативний `input`), а не при втраті фокусу, як нативний `change`. Пиши `onChange`.
**4. Число з інпута як рядок.** `setAge(e.target.value)` для `number`-стану: TS не пропустить, а через `as` вийде `'5' + 1 = '51'`.

Документація: https://react.dev/reference/react-dom/components/input#controlling-an-input-with-a-state-variable , https://react.dev/reference/react-dom/components/select , https://react.dev/reference/react-dom/components/form , https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates

---

## Підсумок: Vue 2 → React
| Vue 2 | React |
|---|---|
| `data() { return { x: 0 } }` | `const [x, setX] = useState(0)` |
| `this.x = 5` (змінюється одразу) | `setX(5)` (нове значення в наступному рендері) |
| `this.x++` тричі = +3 | `setX(x + 1)` тричі = +1; `setX(p => p + 1)` тричі = +3 |
| `this.items.push(i)` | `setItems(prev => [...prev, i])` |
| `this.items.splice(idx, 1)` | `setItems(prev => prev.filter(...))` |
| `this.$set(arr, i, v)` / `item.done = true` | `setItems(prev => prev.map(...))` з новим об'єктом |
| `computed` | вираз у тілі компонента |
| `@click.stop` / `@submit.prevent` | `e.stopPropagation()` / `e.preventDefault()` |
| `$emit('delete', id)` | `onDelete(id)` — функція з props |
| `v-model` | `value` + `onChange` |
| `:key="item.id"` | `key={item.id}`, не індекс |
