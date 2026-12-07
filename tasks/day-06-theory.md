# День 6. Теорія: refs і робота з DOM

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-x` / `eslint-plugin-react-dom` 5.

> Приклади в теорії навмисно про інші сутності (`Video`, `SearchBox`, `Product`, `Chat`), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow: задачі в `localStorage`, модалка «Нова задача» відкривається кнопкою або клавішею N, шаблони вантажаться з мережі. Проблеми: після N курсор не стоїть у полі назви, Escape модалку не закриває, фокус після закриття губиться, модалка рендериться всередині `#root`, а `id` полів захардкоджені. Сьогодні вчимося працювати з DOM **там, де React сам не впорається**: фокус, прокрутка, портали.

1. `useRef` як «змінна, що не викликає ре-рендер»; ref проти стану
2. Ref на DOM-елемент: `ref={inputRef}`, коли `current` заповнений
3. React 19: `ref` — звичайний prop; `forwardRef` як legacy
4. Callback refs і їхня функція очищення (React 19); список refs
5. `useImperativeHandle`: обмежений імперативний API компонента
6. `createPortal`
7. Керування фокусом і клавіатурою в модалці
8. `useId`: зв'язка `label` ↔ `input` і ARIA
9. `flushSync`: синхронно оновити DOM перед прокруткою чи фокусом

## Додаткова література й документація
**React (основне, читати по порядку):**
- Посилання на значення через refs: https://react.dev/learn/referencing-values-with-refs
- Керування DOM через refs (**головне читання дня**): https://react.dev/learn/manipulating-the-dom-with-refs
- Довідник `useRef`: https://react.dev/reference/react/useRef
- Ref callback і його cleanup: https://react.dev/reference/react-dom/components/common#ref-callback
- Довідник `useImperativeHandle`: https://react.dev/reference/react/useImperativeHandle
- Довідник `createPortal`: https://react.dev/reference/react-dom/createPortal
- Довідник `useId`: https://react.dev/reference/react/useId
- Довідник `flushSync`: https://react.dev/reference/react-dom/flushSync
- `forwardRef` (deprecated, для читання старого коду): https://react.dev/reference/react/forwardRef
- React 19: ref як prop: https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop ; cleanup для refs: https://react.dev/blog/2024/12/05/react-19#cleanup-functions-for-refs

**ESLint-правила, які сьогодні спрацюють:**
- `react-hooks/refs` (не читати/писати ref під час рендеру): https://react.dev/reference/eslint-plugin-react-hooks/lints/refs
- `react-dom/no-flush-sync`: https://eslint-react.xyz/docs/rules/dom-no-flush-sync
- `react-x/no-forward-ref`: https://eslint-react.xyz/docs/rules/no-forward-ref

**MDN і доступність:**
- `HTMLElement.focus()` (опція `preventScroll`): https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus
- `Document.activeElement`: https://developer.mozilla.org/en-US/docs/Web/API/Document/activeElement
- `Element.scrollIntoView()`: https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView
- `tabindex`: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex
- Роль `dialog`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/dialog_role
- WAI-ARIA патерн «Modal Dialog» (як має поводитись модалка з клавіатури): https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/

**Vue для порівняння:** `$refs` у Vue 2: https://v2.vuejs.org/v2/guide/components-edge-cases.html#Accessing-Child-Component-Instances-amp-Child-Elements ; `Vue.nextTick`: https://v2.vuejs.org/v2/api/#Vue-nextTick ; `Teleport` у Vue 3 (у Vue 2 це робила бібліотека `portal-vue`): https://vuejs.org/guide/built-ins/teleport.html

---

## 1. `useRef`: значення, яке пам'ятається, але не рендериться

### 1.1. Ідея і навіщо
Компоненту іноді треба **пам'ятати** щось між рендерами, але це значення **не впливає на те, що видно**: id таймера, `AbortController`, лічильник для аналітики, посилання на DOM-вузол. Для цього:
- `useState` не підходить: кожна зміна викликає зайвий ре-рендер, а нове значення буде лише в наступному знімку;
- `let x` у тілі компонента не підходить: функція компонента викликається заново на кожен рендер, і змінна щоразу створюється наново;
- змінна модуля (`let x` над компонентом) не підходить: вона **одна на всі екземпляри** компонента і переживає їхнє розмонтування.

`useRef(initial)` повертає об'єкт `{ current: initial }`, який React **зберігає за екземпляром компонента** (як стан), але **зміна `current` нічого не повідомляє React**. Це «кишеня» компонента.

```tsx
const ref = useRef(0)   // { current: 0 }, той самий об'єкт на кожному рендері
ref.current += 1        // змінили, але ре-рендеру НЕ буде
```

### 1.2. Ref проти стану
| | `useState` | `useRef` |
|---|---|---|
| Зміна викликає ре-рендер | так | **ні** |
| Як змінювати | тільки через `setX` | напряму: `ref.current = …` (мутабельний) |
| Нове значення видно | у наступному рендері (знімок) | одразу, у тому ж обробнику |
| Можна читати під час рендеру (у JSX) | так | **ні** (ESLint `react-hooks/refs`) |
| Для чого | усе, що видно на екрані | id таймерів, контролери, DOM-вузли, «службові» лічильники |

