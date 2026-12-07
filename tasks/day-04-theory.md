# День 4. Теорія: як React рендерить (під капотом)

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-x` 5.

> Приклади в теорії навмисно про інші сутності (`Product`, `User`, `Order`, `Message`), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow: компоненти розбиті, стан піднятий в `App`, редагування в модалці скидається через `key`. Але `App` тримає в `editingTask` **копію об'єкта** задачі (свідоме спрощення Дня 3), а React для тебе досі трохи «чорна скринька». Сьогодні дивимось під капот: коли і навіщо React викликає твої компоненти, що він порівнює і що змінює в DOM. На цій основі виправляємо структуру стану (`editingTaskId` замість копії), додаємо статистику, яка обчислюється під час рендеру, і проводимо три експерименти: вкладений компонент, нечистий рендер, причини ре-рендерів у DevTools.

1. Цикл trigger → render → commit; компонент як функція від props і стану
2. Reconciliation: тип + позиція; чому не можна оголошувати компонент усередині іншого
3. Чистота рендеру і навіщо StrictMode рендерить двічі
4. Коли компонент ре-рендериться і чому «змінились props» — не окрема причина
5. Структура стану: без надлишкового і дубльованого стану, id замість копії, похідні дані
6. React DevTools: дерево компонентів, «Highlight updates», причини рендеру в Profiler

## Додаткова література й документація
**React (основне, читати по порядку):**
- Рендер і коміт: https://react.dev/learn/render-and-commit
- Чистота компонентів: https://react.dev/learn/keeping-components-pure
- Правило «компоненти й хуки мають бути чистими» (довідник): https://react.dev/reference/rules/components-and-hooks-must-be-pure
- `<StrictMode>`: https://react.dev/reference/react/StrictMode
- Збереження і скидання стану (повтор + пастка вкладених компонентів): https://react.dev/learn/preserving-and-resetting-state
- UI як дерево (дерево рендеру): https://react.dev/learn/understanding-your-ui-as-a-tree
- **Структура стану** (головна практична тема дня): https://react.dev/learn/choosing-the-state-structure
- Стан як знімок (повтор Дня 2, бо тут він стає зрозумілішим): https://react.dev/learn/state-as-a-snapshot
- React Developer Tools: https://react.dev/learn/react-developer-tools
- Анонс Дня 9 (як пропускати ре-рендери): https://react.dev/reference/react/memo

**ESLint-правила, які сьогодні спрацюють в експериментах:**
- `react-hooks/static-components`: https://react.dev/reference/eslint-plugin-react-hooks/lints/static-components
- `react-hooks/purity`: https://react.dev/reference/eslint-plugin-react-hooks/lints/purity
- `react-hooks/globals`: https://react.dev/reference/eslint-plugin-react-hooks/lints/globals
- `react-x/no-nested-component-definitions`: https://eslint-react.xyz/docs/rules/no-nested-component-definitions

**MDN:** елемент `<progress>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress
**Vue 2 для порівняння:** реактивність углиб: https://v2.vuejs.org/v2/guide/reactivity.html ; computed і watch: https://v2.vuejs.org/v2/guide/computed.html

---

## 1. Trigger → Render → Commit

### 1.1. Ідея і навіщо
Будь-яке оновлення екрана в React проходить три етапи (аналогія react.dev: кухня ресторану):
1. **Trigger (замовлення).** Щось просить React оновити UI. Причин лише дві: **початковий рендер** (`createRoot(...).render(<App />)`) або **оновлення стану** (виклик `setX` у цьому компоненті чи в якомусь предку).
2. **Render (приготування).** React **викликає функції твоїх компонентів**. Початковий рендер викликає кореневий компонент; повторний — той компонент, чий стан змінився, і рекурсивно всіх його дітей. Результат: нове дерево JSX-елементів (опис «як має виглядати»). На повторному рендері React тут же **з'ясовує, що змінилось** порівняно з попереднім результатом (reconciliation), але нічого з цим ще не робить. **DOM на цьому етапі не чіпається.**
3. **Commit (подача).** React застосовує до DOM **лише знайдені зміни**. Якщо результат рендеру такий самий, як минулого разу, DOM не змінюється взагалі (сам коміт при цьому все одно відбувається, просто без змін у DOM).

Після коміту браузер малює екран (paint).

```
setX(...) ──► trigger ──► render: виклик функцій компонентів ──► commit: зміни в DOM ──► paint
                         (чисті обчислення, DOM не чіпаємо)     (тільки різниця)
```

Навіщо такий поділ: етап render — це **чисті обчислення**, тому React може викликати його кілька разів, відкласти або перервати (concurrent rendering, День 20). Етап commit — єдине місце, де реально змінюється DOM, і він завжди проходить цілком.

