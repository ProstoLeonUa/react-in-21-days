# День 1. Теорія: JSX, компоненти, props, TypeScript

Версії проєкту: React 19, Vite 8, TypeScript 6.

> Приклади в теорії навмисно про інші сутності (`User`, `Product`, `Avatar`), а не про `Task` із завдання: так ти бачиш принцип, а не готовий розв'язок.

## Теми дня
1. Точка входу й структура проєкту (Vite + React)
2. Компоненти як функції, JSX і його правила
3. Умовний рендер: усі способи і коли який обирати
4. Списки: `.map` і `key`
5. Props: які бувають, як оголошувати, передавати й типізувати
6. `children` і кілька областей для вмісту через props
7. Один корінь і фрагменти
8. Стилі: `className`, складання класів, `style`, чому CSS компонента діє глобально
9. React DevTools

## Додаткова література й документація
**React (офіційна документація):**
- Ваш перший компонент: https://react.dev/learn/your-first-component
- Імпорт і експорт компонентів: https://react.dev/learn/importing-and-exporting-components
- Розмітка JSX: https://react.dev/learn/writing-markup-with-jsx
- JavaScript у JSX (фігурні дужки): https://react.dev/learn/javascript-in-jsx-with-curly-braces
- Передача props: https://react.dev/learn/passing-props-to-a-component
- Умовний рендер: https://react.dev/learn/conditional-rendering
- Рендер списків: https://react.dev/learn/rendering-lists
- React + TypeScript: https://react.dev/learn/typescript
- Fragment: https://react.dev/reference/react/Fragment
- Спільні компоненти DOM (className, style): https://react.dev/reference/react-dom/components/common
- React Developer Tools: https://react.dev/learn/react-developer-tools

**TypeScript:** https://www.typescriptlang.org/docs/handbook/2/everyday-types.html (union-типи), https://www.typescriptlang.org/docs/handbook/2/objects.html (необов'язкові поля)
**MDN:** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map
**Vite (CSS):** https://vite.dev/guide/features.html#css

Якщо якесь посилання не відкривається, напиши мені: документація іноді змінює адреси.

---

## 1. Точка входу

**Ідея.** Браузер відкриває `index.html`, у якому є порожній `<div id="root">` і скрипт `src/main.tsx`. `main.tsx` каже React: «керуй цим `div` і намалюй у ньому `App`». Далі весь UI — це дерево компонентів, що росте з `App`.

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'      // глобальні стилі підключаються тут, один раз
import App from './App'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Елемент #root не знайдено в index.html')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- `createRoot(element)` створює корінь React у DOM-елементі, а `.render(<App />)` малює в ньому дерево компонентів.
- `getElementById` повертає `HTMLElement | null`. Шаблон Vite пише `getElementById('root')!`: оператор `!` каже TS «повір, тут не `null`» і просто вимикає перевірку. ESLint забороняє це правилом `@typescript-eslint/no-non-null-assertion`. Канонічний варіант (вище): явна перевірка, після якої TS сам звужує тип до `HTMLElement` (type narrowing).

**`<StrictMode>`** — обгортка тільки для режиму розробки. Вона навмисно викликає деякі речі двічі (рендер, ефекти), щоб ти помітив помилки раніше. У продакшн-збірці її немає. Чому саме двічі, розберемо на Дні 4.

Документація: https://react.dev/reference/react-dom/client/createRoot, https://react.dev/reference/react/StrictMode

---

## 2. Компонент і JSX

### 2.1. Компонент — це функція
**Ідея.** Компонент у React — звичайна функція, яка приймає об'єкт props і повертає опис UI (JSX). Окремих секцій для даних, методів чи шаблону немає: усе живе в тілі функції.

```tsx
interface Props { title: string }

export function PageTitle({ title }: Props) {
  return <h1 className="title">{title}</h1>
}
```

**Правила компонента:**
| Правило | Приклад | Чому |
|---|---|---|
| Ім'я з **великої літери** | `PageTitle`, не `pageTitle` | JSX з малої літери (`<div>`) React вважає HTML-тегом, з великої (`<PageTitle>`) — компонентом. `<pageTitle />` React спробує створити як невідомий HTML-тег. |
| Повертає JSX, рядок, число, `null` або масив | `return null` — нічого не показати | `null` — нормальний спосіб «не рендерити нічого» |
| Не оголошуй компонент усередині іншого компонента | — | Кожен рендер створюватиме «новий» компонент, і React скидатиме його стан. Детально на Дні 4. |