**Правило вибору:** «Якщо значення потрібне, щоб **намалювати** UI, це стан. Якщо воно потрібне лише **обробникам і ефектам**, це ref.»

### 1.3. Різновиди і типізація
| Що зберігаємо | Оголошення | Тип `ref.current` |
|---|---|---|
| число, рядок | `useRef(0)` | `number` (тип виводиться) |
| значення, якого ще немає | `useRef<number \| null>(null)` | `number \| null` |
| DOM-вузол | `useRef<HTMLInputElement>(null)` | `HTMLInputElement \| null` (розділ 2) |
| колекція | `useRef(new Map<number, HTMLElement>())` | `Map<…>` (розділ 4) |

У React 19 `useRef` **вимагає аргумент**: `useRef()` без нього — помилка TypeScript.

### 1.4. Приклади
**а) Id таймера: потрібен лише обробникам.**
```tsx
export function Stopwatch() {
  const [seconds, setSeconds] = useState(0)          // видно на екрані → стан
  const intervalRef = useRef<number | null>(null)    // не видно → ref
  const start = () => {
    if (intervalRef.current !== null) return          // уже йде
    intervalRef.current = window.setInterval(() => { setSeconds((s) => s + 1) }, 1000)
  }
  const stop = () => {
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current)
    intervalRef.current = null
  }
  return <p>{seconds} с <button type="button" onClick={start}>Старт</button> <button type="button" onClick={stop}>Стоп</button></p>
}
```
`window.setInterval` замість `setInterval`: у браузері він повертає `number`, а глобальний `setInterval` у проєкті з `@types/node` типізований як `NodeJS.Timeout`.

**б) Службовий лічильник для аналітики (не показується).**
```tsx
export function ProductGallery({ productId }: { productId: number }) {
  const swipesRef = useRef(0)
  const handleSwipe = () => {
    swipesRef.current += 1                           // жодного ре-рендеру
    if (swipesRef.current === 5) track('gallery_engaged', { productId })
  }
  return <Gallery onSwipe={handleSwipe} />
}
```

**в) Чому ref не можна показувати в JSX.**
```tsx
const clicksRef = useRef(0)
// ❌ react-hooks/refs: "Cannot access refs during render"
return <button type="button" onClick={() => { clicksRef.current += 1 }}>Кліків: {clicksRef.current}</button>
```
Кнопка завжди показуватиме 0: зміна `current` не викликає рендер, тож JSX не перераховується. Лінтер ловить це як **помилку**. Тут потрібен стан.

### Vue 2 → React
```js
// Vue 2: нереактивне поле екземпляра — просто властивість this, не оголошена в data()
created() { this.timerId = null },
methods: { start() { this.timerId = setInterval(this.tick, 1000) } },
```
```tsx
// React: екземпляра (this) немає, тому «кишеню» дає хук
const timerIdRef = useRef<number | null>(null)
```

**Різниця в моделі мислення.** У Vue компонент — це **об'єкт** (`this`), який живе весь час, і на нього можна «почепити» будь-яку властивість. Реактивним стає лише те, що в `data()`. У React компонент — це **функція**, яку викликають заново на кожен рендер; її локальні змінні щоразу нові. `useState` і `useRef` — два способи сказати React «збережи це між викликами». Різниця між ними та сама, що у Vue між `data()` і `this.x`: реагує UI на зміну чи ні.

### Пастки Vue-розробника
**1. Стан для того, що не рендериться.** Зайвий ре-рендер на кожну зміну і «застаріле» значення в тому ж обробнику.
```tsx
// ❌ кожен setTimerId — ре-рендер, а timerId у цьому ж обробнику ще старий
const [timerId, setTimerId] = useState<number | null>(null)
// ✅
const timerIdRef = useRef<number | null>(null)
```
**2. Ref для того, що треба показати.** Звичка «присвоїв — і воно оновилось» з реактивності Vue тут не працює (приклад «в»). Видно на екрані → стан.

**3. `let` у тілі компонента як «поле екземпляра».**
```tsx
// ❌ на кожен рендер count знову 0
let count = 0
const handleClick = () => { count += 1 }
// ✅
const countRef = useRef(0)
```
**4. Читати або писати ref під час рендеру.** `ref.current` у JSX чи в тілі функції робить рендер нечистим (День 4): результат залежить від того, що змінили «збоку». Читай і пиши ref тільки в обробниках і ефектах. Виняток з документації: лінива ініціалізація `if (ref.current === null) ref.current = new Thing()`.

Документація: https://react.dev/learn/referencing-values-with-refs

---

## 2. Ref на DOM-елемент

### 2.1. Ідея і навіщо
React сам створює й оновлює DOM з JSX, тому зазвичай DOM тобі не потрібен. Але є дії, яких **немає в JSX**: `focus()`, `scrollIntoView()`, `select()`, виміряти розмір, запустити `<video>`. Для них потрібен сам вузол. Передаєш ref в атрибут `ref`, і React після **commit** покладе в `ref.current` DOM-вузол, а при розмонтуванні поверне `null`.

```
render: ref.current === null (вузла ще немає) ─► commit: ref.current = <input> ─► обробники/ефекти: можна focus()
```