### 1.2. Компонент як функція від props і стану
Функція компонента — це «рецепт»: отримує props і поточний знімок стану, повертає JSX. React викликає її **щоразу, коли треба знову обчислити UI**, і кожен виклик бачить свій знімок (День 2).
```tsx
interface PriceProps { amount: number; currency: string }

export function Price({ amount, currency }: PriceProps) {
  const formatted = amount.toFixed(2)          // обчислюється заново на КОЖНОМУ рендері
  return <span>{formatted} {currency}</span>   // результат = опис, не DOM
}
```
Звідси важливий наслідок: **усе, що можна обчислити з props і стану, обчислюй прямо в тілі** (розділ 5). Функцію все одно буде викликано, і значення завжди буде свіжим.

### 1.3. Приклад: що саме змінює commit
```tsx
export function Clock({ time }: { time: string }) {
  return (
    <div>
      <h1>{time}</h1>
      <input placeholder="Нотатка" />   {/* некерований інпут */}
    </div>
  )
}
```
Батько щосекунди передає новий `time`. Render викликає `Clock` щосекунди, але commit оновлює **лише текст у `<h1>`**. `<input>` лишається тим самим DOM-вузлом, тому текст, який ти в нього ввів, і фокус не губляться. (Приклад з react.dev: *Render and Commit*.)

### Vue 2 → React
```js
// Vue 2: точкова реактивність
data: () => ({ count: 0 })
// this.count++ → Vue знає, що від count залежить лише {{ count }} у шаблоні цього компонента,
// і оновлює саме його; дочірні компоненти без змінених props не оновлюються
```
```tsx
// React: виклик функції заново
const [count, setCount] = useState(0)
// setCount(c => c + 1) → React знову ВИКЛИКАЄ функцію компонента і ВСІХ його дітей,
// порівнює результат з попереднім і змінює в DOM лише різницю
```