**Два види експорту:**
```tsx
// іменований: імпорт строго за ім'ям
export function Avatar() { ... }
import { Avatar } from './Avatar'

// default: ім'я при імпорті довільне
export default function App() { ... }
import App from './App'
```
У курсі компоненти експортуємо **іменовано** (ім'я не зміниться при імпорті, краще автодоповнення), а `App` як `default`, бо так його очікує шаблон Vite у `main.tsx`.

### 2.2. JSX: правила
**Ідея.** JSX — синтаксичний цукор. `<h1 className="x">Hi</h1>` компілюється у виклик функції, яка створює об'єкт-опис елемента. Тому в JSX діють правила JavaScript, а не HTML.

| Правило | JSX | Чому так |
|---|---|---|
| вивести значення | `{x}` | у `{}` будь-який **вираз** JS |
| динамічний атрибут | `prop={x}` | динамічне значення завжди через `{}` |
| рядок-літерал | `prop="text"` | рядок можна в лапках |
| обробник події | `onClick={fn}` | camelCase; передаємо **функцію**, а не її виклик |
| клас і `for` | `className`, `htmlFor` | `class` і `for` — зарезервовані слова в JS |
| інлайн-стиль | `style={{ color: 'red' }}` | `style` приймає об'єкт, властивості в camelCase |
| порожні теги | `<img />` | кожен тег має бути закритий |
| коментар | `{/* ... */}` | коментар — це JS-коментар у `{}` |
| атрибути з кількох слів | `tabIndex`, `maxLength` | атрибути в camelCase (крім `aria-*` і `data-*`) |

### 2.3. Що можна писати в `{}`
У `{}` можна будь-який **вираз** (те, що повертає значення). **Інструкції** (`if`, `for`, `const`) — не можна.

```tsx
const user = { name: 'Олена', age: 30 }
const tags = ['admin', 'editor']

<p>{user.name}</p>                       {/* змінна, поле об'єкта */}
<p>{user.age + 1}</p>                    {/* арифметика */}
<p>{user.name.toUpperCase()}</p>         {/* виклик методу */}
<p>{tags.join(', ')}</p>                 {/* виклик функції */}
<p>{user.age >= 18 ? 'Дорослий' : 'Дитина'}</p>  {/* тернарний оператор */}
<p>{`Привіт, ${user.name}!`}</p>         {/* шаблонний рядок */}
```

**Що з'явиться на сторінці:**
| Значення в `{}` | Результат |
|---|---|
| рядок, число | виводиться як текст |
| `true`, `false`, `null`, `undefined` | **нічого** (порожньо) |
| масив JSX-елементів | кожен елемент по черзі (так працюють списки) |
| звичайний об'єкт `{a: 1}` | **помилка**: «Objects are not valid as a React child» |

**Типова пастка:** `onClick={handleClick()}` замість `onClick={handleClick}`. У першому випадку функція виконується **під час рендеру**, а в `onClick` потрапляє її результат. Якщо треба передати аргумент, загорни виклик у стрілку: `onClick={() => { handleClick(id) }}`.

**Модель мислення.** JSX — це JavaScript, а не окрема мова шаблонів. Тому для умов і циклів немає спеціальних директив: використовуєш `&&`, `? :`, `.map()`.

Документація: https://react.dev/learn/your-first-component, https://react.dev/learn/writing-markup-with-jsx, https://react.dev/learn/javascript-in-jsx-with-curly-braces

---

## 3. Умовний рендер: усі способи

**Ідея.** Спеціальної конструкції для умов немає. Умова — це звичайний JS: обираєш, *яке значення* повернути або вставити в `{}`.

### Спосіб 1. `&&` — «показати або нічого»
```tsx
{isAdmin && <span className="badge">Адмін</span>}
```
Якщо `isAdmin` = `false`, вираз дає `false`, а `false` React не рендерить. **Коли:** один елемент, який або є, або його немає.

### Спосіб 2. Тернарний `? :` — «одне або інше»
```tsx
{user ? <p>Привіт, {user.name}</p> : <p>Увійдіть</p>}
```
**Коли:** два варіанти розмітки в одному місці.

### Спосіб 3. Ранній `return` — коли змінюється весь компонент
```tsx
export function ProductList({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p>Товарів немає</p>     // зовсім інша розмітка
  }
  return <ul>...</ul>
}
```
**Коли:** «порожній стан», «завантаження», «помилка», тобто компонент цілком виглядає інакше. Тут можна звичайний `if`, бо це тіло функції, а не JSX.

### Спосіб 4. Змінна з JSX — коли умова складна
```tsx
let status
if (order.paid) status = <span>Оплачено</span>
else if (order.cancelled) status = <span>Скасовано</span>
else status = <span>Очікує</span>

return <div>{status}</div>
```
**Коли:** три і більше варіантів. Вкладені тернарники (`a ? x : b ? y : z`) погано читаються.

### Спосіб 5. Умовний атрибут або клас
```tsx
<button disabled={!isValid}>Зберегти</button>
<p className={isError ? 'msg msg--error' : 'msg'}>...</p>
```

### Пастки
**1. `0` на екрані.**
```tsx
{items.length && <List />}       // ❌ якщо length = 0, на сторінці з'явиться "0"
{items.length > 0 && <List />}   // ✅
```
Чому: `0 && x` повертає `0`, а число React рендерить як текст. `false` і `null` він не рендерить.

**2. Порожній рядок.** `{name && <p>{name}</p>}`: якщо `name === ''`, нічого не виведеться, і це добре (`''` теж не рендериться). Але з числами будь уважний, див. пастку 1.

**3. Сховати ≠ не рендерити.** Умовний рендер **видаляє** елемент з DOM. Щоб лише сховати, використовуй клас або атрибут `hidden`: `<div hidden={!isOpen}>`.

Документація: https://react.dev/learn/conditional-rendering

---

## 4. Списки: `.map` і `key`

**Ідея.** Спеціальної конструкції для циклів немає. Перетворюєш масив даних на масив JSX-елементів через `.map()`. React уміє рендерити масиви.

```tsx
<ul>
  {users.map(user => (
    <li key={user.id}>{user.name}</li>
  ))}
</ul>
```

### Варіанти
**Список компонентів** (найчастіше): `key` ставиться на **зовнішній** елемент, який повертає `map`.
```tsx
{users.map(user => <UserCard key={user.id} user={user} />)}
```

**Компонент у `li`:** якщо `map` повертає `<li>`, `key` на `<li>`, а не на компоненті всередині.
```tsx
{users.map(user => (
  <li key={user.id}>
    <UserCard user={user} />     {/* тут key не потрібен */}
  </li>
))}
```

**Фільтр + map:** спершу відбираєш, потім рендериш.
```tsx
{users.filter(u => u.active).map(u => <li key={u.id}>{u.name}</li>)}
```

### `key`: навіщо і яким він має бути
- **Навіщо.** Коли список змінюється, React порівнює старий і новий масив. `key` каже йому, «який елемент є який». Без нього React зіставляє елементи за позицією.
- **Яким:** стабільним (не змінюється між рендерами) і унікальним серед сусідів. Найкраще — `id` з даних.
- **Не індекс**, якщо список можна сортувати, фільтрувати, додавати в початок або видаляти. Видалиш перший елемент, і всі індекси зсунуться: React вирішить, що змінився кожен елемент, а стан (наприклад, текст в інпуті) «переїде» до сусіда.
- **Не `Math.random()`**: ключ буде новий на кожному рендері, і React щоразу перестворюватиме всі елементи.
- `key` — службовий атрибут, **у props компонента він не потрапляє**. Якщо компоненту потрібен id, передай його окремо: `<UserCard key={u.id} id={u.id} />`.

Документація: https://react.dev/learn/rendering-lists

---

## 5. Props

### 5.1. Що це і навіщо
**Ідея.** Props — це аргументи компонента. Батько передає дані вниз, дитина їх **тільки читає**. Технічно це **один об'єкт** першим аргументом функції, який зазвичай одразу деструктурують.

```tsx
// без деструктуризації — так теж працює, але рідко пишуть
function Greeting(props: { name: string }) {
  return <p>Привіт, {props.name}</p>
}

// з деструктуризацією — стандарт
function Greeting({ name }: { name: string }) {
  return <p>Привіт, {name}</p>
}
```

```tsx
// опис типом, значення за замовчуванням — у деструктуризації
interface AvatarProps { name: string; size?: number }

function Avatar({ name, size = 40 }: AvatarProps) { ... }
```
Props перевіряє TypeScript **до запуску**: у редакторі й під час збірки, і помилка не дасть зібрати проєкт. Під час роботи застосунку перевірки немає: типи зникають після компіляції.

### 5.2. Які бувають props: оголошення і передача

| Вид | Тип у `Props` | Як передати | Коли |
|---|---|---|---|
| Рядок | `label: string` | `label="Зберегти"` | тексти, назви |
| Число | `size: number` | `size={40}` | розміри, лічильники. Без `{}` буде рядок `"40"`! |
| Boolean | `disabled: boolean` | `disabled={true}` або просто `disabled` | прапорці-перемикачі |
| Union (набір значень) | `variant: 'primary' \| 'danger'` | `variant="danger"` | обмежений вибір; TS не дасть передати `"dangr"` |
| Об'єкт | `user: User` | `user={user}` | сутність цілком |
| Масив | `users: User[]` | `users={users}` | списки |
| Функція | `onSelect: (id: number) => void` | `onSelect={handleSelect}` | дитина повідомляє батька про подію (День 3) |
| JSX | `icon: ReactNode` | `icon={<StarIcon />}` | додаткові області вмісту |
| `children` | `children: ReactNode` | вміст між тегами | основний вміст компонента-рамки |

**Приклад: компонент з різними видами props**
```tsx
interface BadgeProps {
  text: string                              // обов'язковий рядок
  color: 'green' | 'red' | 'gray'           // union
  count?: number                            // необов'язкове число
  rounded?: boolean                         // необов'язковий прапорець
}

function Badge({ text, color, count, rounded = false }: BadgeProps) { ... }

// використання
<Badge text="Нові" color="green" count={3} rounded />
<Badge text="Архів" color="gray" />
```

### 5.3. Обов'язкові, необов'язкові, зі значенням за замовчуванням
```tsx
interface ButtonProps {
  label: string            // обов'язковий: без нього TS видасть помилку
  hint?: string            // необов'язковий: усередині тип string | undefined
  size?: 'sm' | 'md'       // необов'язковий + default нижче
}

function Button({ label, hint, size = 'md' }: ButtonProps) {
  // size тут завжди 'sm' | 'md', не undefined
  // hint може бути undefined, тому перед використанням треба перевірити:
  return <button className={`btn btn--${size}`} title={hint}>{label}</button>
}
```
- **Чому `?`, а не `string | undefined`:** з `?` поле можна взагалі не передавати. З `hint: string | undefined` його довелося б писати явно: `hint={undefined}`.
- **Default — тільки через деструктуризацію.** `Component.defaultProps` для функціональних компонентів у React 19 видалено.

### 5.4. Як передавати значення: лапки чи дужки
```tsx
<Avatar name="Олена" />          // рядок-літерал: лапки
<Avatar name={user.name} />      // змінна або вираз: дужки
<Avatar size={40} />             // число: тільки дужки
<Avatar size="40" />             // ❌ це рядок "40", TS скаже: string не number
<Toggle checked />               // boolean true: можна без значення
<Toggle checked={false} />       // false: тільки явно
```

**Spread — передати всі поля об'єкта як props:**
```tsx
const user = { name: 'Олена', size: 40 }
<Avatar {...user} />             // те саме, що name="Олена" size={40}
```
Зручно, але погіршує читабельність: не видно, що саме передається. Для сутностей краще передати об'єкт одним prop (`user={user}`).

### 5.5. Один об'єкт чи окремі поля?
```tsx
<UserCard user={user} />                          // варіант A
<UserCard name={user.name} email={user.email} />  // варіант B
```
- **A**, коли компонент відображає сутність цілком (картка користувача, задачі). Менше коду при використанні, тип `User` уже описаний.
- **B**, коли компонент універсальний і не повинен знати про `User` (наприклад, `Avatar` потрібні лише `name` і `size`, і він працює для будь-кого).

### 5.6. `type` чи `interface`
Для props обидва працюють однаково. Правило курсу задає ESLint-пресет `stylisticTypeChecked` (правило `@typescript-eslint/consistent-type-definitions`):
- **форма об'єкта** (props, сутності на кшталт `User`) → `interface`;
- **усе інше** → `type`: union (`type Size = 'sm' | 'md'`), примітиви, кортежі, похідні типи (`type UserId = User['id']`).

```ts
interface User { id: number; name: string }   // ✅ об'єкт
type Role = 'admin' | 'editor'                // ✅ union: interface тут неможливий
type User2 = { id: number }                   // ❌ ESLint: Use an `interface` instead of a `type`
```
Чому так: `interface` можна розширювати (`extends`), а помилки TS з ним коротші й читабельніші. Інлайн-тип у параметрі (`{ products }: { products: Product[] }`) правило не чіпає, але для компонента з кількома props краще окремий `interface`.

Документація: https://typescript-eslint.io/rules/consistent-type-definitions, https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#differences-between-type-aliases-and-interfaces

### 5.7. Props тільки для читання
```tsx
function Profile({ user }: { user: User }) {
  user.name = user.name.trim()      // ❌ мутація чужих даних
  const name = user.name.trim()     // ✅ нове значення в локальній змінній
}
```
React не попереджає про мутацію props, але це порушення моделі: дані належать батькові, і він не дізнається, що їх змінили. Як змінювати дані правильно, розберемо на Днях 2–3.

### Типові пастки
1. **Атрибути не прокидаються самі.** `<Avatar className="big" />` нічого не зробить, якщо `Avatar` сам не прийняв `className` і не поставив його на елемент. Як це робити правильно, буде на Дні 10.
2. **Число в лапках.** `size="40"` — рядок. Число, boolean і будь-який вираз передаються тільки через `{}`.
3. **kebab-case.** Автоматичного перетворення `user-name` на `userName` немає. Імена props пишуться точно як у типі: `userName="..."`.

Документація: https://react.dev/learn/passing-props-to-a-component, https://react.dev/learn/typescript

---

## 6. `children` і кілька областей для вмісту

### 6.1. `children`
**Ідея.** Усе, що стоїть **між** відкривним і закривним тегом компонента, React передає в спеціальний prop `children`.

```tsx
import type { ReactNode } from 'react'

interface PanelProps { children: ReactNode }

export function Panel({ children }: PanelProps) {
  return <section className="panel">{children}</section>
}
```

**Що можна передати в `children`:**
```tsx
<Panel>Просто текст</Panel>
<Panel><p>Один елемент</p></Panel>
<Panel>
  <h2>Кілька</h2>
  <p>елементів</p>
</Panel>
<Panel>{isAdmin && <AdminTools />}</Panel>   {/* навіть false/null */}
```

**Чому `ReactNode`:** це тип «усе, що React уміє відрендерити»: JSX, рядок, число, масив, `null`, `undefined`, `boolean`. Є ще `ReactElement`: він означає **тільки** JSX-елемент, без тексту і `null`. Для `children` майже завжди потрібен `ReactNode`.

**Навіщо таке потрібно.** Компоненти-«рамки»: картка, модальне вікно, панель, layout сторінки. Рамка відповідає за вигляд (відступи, тінь), а вміст вирішує той, хто її використовує.

### 6.2. Кілька областей — через props з JSX
Окремого механізму немає, бо JSX — це просто значення, і його можна передати в будь-який prop:
```tsx
interface DialogProps {
  title: ReactNode
  footer?: ReactNode
  children: ReactNode
}

function Dialog({ title, footer, children }: DialogProps) {
  return (
    <div className="dialog">
      <header>{title}</header>
      <div>{children}</div>
      {footer && <footer>{footer}</footer>}
    </div>
  )
}

<Dialog title={<b>Видалити?</b>} footer={<button>Так</button>}>
  Дію не можна скасувати.
</Dialog>
```
Якщо вмісту потрібні дані від дитини, передають функцію-prop (render props), це тема Дня 10.

Документація: https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children

---

## 7. Один корінь і фрагменти

**Ідея.** Компонент повертає **одне** значення: один кореневий елемент.
- **Чому:** компонент — функція, а функція повертає одне значення. JSX компілюється у виклик, який створює один об'єкт-елемент; два сусідні теги — це два значення, а `return a, b` у JS не існує.
- Обійти обмеження без зайвого елемента в DOM дозволяє фрагмент.

```tsx
// ❌ помилка: два кореневі елементи
return (
  <h1>Заголовок</h1>
  <p>Текст</p>
)

// ⚠️ працює, але додає зайвий div у DOM (ламає flex/grid батька, семантику списків)
return (
  <div>
    <h1>Заголовок</h1>
    <p>Текст</p>
  </div>
)

// ✅ фрагмент: групує, але в DOM його немає
return (
  <>
    <h1>Заголовок</h1>
    <p>Текст</p>
  </>
)
```

**Два записи фрагмента:**
- `<>...</>` — короткий, використовується майже завжди;
- `<Fragment key={id}>...</Fragment>` — повний (імпорт з `react`), потрібен, **коли фрагменту треба дати `key`** у списку. Короткий запис ключ не приймає.
```tsx
{terms.map(t => (
  <Fragment key={t.id}>
    <dt>{t.word}</dt>
    <dd>{t.meaning}</dd>
  </Fragment>
))}
```

Документація: https://react.dev/learn/writing-markup-with-jsx#1-return-a-single-root-element, https://react.dev/reference/react/Fragment

---

## 8. Стилі

### 8.1. `import './Card.css'` діє глобально
- Вбудованої ізоляції стилів компонента в React **немає**. `import './Card.css'` просто додає CSS на сторінку, і він діє **глобально**, навіть якщо підключений в одному компоненті.
- Тому класи називаємо за схемою `компонент__елемент` (`product-card__price`): так вони не конфліктують з іншими.
- Справжня ізоляція: CSS Modules (`Card.module.css`) або CSS-in-JS. На Дні 11 проєкт перейде на Tailwind + shadcn/ui, де проблема конфліктів класів зникає сама.
- Спільні речі (шрифти, змінні, reset) лежать в одному `styles/global.css`, а стилі компонента поруч із ним (колокація).

### 8.2. Складання класів із даних
`className` — це звичайний рядок, тому його будують звичайним JS. Спеціального синтаксису для об'єкта чи масиву класів немає.

```tsx
// 1. Шаблонний рядок: клас-модифікатор з даних
<span className={`status status-${order.status}`}>   {/* status-paid, status-new */}

// 2. Тернарний: є клас або немає
<li className={isActive ? 'menu__item menu__item--active' : 'menu__item'}>

// 3. Тернарний усередині шаблонного рядка
<li className={`menu__item ${isActive ? 'menu__item--active' : ''}`}>

// 4. Масив + filter + join — коли умов кілька
const cls = ['btn', isPrimary && 'btn--primary', isSmall && 'btn--sm']
  .filter(Boolean)
  .join(' ')
<button className={cls}>
```
**Чому шаблонний рядок кращий за ланцюжок `if`:** якщо статусів 3 або 10, код однаковий, і новий статус не потребує правок у компоненті, лише нового класу в CSS.

На практиці для складних випадків беруть маленьку бібліотеку `clsx` (у shadcn/ui на Дні 11 вона вже буде всередині утиліти `cn()`).

### 8.3. `style` — тільки для динамічних значень
```tsx
<div style={{ width: `${progress}%`, backgroundColor: color }} />
```
- Об'єкт, властивості в camelCase (`backgroundColor`), числа для `px` можна без одиниць: `{ width: 40 }`.
- Для статичного оформлення використовуй класи. `style` — для значень, які обчислюються (ширина прогрес-бару, колір з даних).

Документація: https://vite.dev/guide/features.html#css, https://react.dev/reference/react-dom/components/common

---

## 9. React DevTools
Розширення для браузера (Chrome, Firefox, Edge).
- Вкладка **Components**: дерево компонентів. Клікни на компонент і праворуч побачиш його props.
- Кнопка «оком» (або подвійний клік) показує, який DOM-елемент належить компоненту.
- Вкладка **Profiler** знадобиться на Дні 9.

**Навіщо вже зараз:** перевіряти, які props реально прийшли в компонент. Це перший крок налагодження «чому не показується».

Документація: https://react.dev/learn/react-developer-tools

---

## Підсумок
| Що потрібно | Як у React |
|---|---|
| компонент | `.tsx`: функція, що повертає JSX |
| опис props | `interface Props { name: string }` + деструктуризація |
| значення за замовчуванням | `{ size = 40 }` у деструктуризації |
| число чи вираз у prop | `size={40}` (лапки — тільки рядок) |
| вміст між тегами компонента | `children: ReactNode` |
| кілька областей для вмісту | prop `footer: ReactNode` |
| умовний рендер | `&&`, `? :`, ранній `return`, змінна з JSX |
| сховати, не прибираючи з DOM | клас або атрибут `hidden` |
| список | `.map` + `key` на зовнішньому елементі |
| умовні класи | `className` як рядок, зібраний з JS |
| стилі компонента | CSS-файл з класами `компонент__елемент` (ізоляції немає) |
| корінь | один корінь або фрагмент `<>...</>` |
| атрибути, яких немає в props | нічого не прокидається само |