### 2.2. Приклади
**а) Фокус по кнопці.**
```tsx
export function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null)    // RefObject<HTMLInputElement | null>
  const handleFocus = () => { inputRef.current?.focus() } // ?. — вузла може не бути
  return (
    <>
      <input ref={inputRef} type="search" className="input" />
      <button type="button" onClick={handleFocus}>Шукати</button>
    </>
  )
}
```

**б) Прокрутка до елемента.**
```tsx
export function Article() {
  const commentsRef = useRef<HTMLElement>(null)
  return (
    <>
      <button type="button" onClick={() => { commentsRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
        До коментарів
      </button>
      <section ref={commentsRef}>…</section>
    </>
  )
}
```

**в) Зовнішній віджет в ефекті** (синхронізація, День 5): DOM-вузол готовий, бо ефект працює після commit.
```tsx
export function VideoPlayer({ isPlaying, src }: { isPlaying: boolean; src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = videoRef.current
    if (video === null) return
    if (isPlaying) void video.play()   // play() повертає Promise: void — явно «не чекаємо»
    else video.pause()
  }, [isPlaying])
  return <video ref={videoRef} src={src} />
}
```

### 2.3. Що можна, а що ні
- ✅ Читати DOM, викликати «недеструктивні» методи: `focus`, `blur`, `scrollIntoView`, `getBoundingClientRect`, `play`.
- ❌ Змінювати те, чим керує React: видаляти вузли (`remove()`), міняти `textContent`, додавати дітей. React не знає про ці зміни і при наступному рендері або «перетре» їх, або впаде.

### Vue 2 → React
```js
// Vue 2
<input ref="title" />
this.$refs.title.focus()
```
```tsx
// React
const titleRef = useRef<HTMLInputElement>(null)
<input ref={titleRef} />
titleRef.current?.focus()
```

**Різниця в моделі мислення.** У Vue `this.$refs` — один спільний словник, заповнений автоматично за рядковими іменами. У React кожен ref — окремий **об'єкт-змінна**, який ти створюєш сам і явно передаєш в елемент. Немає «магічного» реєстру, зате TypeScript знає точний тип кожного вузла.

### Пастки Vue-розробника
**1. Звертатися до ref під час рендеру.** На першому рендері вузла ще немає (`null`); і це порушує чистоту.
```tsx
// ❌ у тілі компонента: null на першому рендері + react-hooks/refs
inputRef.current?.focus()
// ✅ в обробнику події або в ефекті
```
**2. `!` замість перевірки.** ESLint `no-non-null-assertion`: вузла справді може не бути (розмонтований, умовний рендер).
```tsx
inputRef.current!.focus()   // ❌
inputRef.current?.focus()   // ✅
```
**3. `document.getElementById` / `querySelector` замість ref.** Ламається, щойно компонент рендериться двічі (два однакових `id`), або вузол іде в портал. Ref завжди вказує на «свій» вузол цього екземпляра.

Документація: https://react.dev/learn/manipulating-the-dom-with-refs

---

## 3. React 19: `ref` — звичайний prop

### 3.1. Ідея
`<input ref={x}>` працює, бо `input` — DOM-елемент. А якщо в тебе власний `<Input>`, у якого всередині `<input>`, і батько хоче його сфокусувати? У React 19 **функціональний компонент отримує `ref` як звичайний prop** і сам вирішує, на який вузол його «повісити». Компонент **без** prop `ref` батько отримати не може: у функціональних компонентів немає екземпляра, на який вказував би ref.

### 3.2. Оголошення і використання
```tsx
import { useId, type Ref } from 'react'

interface TextFieldProps {
  label: string
  ref?: Ref<HTMLInputElement>   // приймає і RefObject, і callback ref, і null
}
export function TextField({ label, ref }: TextFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      <input ref={ref} id={id} className="input" />  {/* передали далі на справжній input */}
    </div>
  )
}
// використання: const emailRef = useRef<HTMLInputElement>(null); <TextField ref={emailRef} label="Email" />
```
Тип — `Ref<T>` з `react`: це union `RefObject<T | null> | RefCallback<T> | null`. Prop необов'язковий (`?`), бо більшість місць використання ref не передає.

### 3.3. Legacy: `forwardRef`
До React 19 `ref` не потрапляв у props, і компонент треба було обгортати:
```tsx
// старий код (React 16.3–18), трапиться в бібліотеках і legacy-проєктах
const TextField = forwardRef<HTMLInputElement, { label: string }>(function TextField({ label }, ref) {
  return <input ref={ref} aria-label={label} />
})
```
У новому коді `forwardRef` не пиши: ESLint `react-x/no-forward-ref` попередить і запропонує автоматичне виправлення. Але читати його треба вміти: багато бібліотек досі експортують компоненти через `forwardRef`.

### Vue 2 → React
```js
// Vue 2: $refs на дочірньому компоненті дає ВЕСЬ екземпляр (дані, методи, $el)
this.$refs.emailField.$el.querySelector('input').focus()
```
```tsx
// React: дочірній компонент сам вирішує, що віддати через ref (тут: лише свій <input>)
emailRef.current?.focus()
```