**Різниця в моделі мислення.** Vue **відстежує залежності**: під час рендеру він записує, які реактивні властивості прочитано, і при зміні оновлює лише залежні компоненти. Шаблон компілюється в render-функцію один раз, а викликається вона тільки коли змінилась залежність. React **нічого не відстежує**: він знає лише, що «у цьому компоненті змінився стан», і заново обчислює все піддерево. Рендер у React дешевий (це звичайні виклики функцій і порівняння об'єктів), дорогим є лише DOM, а його React чіпає мінімально.

### Пастки Vue-розробника
**1. Думати, що «рендер» = «оновлення DOM».** У React це різні речі. Компонент може відрендеритись 10 разів, а DOM не змінитись жодного разу. «Зайвий рендер» сам по собі не проблема, доки він не повільний (День 9).
**2. Чекати, що змінна в тілі компонента «живе» між рендерами.**
```tsx
export function Counter() {
  let clicks = 0                                     // ❌ при кожному рендері знову 0
  return <button type="button" onClick={() => { clicks++ }}>{clicks}</button>
}
// ✅ між рендерами пам'ятає тільки стан: const [clicks, setClicks] = useState(0)
```
У Vue `data` живе в екземплярі (`this`). У React екземпляра немає: тіло функції щоразу виконується з нуля.

Документація: https://react.dev/learn/render-and-commit , https://react.dev/learn/state-as-a-snapshot

---

## 2. Reconciliation: тип + позиція

### 2.1. Ідея
**Reconciliation** (узгодження) — алгоритм, яким React порівнює нове дерево елементів з попереднім, щоб вирішити, що зберегти, що оновити, а що знищити. На Дні 3 ти вивчив правила (розділ 5.1): React дивиться на **тип компонента** і **позицію** в дереві (і `key`, якщо він є).

| На тій самій позиції | Що робить React |
|---|---|
| той самий тип, той самий `key` | **оновлює**: зберігає стан і DOM, передає нові props |
| інший тип (`<Counter>` → `<p>`, `<div>` → `<section>`) | **знищує** старе піддерево (стан + DOM) і створює нове |
| той самий тип, інший `key` | так само знищує і створює заново |

Важливе уточнення до «тип». Для React тип компонента — це **посилання на функцію**. Два компоненти однакові, лише якщо `OldType === NewType` (тобто це та сама функція в пам'яті), а не якщо в них однаковий код чи однакова назва.

### 2.2. Чому не можна оголошувати компонент усередині іншого
```tsx
export function UserSearch() {
  const [query, setQuery] = useState('')

  // ❌ на КОЖНОМУ рендері UserSearch створюється НОВА функція SearchInput
  function SearchInput() {
    return <input value={query} onChange={e => { setQuery(e.target.value) }} />
  }

  return <SearchInput />
}
```
Що відбувається:
1. ти друкуєш літеру → `setQuery` → React рендерить `UserSearch` знову;
2. рядок `function SearchInput() {...}` виконується **знову**, і створює **нову** функцію;
3. на позиції було `SearchInput` (стара функція), стало `SearchInput` (нова функція). `old !== new` → **інший тип**;
4. React знищує старий `<input>` разом з DOM-вузлом і створює новий. **Фокус втрачено** після кожної літери, а весь стан усередині `SearchInput` (якби він був) скидається.

Назва та сама, код той самий, але для React це щоразу інший компонент.

### 2.3. Як правильно
Оголошувати компоненти **на верхньому рівні модуля**, а дані передавати через props:
```tsx
interface SearchInputProps {
  value: string
  onChange: (value: string) => void
}

// ✅ функція створюється ОДИН раз, коли завантажується модуль
function SearchInput({ value, onChange }: SearchInputProps) {
  return <input value={value} onChange={e => { onChange(e.target.value) }} />
}

export function UserSearch() {
  const [query, setQuery] = useState('')
  return <SearchInput value={query} onChange={setQuery} />
}
```
Компонент може лежати в тому самому файлі, не експортуючись: важливо лише, що він оголошений **поза** іншим компонентом. Альтернатива для дрібниць: не робити компонент взагалі, а просто вставити JSX у `return` (або в змінну: `const input = <input ... />` — це **елемент**, а не тип, і проблеми немає).

### 2.4. Хто тебе підстрахує
Сучасний ESLint ловить це одразу:
- `react-x/no-nested-component-definitions` (eslint-react);
- `react-hooks/static-components` (правило React Compiler у `eslint-plugin-react-hooks` 7: «components are static, not recreated every render»).

### Vue 2 → React
```js
// Vue 2: компонент — це об'єкт опцій, який реєструється ОДИН раз
export default {
  components: { SearchInput },   // посилання стабільне весь час життя застосунку
}
```
У Vue 2 ти фізично не можеш «оголосити компонент усередині render-функції» звичним способом: компоненти реєструються в `components` один раз. Тому цієї проблеми у Vue немає, і прямої аналогії немає. У React компонент — звичайна функція, а функцію можна оголосити будь-де, зокрема там, де не можна.

### Пастки Vue-розробника
**1. «Хочу маленький підкомпонент, якому видно мій стан без props»** → оголошує всередині. Неправильно → правильно: див. 2.2 → 2.3.
**2. Плутати елемент і тип.** `const header = <h2>{title}</h2>` усередині компонента — нормально (це значення-опис). `const Header = () => <h2>{title}</h2>` усередині компонента — проблема (це новий тип на кожному рендері).

Документація: https://react.dev/learn/preserving-and-resetting-state#different-components-at-the-same-position-reset-state , https://react.dev/reference/eslint-plugin-react-hooks/lints/static-components

---

## 3. Чистота рендеру і StrictMode

### 3.1. Ідея
React припускає, що кожен компонент — **чиста функція**:
1. **займається лише своєю справою:** не змінює об'єкти чи змінні, які існували до його виклику;
2. **ті самі вхідні дані → той самий результат:** ті самі props, стан і контекст завжди дають той самий JSX.

Навіщо: React може рендерити компонент коли завгодно, скільки завгодно разів, у будь-якому порядку, перервати рендер (День 20) чи викинути результат. Це безпечно, тільки якщо рендер **нічого не змінює навколо**.

### 3.2. Що можна і чого не можна в тілі компонента
| Можна під час рендеру | Не можна під час рендеру | Де цьому місце |
|---|---|---|
| обчислювати з props і стану (`filter`, `map`, `reduce`, арифметика) | змінювати props, стан, об'єкти з props | створити новий об'єкт; `setX` у обробнику |
| створювати **нові** локальні змінні й об'єкти і змінювати **їх** | змінювати змінні поза компонентом (`counter++` на рівні модуля) | стан або ref (День 6) |
| читати props, стан, контекст | викликати `setX` безумовно | обробник події |
| | `fetch`, `localStorage.setItem`, `document.title = ...`, таймери, підписки | обробник події або ефект (День 5) |
| | `Math.random()`, `Date.now()` у результаті рендеру | значення при створенні в обробнику / ініціалізатор стану |

**Локальна мутація дозволена:**
```tsx
export function Leaderboard({ users }: { users: User[] }) {
  const rows: ReactNode[] = []                     // ✅ створено під час ЦЬОГО рендеру
  for (const u of users) rows.push(<li key={u.id}>{u.name}</li>)
  return <ol>{rows}</ol>
}
```
**Мутація зовнішнього — ні:**
```tsx
let guest = 0                                      // існувала ДО виклику компонента

function Cup() {
  guest = guest + 1                                // ❌ побічний ефект: результат залежить від того, скільки разів викликали
  return <h2>Чашка для гостя #{guest}</h2>
}
// ✅ function Cup({ guest }: { guest: number }) { return <h2>Чашка для гостя #{guest}</h2> }
```

### 3.3. Побічні ефекти: обробники і ефекти
Програма, яка нічого не змінює, нікому не потрібна: десь треба писати в `localStorage`, відправляти запити, змінювати заголовок. Ці побічні ефекти живуть **поза рендером**:
- найчастіше в **обробниках подій** (вони не виконуються під час рендеру, тому можуть бути «брудними»);
- якщо побічний ефект не прив'язаний до жодної події, а має синхронізувати UI з зовнішньою системою, — в **ефекті** (`useEffect`, День 5). Це останній варіант, а не перший.

### 3.4. StrictMode: чому все двічі
У TaskFlow `main.tsx` обгортає `<App />` у `<StrictMode>`. У **режимі розробки** він, зокрема, **викликає функцію кожного компонента двічі** (і ініціалізатори `useState`, функції-оновлювачі `setX(prev => ...)` теж), а результат другого виклику відкидає.

Навіщо: чистій функції байдуже, скільки разів її викликали, результат той самий. Нечиста (наприклад, `guest++`) дасть **різні результати**, і ти побачиш баг одразу, а не через місяць у production. У прикладі з `Cup` без StrictMode буде 1, 2, 3, а зі StrictMode 2, 4, 6.

Що варто знати:
- у **production-збірці** подвійного виклику немає, і StrictMode нічого не робить;
- у React 19 консоль показує логи **другого** виклику приглушеним кольором (у React DevTools це налаштовується);
- StrictMode також двічі монтує ефекти (mount → unmount → mount), це День 5.

### Vue 2 → React
```js
// Vue 2: computed теж мають бути без побічних ефектів (офіційна порада),
// але render-функцію Vue викликає рівно стільки разів, скільки треба, і нічого не перевіряє
computed: { total() { return this.items.length } }
```
```tsx
// React: чистота — обов'язкова вимога до ВСЬОГО тіла компонента, і StrictMode її перевіряє
const total = items.length
```
**Різниця в мисленні.** У Vue ти пишеш побічні ефекти в `methods`, `watch`, хуках життєвого циклу, а `computed` і шаблон «чисті» майже автоматично. У React **тіло компонента = шаблон + computed**, тому до нього застосовується та сама вимога, що до `computed`: лише обчислення.

### Пастки Vue-розробника
**1. Ініціалізація «як у `created`» прямо в тілі.**
```tsx
export function OrdersPage() {
  localStorage.setItem('lastPage', 'orders')      // ❌ виконується на кожному рендері (і двічі в StrictMode)
  // ✅ в обробнику кліку, який веде на сторінку, або в ефекті (День 5)
}
```
**2. Мутувати масив з props для сортування.**
```tsx
const sorted = products.sort(byPrice)              // ❌ sort змінює масив батька на місці
const sorted = products.toSorted(byPrice)          // ✅ новий масив (або [...products].sort(byPrice))
```
**3. «У мене лог друкується двічі, це баг».** Ні, це StrictMode. Баг — це коли через подвійний виклик змінюється результат.

Документація: https://react.dev/learn/keeping-components-pure , https://react.dev/reference/react/StrictMode , https://react.dev/reference/rules/components-and-hooks-must-be-pure

---

## 4. Коли компонент ре-рендериться

### 4.1. Ідея: причин лише три
Компонент рендериться повторно, якщо:
1. **змінився його власний стан** (`setX` зі значенням, яке за `Object.is` відрізняється від поточного);
2. **ре-рендериться його батько** (а отже, і всі нащадки, рекурсивно);
3. **змінилося значення контексту**, який він читає (День 8).

Чого в цьому списку **немає**: «змінились props». Props — це те, що батько передає під час **свого** рендеру. Нові props можуть з'явитися лише тоді, коли батько рендериться, тобто це вже причина №2. І навпаки: якщо батько ре-рендерився, дитина рендериться **навіть з тими самими props**.

```
App (setTasks) ──► App render ──► Header        (props ті самі, але рендериться: причина 2)
                              ├─► ProductForm   (рендериться: причина 2)
                              └─► ProductList ──► ProductRow ×N  (усі рендеряться: причина 2)
```

### 4.2. Приклади
**a) Стан опущено вниз: рендериться лише власник.**
```tsx
export function ProductForm({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('')    // друкуєш → рендериться ТІЛЬКИ ProductForm і його діти
  // ...
}
```
Ось чому на Дні 3 стан поля опускали в форму: друк у полі не зачіпає `App` і весь список.

**b) Стан у батька: рендериться все піддерево.**
```tsx
export function ShopPage() {
  const [cartCount, setCartCount] = useState(0)
  return (
    <>
      <PageTitle text="Магазин" />           {/* рендериться при кожній зміні cartCount */}
      <CartBadge count={cartCount} />
    </>
  )
}
```
`PageTitle` отримує той самий рядок, але все одно рендериться: батько викликав його знову.

**c) Встановлення того самого значення.**
```tsx
setFilter('all')   // якщо filter вже 'all' → Object.is(old, new) === true → React зазвичай пропускає рендер
setUser({ ...user }) // новий об'єкт, навіть з тими самими полями → рендер буде
```

### 4.3. Це не проблема (здебільшого)
Ре-рендер дітей «про всяк випадок» — свідоме рішення React: перевіряти всі props коштувало б дорожче, ніж просто викликати функції, а DOM однаково зміниться лише там, де є різниця. Коли це справді гальмує, є інструменти: опустити стан нижче, передати важкий вміст через `children`, `memo` / React Compiler (День 9).

### Vue 2 → React
```js
// Vue 2: дочірній компонент оновлюється, лише якщо змінились його props або його реактивні залежності
<PageTitle text="Магазин" />   // ніколи не оновиться через зміну cartCount у батька
```
```tsx
// React: дочірній компонент рендериться разом з батьком
<PageTitle text="Магазин" />   // рендериться щоразу, коли рендериться ShopPage
```
**Різниця в мисленні.** У Vue «чому компонент оновився?» → «бо змінилась залежність». У React → «бо змінився стан **десь вище або тут**». Тому в React питання №1 при оптимізації: «де живе стан і чи не надто високо?».

### Пастки Vue-розробника
**1. Шукати, «який prop змінився», щоб зрозуміти ре-рендер.** Спершу дивись, **чий стан змінився**: свій чи предка.
**2. Одразу обгортати все в `memo` / `useMemo`.** Спершу виміряй (День 9). Ре-рендер дешевий, а мемоізація має свою ціну і легко ламається.