**Різниця в моделі мислення.** Vue за замовчуванням відкриває батькові весь екземпляр дитини. React за замовчуванням не відкриває **нічого**: щоб отримати доступ, компонент має явно прийняти `ref` і передати його на конкретний вузол (або на обмежений API, розділ 5). Це інкапсуляція: внутрішня розмітка `Input` може змінитися, а батько цього не помітить.

### Пастки Vue-розробника
**1. Очікувати, що ref на компоненті дасть «екземпляр».** Якщо `Input` не приймає `ref`, батько отримає помилку TypeScript (`ref` не існує в props). Методів дитини через ref теж немає, поки дитина їх явно не надасть (розділ 5).

**2. Назвати prop інакше «щоб не конфліктувало».** `inputRef`, `innerRef`, `forwardedRef` — звички з часів до React 19. Тепер prop називається просто `ref`, і тоді працює і `useRef`, і callback ref, і бібліотеки, які очікують стандартну назву.

Документація: https://react.dev/learn/manipulating-the-dom-with-refs#accessing-another-components-dom-nodes , https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop

---

## 4. Callback refs і їхнє очищення

### 4.1. Ідея
Замість об'єкта в `ref` можна передати **функцію**. React викличе її з DOM-вузлом, коли вузол з'явиться в DOM (у commit). У React 19 функція може **повернути cleanup**, і React викличе його, коли вузол зникне. Це як маленький ефект, прив'язаний не до рендеру, а до конкретного вузла.

```tsx
<div ref={(node) => {
  // вузол з'явився: node — HTMLDivElement
  return () => { /* вузол зникає: прибрати за собою */ }
}} />
```

### 4.2. Коли обирати callback ref, а не `useRef`
| Ситуація | Чому `useRef` не підходить |
|---|---|
| **Список елементів** невідомої довжини (ref на кожен `<li>` з `map`) | хуки не можна викликати в циклі (`rules-of-hooks`) |
| Треба **зробити щось у момент**, коли вузол з'явився/зник (фокус, підписка `ResizeObserver`) | об'єкт-ref мовчки отримує значення, нікого не повідомляючи |
| Вузол рендериться **умовно**, а реагувати треба саме на його появу | ефект з `[]` спрацював раніше, ніж вузол з'явився |

### 4.3. Приклади
**а) Список refs через `Map`** (класичний рецепт react.dev).
```tsx
export function ChatHistory({ messages }: { messages: Message[] }) {
  const nodesRef = useRef(new Map<string, HTMLLIElement>())   // ref як контейнер, не DOM
  const scrollTo = (id: string) => { nodesRef.current.get(id)?.scrollIntoView({ block: 'nearest' }) }
  return (
    <ul>
      {messages.map((m) => (
        <li key={m.id} ref={(node) => {
          if (node !== null) nodesRef.current.set(m.id, node)       // з'явився → зареєстрували
          return () => { nodesRef.current.delete(m.id) }            // зник → прибрали
        }}>{m.text}</li>
      ))}
    </ul>
  )
}
```
Чому `if (node !== null)`: тип параметра в `@types/react` — `T | null` (так історично: без cleanup React викликає ref з `null` при розмонтуванні). Коли cleanup повернуто, React 19 `null` вже не передає, але TypeScript цього не знає.

**б) Дія в момент появи вузла: стабільна функція поза компонентом.**
```tsx
// не читає ні props, ні стан → можна оголосити над компонентом, і вона одна на весь застосунок
function selectAllText(node: HTMLInputElement | null) {
  node?.select()
}
export function ShareLink({ url }: { url: string }) {
  return <input ref={selectAllText} readOnly value={url} className="input" />
}
```

### 4.4. Коли React викликає callback ref
- при появі вузла в DOM: `ref(node)`;
- при зникненні: cleanup (або, якщо cleanup немає, `ref(null)`);
- **якщо на новому рендері передано іншу функцію** (нова стрілочна функція в JSX — це інша функція!): cleanup старої, потім виклик нової з тим самим вузлом;
- у режимі розробки StrictMode (React 19) на монтуванні викликає `ref → cleanup → ref`, так само як з ефектами: перевіряє, що cleanup повний.

Звідси правило: **якщо callback ref робить щось відчутне** (фокус, підписка), він має бути **стабільним**: оголошений поза компонентом (приклад «б») або, якщо читає props, обгорнутий у `useCallback` (День 9). Інлайн-функція підходить лише для «тихої» реєстрації в `Map`, як у прикладі «а»: повторний `set`/`delete` того самого вузла нічого не змінює.

### Vue 2 → React
```js
// Vue 2: ref усередині v-for дає МАСИВ у $refs (порядок не гарантовано)
<li v-for="m in messages" :key="m.id" ref="items">…</li>
this.$refs.items[0].scrollIntoView()
```
```tsx
// React: ти сам будуєш колекцію (Map за id) і сам її прибираєш
<li ref={(node) => { /* set */ return () => { /* delete */ } }} />
```

**Різниця в моделі мислення.** Vue заповнює `$refs` «магічно». У React callback ref — це звичайна функція з чіткими моментами виклику, а ти вирішуєш, де зберігати вузли і за яким ключем. Через це Map за `id` надійніша за масив Vue: ключ не залежить від порядку.