Документація: https://react.dev/learn/render-and-commit#step-1-trigger-a-render , https://react.dev/reference/react/memo

---

## 5. Структура стану

### 5.1. Ідея: у стані лише те, що не можна обчислити
«Структура стану» — це відповідь на питання **«що саме класти в `useState`»**. Правило: у стані має лежати **мінімум даних**, з якого можна отримати все інше. Що більше ти зберігаєш, то більше місць, які треба вручну оновлювати разом. Рано чи пізно ти одне з них забудеш, і екран почне показувати неправду.

Перевірка з react.dev (*Thinking in React*, крок 3). Для кожного значення спитай себе:
1. Воно **ніколи не змінюється**? → це не стан, а звичайна константа.
2. Воно **приходить від батька** через props? → це не стан, використовуй prop.
3. Його **можна обчислити** з наявного стану чи props? → це **точно не стан**, обчислюй під час рендеру.

Лише якщо всі три відповіді «ні», значення має бути в `useState`.

Як це вже працює в TaskFlow:
| Значення | Змінюється? | З props? | Можна обчислити? | Висновок |
|---|---|---|---|---|
| `tasks` у `App` | так | ні | ні | **стан** |
| `filter` у `App` | так | ні | ні | **стан** |
| `visibleTasks` у `App` | так | ні | так, з `tasks` і `filter` | `const` у тілі |
| `isTitleEmpty` у `TaskForm` | так | ні | так, з `title` | `const` у тілі |
| `FILTER_OPTIONS` | ні | | | константа модуля |

Далі дві найчастіші помилки, кожна на одному повному прикладі. В обох прикладах ті самі дані:
```tsx
interface Product {
  id: number
  name: string
  price: number
}

const initialProducts: Product[] = [
  { id: 1, name: 'Чашка', price: 200 },
  { id: 2, name: 'Чайник', price: 900 },
]
```

---

### 5.2. Помилка 1: надлишковий стан (значення, яке можна обчислити)
**Задача:** кошик показує товари і суму «Разом». Товар можна видалити.

**❌ Неправильно:** сума лежить в окремому `useState`.
```tsx
export function Cart() {
  const [products, setProducts] = useState(initialProducts)
  const [total, setTotal] = useState(1100)          // ❌ сума, яку можна порахувати з products

  function removeProduct(id: number) {
    setProducts(prev => prev.filter(p => p.id !== id))
    // забули setTotal(...): сума не зміниться
  }

  return (
    <>
      {products.map(p => (
        <button key={p.id} type="button" onClick={() => { removeProduct(p.id) }}>✕ {p.name}</button>
      ))}
      <p>Разом: {total} грн</p>
    </>
  )
}
```
**Що відбувається по кроках:**
| Крок | `products` | `total` | Екран «Разом» | Правда |
|---|---|---|---|---|
| старт | Чашка, Чайник | 1100 | 1100 | 1100 ✅ |
| клік «✕ Чашка» | Чайник | 1100 (його ніхто не змінив) | 1100 | 900 ❌ |

`products` і `total` описують **одну й ту саму правду** двома способами. Їх треба тримати синхронними вручну в **кожному** обробнику: додати, видалити, змінити ціну, очистити. Пропустив один, і вони розійшлися.

**✅ Правильно:** у стані лише `products`, а суму обчислюємо.
```tsx
export function Cart() {
  const [products, setProducts] = useState(initialProducts)
  const total = products.reduce((sum, p) => sum + p.price, 0)   // ✅ обчислюється на КОЖНОМУ рендері

  function removeProduct(id: number) {
    setProducts(prev => prev.filter(p => p.id !== id))          // і все, про total думати не треба
  }
  // JSX той самий
}
```
**Чому це працює** (розділ 1): після `setProducts` React **знову викликає** функцію `Cart`. Рядок `const total = ...` виконується ще раз, уже з новим `products`, і дає 900. Розійтися їм неможливо, бо `total` ніде не зберігається: він щоразу виводиться з актуальних даних.

**Крайній випадок: ділення на нуль.** Якщо рахуєш відсоток, а список порожній, `0 / 0` дає `NaN`:
```tsx
const paidCount = orders.filter(o => o.paid).length
const paidPercent = orders.length === 0 ? 0 : Math.round((paidCount / orders.length) * 100)
```

**Vue 2 → React:**
```js
// Vue 2
data: () => ({ products: initialProducts }),
computed: {
  total() { return this.products.reduce((sum, p) => sum + p.price, 0) },
},
```
```tsx
// React: computed — це просто const у тілі компонента
const [products, setProducts] = useState(initialProducts)
const total = products.reduce((sum, p) => sum + p.price, 0)
```
Ідея та сама, що у Vue: ти б ніколи не поклав `total` у `data` поруч з `products`, а зробив би `computed`. Різниця в одному: `computed` у Vue кешується, а `const` у React обчислюється на кожному рендері. Для `reduce` по кількох сотнях елементів це нічого не коштує. Кеш для справді дорогих обчислень — `useMemo`, День 9.

---

### 5.3. Помилка 2: дублювання (копія об'єкта, який уже є в іншому стані)

#### Крок 0. Спершу без React: дві змінні на один об'єкт
```js
let product = { name: 'Чашка', price: 200 }   // об'єкт А
let shown = product                            // shown вказує на ТОЙ САМИЙ об'єкт А

// оновлюємо так, як вимагає React: не мутуємо, а створюємо НОВИЙ об'єкт
product = { ...product, price: 300 }           // product тепер вказує на новий об'єкт Б

console.log(product.price)    // 300
console.log(shown.price)      // 200  ← shown досі дивиться на старий А
console.log(product === shown) // false: це вже два різні об'єкти
```
```
до оновлення:   product ──► А { price: 200 } ◄── shown
після:          product ──► Б { price: 300 }
                            А { price: 200 } ◄── shown   (застарів)
```
Для порівняння, як «по-Vue-шному» (мутація):
```js
let product = { name: 'Чашка', price: 200 }
let shown = product
product.price = 300            // змінюємо САМ об'єкт А
console.log(shown.price)       // 300: обидві змінні дивляться на той самий А
```
Висновок: при мутації копія посилання «оновлюється сама», а при створенні нового об'єкта (як у React) вона застаріває.

#### Крок 1. Те саме в React, найпростіший компонент
```tsx
export function Shop() {
  const [product, setProduct] = useState({ name: 'Чашка', price: 200 })
  const [shown, setShown] = useState(product)   // ❌ другий стан з тим самим товаром

  function raisePrice() {
    setProduct({ ...product, price: product.price + 100 })   // новий об'єкт у product
  }

  return (
    <>
      <p>Ціна в магазині: {product.price}</p>
      <p>Ціна на вітрині: {shown.price}</p>
      <button type="button" onClick={raisePrice}>+100 грн</button>
    </>
  )
}
```
| Клік | `product.price` | `shown.price` | Екран |
|---|---|---|---|
| старт | 200 | 200 | 200 / 200 |
| 1-й «+100» | 300 | 200 | 300 / 200 ❌ |
| 2-й «+100» | 400 | 200 | 400 / 200 ❌ |

`setProduct` змінює лише `product`. `shown` — окремий стан, `setShown` ніхто не викликав, тому він назавжди тримає старий об'єкт. (`useState(product)` до того ж бере значення лише на першому рендері.)

✅ Виправлення: другого стану не треба. Що показувати, обчислюємо з першого:
```tsx
const [product, setProduct] = useState({ name: 'Чашка', price: 200 })
const shown = product          // або просто пиши product.price у JSX
```

#### Крок 2. Коли товарів багато: зберігати «який», а не «копію»
Коли товарів список, треба пам'ятати, **який** з них вибрано. Спокуса: покласти в стан сам об'єкт (як `shown` вище). Правильно: покласти його `id`, бо `id` не змінюється, а об'єкт при кожному оновленні замінюється новим. Нижче повний приклад.
**Задача:** список товарів. Клік по товару відкриває його праворуч у панелі. У панелі є кнопка «+100 грн», яка підвищує ціну.

**❌ Неправильно:** вибраний товар зберігається як **об'єкт**.
```tsx
export function Shop() {
  const [products, setProducts] = useState(initialProducts)
  const [selected, setSelected] = useState<Product | null>(null)   // ❌ копія об'єкта з products

  function raisePrice(id: number) {
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, price: p.price + 100 } : p)))
  }

  return (
    <>
      {products.map(p => (
        <button key={p.id} type="button" onClick={() => { setSelected(p) }}>{p.name}: {p.price}</button>
      ))}
      {selected !== null && (
        <aside>
          {selected.name}: {selected.price} грн
          <button type="button" onClick={() => { raisePrice(selected.id) }}>+100 грн</button>
        </aside>
      )}
    </>
  )
}
```
**Що відбувається по кроках** (А і Б — два різні об'єкти в пам'яті):
| Крок | Чашка в `products` | `selected` | Список показує | Панель показує |
|---|---|---|---|---|
| старт | об'єкт **А** `{ price: 200 }` | `null` | Чашка: 200 | — |
| клік «Чашка» | об'єкт **А** | той самий об'єкт **А** | Чашка: 200 | 200 ✅ |
| клік «+100 грн» | **новий** об'єкт **Б** `{ price: 300 }` | досі об'єкт **А** `{ price: 200 }` | Чашка: 300 | 200 ❌ |