### Пастки Vue-розробника
**1. Інлайн callback ref з побічним ефектом.**
```tsx
// ❌ нова функція на кожен рендер → cleanup + повторний focus() після КОЖНОГО ре-рендеру
<div ref={(node) => { node?.focus() }} />
// ✅ стабільна функція (поза компонентом)
function focusNode(node: HTMLDivElement | null) { node?.focus() }
<div ref={focusNode} />
```
**2. Неявне повернення значення.** У React 19 те, що повернув callback ref, вважається cleanup, тому TypeScript забороняє повертати не функцію.
```tsx
<div ref={(node) => (lastNode = node)} />   // ❌ TS: повертає HTMLDivElement | null, а не cleanup
<div ref={(node) => { lastNode = node }} /> // ✅ фігурні дужки: нічого не повертає
```

Документація: https://react.dev/reference/react-dom/components/common#ref-callback , https://react.dev/learn/manipulating-the-dom-with-refs#how-to-manage-a-list-of-refs-using-a-ref-callback

---

## 5. `useImperativeHandle`: обмежений API компонента

### 5.1. Ідея і навіщо
Іноді батькові треба **наказати** дитині щось зробити, і це не стан: «сфокусуй своє поле», «прокрути до елемента», «відтвори відео». Віддавати весь DOM-вузол через ref — забагато (батько зможе зробити з ним що завгодно). `useImperativeHandle` дозволяє віддати замість вузла **об'єкт з кількома методами**, які ти обрав сам.

```tsx
useImperativeHandle(ref, () => ({ /* методи */ }), [/* залежності */])
```
- `ref` — prop `ref` твого компонента;
- друга функція повертає об'єкт, який батько побачить у `ref.current`;
- залежності — як в ефекту: що читає об'єкт (props, стан). Refs і сеттери стабільні, тому часто масив порожній. Без масиву об'єкт перестворюється на кожному рендері.

### 5.2. Приклад: тип handle, дитина, батько
```tsx
// VideoCard.tsx
export interface VideoCardHandle {          // ESLint consistent-type-definitions: форма → interface
  play: () => void
}
interface VideoCardProps { src: string; ref?: Ref<VideoCardHandle> }

export function VideoCard({ src, ref }: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null)       // свій внутрішній DOM-ref
  useImperativeHandle(ref, () => ({
    play() { void videoRef.current?.play() },           // віддаємо лише цей метод
  }), [])
  return <video ref={videoRef} src={src} className="video-card" />
}
```
```tsx
// Playlist.tsx (батько)
const firstRef = useRef<VideoCardHandle>(null)
<VideoCard ref={firstRef} src="/intro.mp4" />
<button type="button" onClick={() => { firstRef.current?.play() }}>Відтворити</button>
```
Батько не знає про `<video>` всередині і не може, наприклад, видалити його. Тип handle експортується з файлу компонента: це частина **його** публічного API, як і props.

### 5.3. Коли ДОРЕЧНО, а коли ні
| ✅ Імперативно (handle) | ❌ Декларативно (props/стан) |
|---|---|
| `focus()`, `scrollToItem(id)`, `play()`, `select()` — одноразові **дії**, які не мають «стану» | `open()` / `close()` модалки → prop `isOpen` (або умовний рендер) |
| дії над DOM, яких немає в JSX | `setValue()` поля → `value` + `onChange` |
| | `reset()` форми → `key` (День 3) |

Перевірка: «Чи можна описати це як **стан**, який видно на екрані?» Якщо так — prop. Відкрита модалка — це стан. Курсор у полі — дія.

### Vue 2 → React
```js
// Vue 2: будь-який метод дитини доступний батькові
this.$refs.player.play()
this.$refs.modal.open()        // теж «можна», і це поширена звичка
```
```tsx
// React: лише те, що дитина явно надала; і лише для дій, а не для стану
playerRef.current?.play()
<Modal isOpen={isOpen} />      // а не modalRef.current.open()
```

**Різниця в моделі мислення.** У Vue виклик методів дитини через `$refs` — звична практика. У React це **виняток** (escape hatch): нормою є дані вниз через props, події вгору через callback-props. `useImperativeHandle` — вузькі «аварійні двері» для дій, які неможливо виразити станом.

### Пастки Vue-розробника
**1. Імперативне керування станом дитини.**
```tsx
// ❌ стан «відкрито» живе в Modal, батько смикає методи; два джерела правди
modalRef.current?.open()
// ✅ батько володіє станом, дитина керована
{isOpen ? <Modal onClose={() => { setIsOpen(false) }} /> : null}
```
**2. Віддавати через handle увесь DOM-вузол «про всяк випадок».** `useImperativeHandle(ref, () => inputRef.current)` — це те саме, що віддати вузол напряму, тільки складніше. Або передай `ref` на вузол (розділ 3), або віддай кілька методів.

**3. Викликати метод handle, поки дитини немає в DOM.** Якщо дитина рендериться умовно і ти щойно ввімкнув умову через `setX(true)`, у цьому ж обробнику `ref.current` ще `null` (стан — знімок, рендер буде пізніше). Рішення — розділ 9 (`flushSync`).

Документація: https://react.dev/reference/react/useImperativeHandle , https://react.dev/learn/manipulating-the-dom-with-refs#exposing-a-subset-of-the-api-with-an-imperative-handle