Чому так: `raisePrice` не змінює об'єкт А (мутувати стан не можна, День 2), а через `map` і `{ ...p }` створює **новий** об'єкт Б і кладе його в новий масив. `products` тепер містить Б. А `selected` хтось колись записав як посилання на А, і його ніхто не оновлював. Тепер Чашка лежить у стані **двічі**: свіжа в `products` і застаріла в `selected`.

**✅ Правильно:** зберігати лише **`id`** вибраного товару, а сам об'єкт знаходити в `products` під час рендеру.
```tsx
export function Shop() {
  const [products, setProducts] = useState(initialProducts)
  const [selectedId, setSelectedId] = useState<number | null>(null)   // ✅ лише id
  const selected = products.find(p => p.id === selectedId) ?? null     // ✅ об'єкт завжди з актуального products

  // raisePrice без змін
  // у кнопці списку: onClick={() => { setSelectedId(p.id) }}
  // JSX панелі без змін: він і далі читає selected
}
```
**Ті самі кроки тепер:**
| Крок | Чашка в `products` | `selectedId` | `selected` (обчислено) | Панель |
|---|---|---|---|---|
| клік «Чашка» | А `{ 200 }` | `1` | `find` → А | 200 ✅ |
| клік «+100 грн» | Б `{ 300 }` | `1` (не змінювався) | `find` → **Б** | 300 ✅ |

`id` не змінюється, коли змінюється ціна, тому його безпечно зберігати. А об'єкт знаходиться щоразу заново в найсвіжішому масиві.

**Розбір рядка `products.find(p => p.id === selectedId) ?? null`:**
- `find` повертає `Product | undefined`: `undefined`, якщо нічого не вибрано (`selectedId` = `null`, жоден `id` з ним не збігається) або якщо товару з таким `id` вже немає;
- `?? null` перетворює `undefined` на `null`, і тип стає `Product | null`: одне «порожнє» значення, як було у варіанті зі станом. JSX `selected !== null && ...` не змінюється;
- саме `??`, а не `||`: ESLint `prefer-nullish-coalescing`.

**Бонус, який ти отримуєш даром:** якщо товар видалили з `products`, `find` нічого не знайде, `selected` стане `null`, і панель зникне сама. У неправильній версії панель показувала б уже видалений товар, доки хтось не викличе `setSelected(null)` вручну.

**Vue 2 → React:**
```js
// Vue 2: те саме рішення, через computed
data: () => ({ products: initialProducts, selectedId: null }),
computed: {
  selected() { return this.products.find(p => p.id === this.selectedId) ?? null },
},
```
```tsx
// React
const [selectedId, setSelectedId] = useState<number | null>(null)
const selected = products.find(p => p.id === selectedId) ?? null
```

**Різниця в моделі мислення: чому у Vue копія «випадково працює».** У Vue 2 неправильна версія часто не ламається:
```js
this.selected = this.products[0]   // selected і products[0] — ОДИН і той самий реактивний об'єкт
this.selected.price += 100         // мутація на місці: зміна видна і в списку, і в панелі
```
Vue заохочує мутацію, тому обидва місця посилаються на той самий живий об'єкт. У React стан **незмінний**: кожне оновлення створює **новий** об'єкт, а старий назавжди лишається старим знімком. Тому в React копія об'єкта зі стану в іншому стані **гарантовано** застаріє при першому ж оновленні. «Зберігай id, а не об'єкт» тут не порада для краси, а необхідність.

---

### 5.4. Ще одна форма дублювання: копія props у стані
Те саме, що в 5.3, тільки джерело правди не в стані поруч, а в props від батька.

**❌ Неправильно:**
```tsx
type OrderStatus = 'new' | 'paid' | 'shipped'

interface OrderBadgeProps {
  status: OrderStatus
}

function OrderBadge({ status }: OrderBadgeProps) {
  const [shownStatus] = useState(status)   // ❌ status береться ЛИШЕ на першому рендері (День 3, 4.4)
  return <span className="badge">{shownStatus}</span>
}
```
Батько змінив `status` з `'new'` на `'paid'`, але бейдж і далі показує `new`: `useState` пам'ятає початкове значення і ігнорує нові props.

**✅ Правильно:** показувати prop напряму.
```tsx
function OrderBadge({ status }: OrderBadgeProps) {
  return <span className="badge">{status}</span>   // ✅ завжди те, що передав батько
}
```

**Коли копія props у стані доречна:** лише коли ти **навмисно** хочеш відв'язатися від prop. Наприклад, у чернетці форми редагування користувач змінює текст у полі, і prop не має його перезаписувати. Тоді назви prop `initialX` чи `defaultX` і скидай чернетку через `key` (День 3). Але **показувати** дані, які ти не редагуєш, завжди треба з props.

---

### 5.5. Інші три принципи react.dev (коротко)
Сьогодні головні 5.2 і 5.3. Решту варто знати, щоб розпізнавати їх у коді.

**Групуй значення, які завжди змінюються разом:**
```tsx
const [x, setX] = useState(0)                         // ❌ два setX/setY на кожен рух миші
const [y, setY] = useState(0)
const [position, setPosition] = useState({ x: 0, y: 0 })   // ✅ одне оновлення
```