---

## 6. `createPortal`

### 6.1. Ідея і навіщо
Модалка логічно належить компоненту, який її відкрив (стан, props, контекст), але **візуально** має бути поверх усього. Якщо вона рендериться всередині `#root` → `main` → …, то будь-який предок з `overflow: hidden`, `transform` чи власним `z-index` (stacking context) може її обрізати або сховати під іншими елементами. `createPortal(jsx, domNode)` рендерить JSX **в інше місце DOM**, лишаючи його **на тому самому місці в дереві React**.

```tsx
import { createPortal } from 'react-dom'   // не з 'react'!
return createPortal(<div className="toast">…</div>, document.body)
```

### 6.2. Що «переїжджає», а що ні
| | Де живе |
|---|---|
| DOM-вузли | у `domNode` (наприклад, `document.body`) |
| props, стан, контекст | як і раніше, з батьківського React-дерева |
| **спливання подій React** | **по дереву React**, а не по DOM: клік у порталі дійде до `onClick` батьківського компонента, навіть якщо в DOM вони не родичі |
| CSS-успадкування (`color`, шрифт) | від нового DOM-батька (`body`) |

### 6.3. Приклади
**а) Компонент, що завжди рендериться в портал.**
```tsx
export function Toast({ message }: { message: string }) {
  return createPortal(
    <div className="toast" role="status">{message}</div>,
    document.body,
  )
}
```
**б) Портал і спливання подій React.**
```tsx
export function ProductRow({ product }: { product: Product }) {
  return (
    <div onClick={() => { console.log('клік у рядку') }}>   {/* спрацює і для кліку в порталі */}
      {createPortal(<button type="button">Деталі</button>, document.body)}
    </div>
  )
}
```
Тому в модалці клік по фону ми перевіряємо через `e.target === e.currentTarget` (День 3), а не покладаємося на те, що «в DOM це інша гілка».

### Vue 2 → React
```html
<!-- Vue 2 + бібліотека portal-vue (у Vue 3 вбудований <Teleport to="body">) -->
<portal to="modals"><div class="modal">…</div></portal>
<portal-target name="modals" />
```
```tsx
// React: вбудовано в react-dom, цільовий вузол — будь-який DOM-елемент
createPortal(<div className="modal">…</div>, document.body)
```

**Різниця в моделі мислення.** У Vue 2 портал — стороння бібліотека з іменованими цілями. У React це функція `react-dom`, і ціль — звичайний DOM-вузол. Головне: **дерево React і дерево DOM можуть розходитися**. Стан, контекст і події живуть у дереві React.

### Пастки Vue-розробника
**1. Очікувати, що події з порталу не дійдуть до батька** (бо «в DOM він деінде»). Дійдуть, по дереву React (приклад «б»).
**2. Шукати портал у `#root` у DevTools.** У вкладці Elements він буде прямим нащадком `body`, після `#root`. У React DevTools — на своєму місці в дереві компонентів.
**3. Імпорт з `'react'`.** `createPortal` і `flushSync` живуть у `'react-dom'`, бо стосуються саме DOM-рендерера.

Документація: https://react.dev/reference/react-dom/createPortal

---

## 7. Керування фокусом і клавіатурою в модалці

### 7.1. Ідея: як має поводитись модалка
За патерном WAI-ARIA «Modal Dialog» користувач клавіатури чи скрінрідера має:
1. **При відкритті** опинитися всередині діалогу (фокус переходить у нього), інакше Tab гуляє по сторінці під фоном.
2. **Закрити діалог клавішею Escape.**
3. **Після закриття** повернутися туди, звідки відкривав (на кнопку-«відкривачку»), інакше фокус падає на `body`, і доводиться табати з початку сторінки.
4. (Повна версія) Tab не виходить за межі діалогу — **focus trap**. Його зробимо руками не сьогодні: на Дні 11 побачиш готовий у `Dialog` від shadcn/Radix.

Ще дві ролі ARIA, вже знайомі з Дня 3: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` на id заголовка.

### 7.2. Інструменти
| Задача | Інструмент |
|---|---|
| хто зараз у фокусі | `document.activeElement` |
| зробити `div` фокусованим програмно, але не через Tab | `tabIndex={-1}` |
| сфокусувати без стрибка прокрутки | `el.focus({ preventScroll: true })` |
| дія в момент появи / зникнення вузла | callback ref з cleanup (розділ 4) |
| Escape | `onKeyDown` на елементі (якщо фокус гарантовано всередині) або слухач `window` (День 5) |

### 7.3. Приклад: «запам'ятай, хто був у фокусі, і поверни при закритті»
```tsx
// поза компонентом → стабільна, викликається лише при появі/зникненні вузла
function trapStart(node: HTMLElement | null) {
  const opener = document.activeElement          // хто був у фокусі ДО появи панелі
  node?.focus()
  return () => {
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
  }
}
export function SidePanel({ title, children }: { title: string; children: ReactNode }) {
  return <aside ref={trapStart} tabIndex={-1} aria-label={title}>{children}</aside>
}
```
Чому `instanceof HTMLElement`: `activeElement` має тип `Element | null`, а `focus()` є лише в `HTMLElement` (і `SVGElement`). Звуження замість `as`.

Чому `preventScroll`: «відкривачка» могла вже зникнути з екрана (наприклад, ти після закриття прокрутив список донизу), і `focus()` без опції смикнув би сторінку назад до неї.

### 7.4. Escape: обробник на елементі чи слухач `window`
```tsx
// React-обробник на контейнері: спливання з будь-якого вкладеного поля чи кнопки
const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {   // KeyboardEvent з 'react'
  if (e.key === 'Escape') onClose()
}
<div onKeyDown={handleKeyDown}>…</div>
```
- Якщо фокус **гарантовано** всередині (ти перевів його туди при відкритті), обробника на контейнері досить, і ефект не потрібен (День 5: «логіка подій в обробниках»).
- Якщо фокус може бути де завгодно (гаряча клавіша N), потрібен слухач `window` в ефекті, як учора.
- Для Escape використовуй `e.key`: він не залежить від розкладки. А для літерних гарячих клавіш — `e.code` (День 5).

### 7.5. Пастка: фокус у полі під час `keydown`
Якщо обробник `keydown` переводить фокус у текстове поле, браузер **надрукує цю ж літеру в нове поле**: символ вводиться вже після `keydown`, у той елемент, який тоді у фокусі. `e.preventDefault()` у `keydown` скасовує введення символу.
```tsx
function onShortcut(e: KeyboardEvent) {   // DOM KeyboardEvent (слухач window)
  if (e.code !== 'KeyS') return
  e.preventDefault()                      // без цього в поле пошуку надрукується «s» / «і»
  searchRef.current?.focus()
}
```

### Vue 2 → React
```js
// Vue 2: найчастіше пишуть руками в компоненті модалки
mounted() { this.opener = document.activeElement; this.$el.focus() },
beforeDestroy() { this.opener?.focus() },
// <div @keydown.esc="close">
```
```tsx
// React: та сама ідея, але прив'язана до ВУЗЛА (callback ref з cleanup), а не до життєвого циклу
<div ref={focusOnMount} tabIndex={-1} onKeyDown={handleKeyDown}>
```

**Різниця в моделі мислення.** Модифікатора `.esc` немає: перевіряєш `e.key` сам. А «mounted/beforeDestroy для DOM-вузла» в React виражається callback ref з cleanup: він спрацьовує точно тоді, коли вузол з'явився і коли зник, без прив'язки до рендерів.

### Пастки Vue-розробника
**1. Фокус в ефекті з `[]` на умовно відрендереному вузлі.** Ефект компонента спрацює один раз, а вузол може з'явитися пізніше (`{isOpen && …}` всередині того самого компонента). Callback ref спрацьовує саме на появі вузла.
**2. Забути повернути фокус.** Після закриття фокус на `body`: користувач клавіатури «загубився». Повертай на `activeElement`, який запам'ятав при відкритті.
**3. Прибрати контур фокусу глобально** (`*:focus { outline: none }`), «бо негарно». Користувач клавіатури перестає бачити, де він. Прибирати можна лише на контейнері, що фокусується програмно (`tabIndex={-1}`), а кнопки й поля мають `:focus-visible`.

Документація: https://react.dev/learn/manipulating-the-dom-with-refs , https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ , https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus

---

## 8. `useId`

### 8.1. Ідея і навіщо
`<label htmlFor="email">` + `<input id="email">` — зв'язка для доступності (клік по label фокусує поле, скрінрідер читає назву). Але `id` в HTML має бути **унікальним на сторінці**. Захардкоджений `id` ламається, щойно компонент рендериться двічі: два поля з `id="email"`, і label другого фокусує перше. `useId()` повертає рядок, **унікальний для цього екземпляра компонента** і стабільний між рендерами (і однаковий на сервері та клієнті при SSR).

### 8.2. Варіанти використання
**а) `label` ↔ `input`.**
```tsx
export function NewsletterField() {
  const id = useId()
  return (
    <>
      <label htmlFor={id}>Email</label>
      <input id={id} type="email" className="input" />
    </>
  )
}
```
**б) Кілька id в одному компоненті: один `useId` + суфікси.**
```tsx
export function PasswordField() {
  const id = useId()
  return (
    <>
      <label htmlFor={`${id}-input`}>Пароль</label>
      <input id={`${id}-input`} type="password" aria-describedby={`${id}-hint`} />
      <p id={`${id}-hint`}>Мінімум 8 символів</p>
    </>
  )
}
```
**в) ARIA: заголовок, що «називає» регіон.**
```tsx
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return <section aria-labelledby={titleId}><h2 id={titleId}>{title}</h2>{children}</section>
}
```

### 8.3. Чого з `useId` НЕ робити
- **Не для `key` у списках.** Ключ має походити з даних (`item.id`), а `useId` — хук, його не викликають у `map`.
- **Не в CSS-селекторах.** Формат id (на зразок `_r_1_`) — внутрішня деталь React і може містити символи, незручні для `querySelector`. Для доступу до вузла — ref.
- **Не викликати умовно чи в циклі** — це хук (`rules-of-hooks`).

### Vue 2 → React
```js
// Vue 2: немає вбудованого; пишуть через внутрішній this._uid або лічильник модуля
data() { return { inputId: `email-${this._uid}` } }
```
```tsx
// React: вбудований хук, стабільний і сумісний з SSR
const id = useId()
```

**Різниця в моделі мислення.** У Vue 2 прямої вбудованої аналогії немає (у Vue 3.5 з'явився `useId()`). У React генерувати id лічильником модуля або `Math.random()` під час рендеру — помилка: це нечистий рендер (День 4), а при SSR id на сервері й клієнті не збіжуться.

### Пастки Vue-розробника
**1. Захардкоджений `id` у перевикористовуваному компоненті.**
```tsx
<input id="title" />          // ❌ два екземпляри = два однакових id
const id = useId()            // ✅
<input id={id} />
```
**2. `Math.random()` чи лічильник у тілі компонента.** Новий id на кожен рендер (label «відклеюється») і порушення чистоти.

Документація: https://react.dev/reference/react/useId

---

## 9. `flushSync`

### 9.1. Ідея і навіщо
Згадай День 2: `setX` не змінює DOM одразу. React **збирає** оновлення (батчинг) і рендерить після обробника. Зазвичай це саме те, що треба. Але іноді в **тому самому** обробнику треба: змінити стан → **одразу** мати оновлений DOM → зробити з ним щось імперативне (прокрутити до нового елемента, сфокусувати поле, яке щойно з'явилось).

`flushSync(fn)` з `react-dom` виконує оновлення стану всередині `fn` і **синхронно** рендерить і комітить їх до повернення. Після рядка з `flushSync` DOM уже оновлений, і refs заповнені.

### 9.2. Приклад (рецепт react.dev)
```tsx
import { flushSync } from 'react-dom'