**Уникай суперечностей:** якщо два `boolean` не можуть бути `true` одночасно, заміни їх одним union.
```tsx
const [isSending, setIsSending] = useState(false)    // ❌ можлива суперечність: обидва true
const [isSent, setIsSent] = useState(false)
type FormStatus = 'typing' | 'sending' | 'sent'
const [status, setStatus] = useState<FormStatus>('typing')   // ✅ рівно один стан у кожен момент
```

**Уникай глибокої вкладеності:** дерево об'єктів у стані (папки в папках) важко оновлювати без мутацій. Його роблять пласким: об'єкт `{ [id]: { title, childIds } }`. Цей прийом знадобиться пізніше, у Redux Toolkit (День 18).

### Пастки Vue-розробника
**1. `watch` → `useEffect` + `useState` замість `computed`.**
```tsx
const [cheap, setCheap] = useState<Product[]>([])
useEffect(() => { setCheap(products.filter(p => p.price < 500)) }, [products])   // ❌
const cheap = products.filter(p => p.price < 500)                                // ✅
```
Ефектна версія спершу рендерить старий `cheap`, потім ефект викликає ще один рендер. Детально на Дні 5 (*You Might Not Need an Effect*).
**2. Зберігати вибраний об'єкт, «бо так зручніше»:** див. 5.3.
**3. Класти в стан обчислене значення «для швидкості»:** без вимірів це передчасна оптимізація, яка дає баги розсинхронізації (5.2).

Документація: https://react.dev/learn/choosing-the-state-structure , https://react.dev/learn/thinking-in-react#step-3-find-the-minimal-but-complete-representation-of-ui-state

---

## 6. React DevTools

### 6.1. Що там є
Розширення для Chrome / Firefox / Edge (https://react.dev/learn/react-developer-tools) додає дві вкладки:
- **Components**: дерево компонентів (не DOM!). Вибери компонент і побачиш праворуч його `props`, `hooks` (стан `useState` по порядку) і `rendered by` (хто його відрендерив). Значення стану можна редагувати прямо там.
- **Profiler**: записує сесію і показує, які компоненти рендерилися на кожному коміті і скільки часу це зайняло.

### 6.2. Highlight updates
Components → ⚙️ (View Settings) → General → **«Highlight updates when components render»**. Тепер кожен компонент, що рендериться, на мить обводиться рамкою на сторінці. Це найшвидший спосіб **побачити** розділ 4: друкуєш у полі форми → спалахує лише форма; клацаєш чекбокс у стані батька → спалахує вся сторінка.

### 6.3. Чому компонент відрендерився
⚙️ → Profiler → **«Record why each component rendered while profiling»**. Далі:
1. Profiler → ⏺ (Start profiling);
2. зроби одну дію на сторінці;
3. ⏹ (Stop);
4. у Flamegraph наведи на компонент або клацни його: праворуч буде «Why did this render?». Типові відповіді:
   - **«This is the first time the component rendered.»** — монтування;
   - **«Hook N changed»** — змінився стан цього компонента (номер — порядок хука, як у вкладці Components);
   - **«The parent component rendered.»** — причина №2 з розділу 4;
   - **«Props changed: (…)»** — DevTools показує, які props нові, але це завжди наслідок рендеру батька;
   - сірі компоненти на Flamegraph **не рендерилися** на цьому коміті.

### Vue 2 → React
Vue Devtools теж показує дерево і стан (`data`, `computed`), а вкладка Performance / Timeline показує оновлення. Ідея та сама, але в React відповідь на «чому рендер» майже завжди «батько» або «свій хук».

### Пастки Vue-розробника
**1. Шукати DOM-елементи у вкладці Components.** Там лише компоненти; `<div>` і `<button>` видно у звичайній вкладці Elements.
**2. Профілювати зі StrictMode і дивуватися.** Подвійні виклики StrictMode у Profiler не потрапляють як окремі коміти, але консоль показує по два логи. Це нормально (розділ 3.4).

Документація: https://react.dev/learn/react-developer-tools

---

## Підсумок: Vue 2 → React
| Vue 2 | React |
|---|---|
| точкова реактивність: оновлюються лише залежні компоненти | trigger → render (виклик функцій усього піддерева) → commit (лише різниця в DOM) |
| render-функція викликається, коли змінилась залежність | функція компонента викликається, коли змінився стан тут або вище, чи контекст |
| дочірній компонент оновлюється при зміні його props | дочірній компонент рендериться разом з батьком, навіть з тими самими props |
| компоненти реєструються в `components` один раз | компонент оголошується на рівні модуля, ніколи всередині іншого |
| `computed` (кешується) | обчислення в тілі компонента (без кешу; `useMemo` — День 9) |
| `this.selected = this.items[0]` (те саме реактивне посилання) | `selectedId` + `find` під час рендеру |
| `data` живе в `this` | стан живе в React, тіло функції щоразу з нуля |
| — | StrictMode: подвійний рендер у dev для перевірки чистоти |