const handleSend = (text: string) => {
  // eslint-disable-next-line react-dom/no-flush-sync -- нове повідомлення має бути в DOM до прокрутки
  flushSync(() => {
    setMessages((current) => [...current, { id: crypto.randomUUID(), text }])
  })
  listRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth' })  // уже є в DOM
}
```
Без `flushSync` прокрутка спрацювала б до **попереднього** останнього повідомлення: нове ще не відрендерене.

### 9.3. ESLint: чому `flushSync` заборонений за замовчуванням
У пресеті `react-dom/recommended` правило `react-dom/no-flush-sync` має рівень **error**: «використання `flushSync` рідкісне і може шкодити продуктивності». Причина: ти вимикаєш батчинг і змушуєш React рендерити посеред обробника. Тому:
1. Спершу пошукай декларативний шлях (prop, `key`, умовний рендер, `autoFocus` для поля, що щойно з'явилось і має отримати фокус **завжди**).
2. Якщо імперативна дія над **щойно оновленим** DOM справді потрібна, вимкни правило **точково** і **з поясненням** після `--`:
   ```tsx
   // eslint-disable-next-line react-dom/no-flush-sync -- <чому тут без цього не можна>
   ```
   Це нормальна практика в командах: правило лишається для всього проєкту, а виняток видно в код-рев'ю з причиною. Не вимикай правило на весь файл і не пиши `disable` без пояснення.

### 9.4. Що можна покласти в `flushSync`
- кілька `setX` підряд (вони все одно батчаться між собою, але комітяться до виходу з `flushSync`);
- **не** клади туди імперативні дії над DOM: вони мають іти **після** `flushSync`.

### Vue 2 → React
```js
// Vue 2: DOM оновлюється асинхронно, і ти ЧЕКАЄШ на нього
this.messages.push(msg)
this.$nextTick(() => this.$refs.list.lastElementChild.scrollIntoView())
```
```tsx
// React: ти ПРИМУШУЄШ React оновити DOM зараз, а потім працюєш з ним синхронно
flushSync(() => { setMessages(next) })
listRef.current?.lastElementChild?.scrollIntoView()
```

**Різниця в моделі мислення.** `$nextTick` — це «дочекайся оновлення» (асинхронно, зворотний виклик). `flushSync` — це «зроби оновлення зараз» (синхронно, наступний рядок). Прямого аналога `$nextTick` у React немає: найближчі варіанти — `flushSync` в обробнику або ефект, що реагує на новий рендер. І використовують їх набагато рідше, ніж `$nextTick` у Vue.

### Пастки Vue-розробника
**1. «Дочекатися» через `setTimeout(…, 0)`** як заміну `$nextTick`. Працює випадково (залежить від того, коли React закомітить), і читач коду не розуміє навіщо.
```tsx
setOpen(true); setTimeout(() => { inputRef.current?.focus() }, 0)            // ❌
flushSync(() => { setOpen(true) }); inputRef.current?.focus()                 // ✅ (з disable і причиною)
```
**2. `flushSync` «про всяк випадок».** Якщо після оновлення стану не потрібна імперативна робота з DOM у тому ж обробнику, `flushSync` не потрібен.
**3. Викликати `flushSync` під час рендеру чи в ефекті.** React попередить: не можна змусити рендер, поки вже йде рендер. Тільки в обробниках подій.

Документація: https://react.dev/reference/react-dom/flushSync , https://react.dev/learn/manipulating-the-dom-with-refs#flushing-state-updates-synchronously-with-flush-sync
