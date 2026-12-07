# День 3. Теорія: композиція і дерево стану

Версії проєкту: React 19.3, `@types/react` 19.3, TypeScript 6.

> Приклади в теорії навмисно про інші сутності (`Product`, `User`, `Comment`, `Contact`), а не про `Task` із завдання: ти бачиш принцип, а не готовий розв'язок.

## Теми дня
Що вже є в TaskFlow: увесь стан і вся розмітка (форма, фільтри, список) живуть в одному `App`, і він «розпух». Сьогодні розбиваємо його на компоненти, вирішуємо, де має жити кожен шматок стану, робимо універсальні `Button` і `Modal` і додаємо редагування задачі в модальному вікні з правильним скиданням форми.

1. Односпрямований потік даних, підйом стану (lifting state up), єдине джерело правди, callback-props
2. `children` і JSX у props: заміна слотів Vue
3. Prop drilling: що це і чому це проблема
4. Керовані й некеровані компоненти як API компонента (`value` + `onChange` проти `defaultValue`)
5. Збереження і скидання стану: стан прив'язаний до позиції в дереві; `key` для скидання
6. Універсальні UI-компоненти: `Button` з варіантами і `Modal` (структура, доступність, закриття)

## Додаткова література й документація
**React (основне, читати по порядку):**
- Мислення в React (як розбити UI на компоненти і де тримати стан): https://react.dev/learn/thinking-in-react
- Спільний стан між компонентами (підйом стану, керовані/некеровані, єдине джерело правди): https://react.dev/learn/sharing-state-between-components
- Передача JSX як `children`: https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children
- Обробники подій як props: https://react.dev/learn/responding-to-events#passing-event-handlers-as-props
- UI як дерево: https://react.dev/learn/understanding-your-ui-as-a-tree
- **Збереження і скидання стану** (головна тема дня): https://react.dev/learn/preserving-and-resetting-state
- Структура стану (чому не копіювати props у стан): https://react.dev/learn/choosing-the-state-structure
- Скидання стану через `key` (довідник): https://react.dev/reference/react/useState#resetting-state-with-a-key
- Чому для скидання не потрібен ефект: https://react.dev/learn/you-might-not-need-an-effect#resetting-all-state-when-a-prop-changes
- Prop drilling і що з ним роблять (анонс Дня 8): https://react.dev/learn/passing-data-deeply-with-context
- Типізація `children`: https://react.dev/learn/typescript#typing-children

**TypeScript:** необов'язкові властивості: https://www.typescriptlang.org/docs/handbook/2/objects.html#optional-properties ; типи функцій: https://www.typescriptlang.org/docs/handbook/2/functions.html#function-type-expressions
**Доступність (MDN):** роль `dialog`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/dialog_role ; `aria-pressed`: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-pressed ; `Event.currentTarget`: https://developer.mozilla.org/en-US/docs/Web/API/Event/currentTarget
**ESLint-правило, яке сьогодні спрацює:** https://typescript-eslint.io/rules/restrict-template-expressions
**Vue 2 для порівняння:** слоти: https://v2.vuejs.org/v2/guide/components-slots.html ; власні події, `.sync` і `v-model` на компоненті: https://v2.vuejs.org/v2/guide/components-custom-events.html ; `key` для перевикористовуваних елементів: https://v2.vuejs.org/v2/guide/conditional.html#Controlling-Reusable-Elements-with-key ; `provide` / `inject`: https://v2.vuejs.org/v2/api/#provide-inject

---

## 1. Односпрямований потік даних і підйом стану

### 1.1. Ідея і навіщо
У React дані течуть **в одному напрямку: згори вниз**, через props. Props для дитини лише для читання. Якщо дитині треба щось змінити, вона не змінює дані сама, а **просить батька**: викликає функцію, яку батько передав їй через props (callback-prop).

```
         стан живе тут
App  ─── tasks ───────────────►  TaskList  ──►  TaskCard
 ▲                                                  │
 └──────────── onDelete(id) (виклик функції) ───────┘
```
Навіщо так: щоб у кожного значення був **один власник**. Коли щось на екрані не так, ти знаєш, де шукати: у компоненті, який тримає цей стан, і в тих функціях, які він роздав.

### 1.2. Підйом стану (lifting state up)
Якщо **двом компонентам** потрібне те саме значення (один його змінює, інший показує), стан переносять у їхнього **найближчого спільного батька** і роздають вниз через props. Рецепт з react.dev:
1. прибрати стан з дочірніх компонентів;
2. передати їм дані з батька через props;
3. додати стан у батька разом з функціями, які його змінюють.

**Приклад: пошук товарів.** `SearchBar` змінює запит, `ProductTable` за ним фільтрує. Брати не бачать стан один одного, тому `query` живе в батька:
```tsx
export function ProductsPage() {
  const [query, setQuery] = useState('')                  // єдиний власник query
  const visible = products.filter(p => p.name.includes(query))
  return (
    <>
      <SearchBar query={query} onQueryChange={setQuery} />  {/* змінює */}
      <ProductTable products={visible} />                   {/* показує */}
    </>
  )
}
```

### 1.3. Де має жити стан: не вище, ніж треба
Правило: стан живе в **найнижчому компоненті, якому він потрібен**. Якщо його читає й змінює лише один компонент, він лишається в ньому. Підіймай тільки тоді, коли він знадобився комусь ще.

**Приклад: форма коментаря.** Текст у полі потрібен тільки самій формі. Списку коментарів потрібен лише **готовий** коментар після відправки. Тому `text` живе у формі, `comments` у батька, а між ними функція `onAdd`:
```tsx
interface CommentFormProps {
  onAdd: (text: string) => void        // «коли коментар готовий, виклич це»
}

export function CommentForm({ onAdd }: CommentFormProps) {
  const [text, setText] = useState('')   // стан поля: потрібен лише тут
  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    onAdd(text.trim())                     // дані йдуть ВГОРУ як аргумент
    setText('')
  }
  return <form onSubmit={handleSubmit}>{/* input + button */}</form>
}

// у батька: <CommentForm onAdd={addComment} />, а comments і addComment живуть там
```
Бонус: коли ти вводиш текст, ре-рендериться лише `CommentForm`, а не вся сторінка зі списком.

### 1.4. Callback-props: різновиди
| Варіант | Оголошення в props | Використання в дитині | Коли |
|---|---|---|---|
| Без аргументів | `onClose: () => void` | `onClick={onClose}` | «щось сталось», даних не треба |
| З id | `onDelete: (id: number) => void` | `onClick={() => { onDelete(user.id) }}` | батько знає список, дитині досить сказати «який» |
| З даними | `onSave: (id: number, changes: UserDraft) => void` | `onSave(user.id, { name, email })` | дитина зібрала дані (форма) |
| Значення для керованого компонента | `onChange: (value: Size) => void` | `onClick={() => { onChange('lg') }}` | див. розділ 4 |
| Необов'язковий | `onClose?: () => void` | `onClose?.()` | дія може бути не потрібна |

Сеттер стану можна передати напряму, якщо тип збігається: `onQueryChange={setQuery}`. Тип `Dispatch<SetStateAction<string>>` сумісний з `(value: string) => void`.

### 1.5. Єдине джерело правди
Для кожного шматка стану є **один** компонент, який ним володіє. Інші отримують його через props. Якщо те саме значення лежить у двох `useState` (у батька і копія в дитини), рано чи пізно вони розійдуться.

### Vue 2 → React
```vue
<!-- Vue 2: дитина -->
<button @click="$emit('delete', user.id)">×</button>
<!-- батько -->
<UserRow :user="user" @delete="removeUser" />
```
```tsx
// React: дитина
<button type="button" onClick={() => { onDelete(user.id) }}>×</button>
// батько
<UserRow user={user} onDelete={removeUser} />
```

**Різниця в моделі мислення.** У Vue є **система подій компонентів**: дитина «випромінює» подію з назвою, батько її слухає. У React подій компонентів немає: «подія» — це **звичайна функція в props**, яку дитина викликає. Тому її можна типізувати, перевірити на `undefined`, передати далі, і TS перевіряє і назву, і аргументи.

### Пастки Vue-розробника
**1. Змінювати props.** У Vue 2 мутація об'єкта з props «працювала» (Vue лише попереджав про перезапис самого prop). У React це мутація чужого стану, і екран не оновиться.
```tsx
user.name = name                     // ❌ змінюємо об'єкт батька на місці
onRename(user.id, name)              // ✅ просимо батька
```
**2. Копія стану батька в дитині «для зручності».** Див. 1.5 і розділ 4.4.
**3. Шукати `$parent` / event bus.** У React таких механізмів немає. Тільки props вниз і функції вгору (або Context, День 8).

Документація: https://react.dev/learn/sharing-state-between-components , https://react.dev/learn/thinking-in-react , https://react.dev/learn/responding-to-events#passing-event-handlers-as-props

---

## 2. `children` і JSX у props: замість слотів

### 2.1. Ідея
У Vue вміст між тегами компонента потрапляє в `<slot>`. У React він потрапляє в **prop `children`**. JSX — це звичайне значення (об'єкт), тому його можна передати **в будь-якому prop**, не лише в `children`. Так у React роблять і default slot, і named slots.

Тип для вмісту — `ReactNode`: рядок, число, JSX-елемент, масив, `null`, `undefined`, `boolean`. Імпорт через `import type { ReactNode } from 'react'`.

### 2.2. Різновиди
**a) `children` обов'язковий** (обгортка без сенсу без вмісту):
```tsx
interface PanelProps {
  title: string
  children: ReactNode
}

export function Panel({ title, children }: PanelProps) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}                         {/* сюди потрапить усе між <Panel> і </Panel> */}
    </section>
  )
}

<Panel title="Профіль"><p>Олена, Київ</p></Panel>
```

**b) Named slots → окремі props типу `ReactNode`:**
```tsx
interface PageLayoutProps {
  sidebar: ReactNode
  children: ReactNode
}

export function PageLayout({ sidebar, children }: PageLayoutProps) {
  return (
    <div className="layout">
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  )
}

<PageLayout sidebar={<UserMenu />}>
  <ProductGrid />
</PageLayout>
```

**c) Необов'язковий «слот»:** prop `?: ReactNode` і умова показу обгортки.
```tsx
interface CardProps {
  children: ReactNode
  footer?: ReactNode                       // може бути не переданий
}

export function InfoCard({ children, footer }: CardProps) {
  return (
    <div className="info-card">
      <div className="info-card__body">{children}</div>
      {footer !== undefined && <div className="info-card__footer">{footer}</div>}
    </div>
  )
}

// кілька елементів в одному prop — через Fragment
<InfoCard footer={<><button type="button">Ні</button><button type="button">Так</button></>}>
  Видалити товар?
</InfoCard>
```
Чому `footer !== undefined`, а не `footer &&`: `ReactNode` може бути числом `0`, а `0 && ...` рендерить `0` (пастка з Дня 2, правило `react-x/no-leaked-conditional-rendering`). Явне порівняння завжди дає `boolean`.

**d) Scoped slot → функція в props (render prop).** Коли батьку потрібні дані дитини, щоб намалювати вміст: `renderItem={(product) => <b>{product.name}</b>}`. Детально на Дні 10.

### 2.3. Коли що обирати
- Компонент — **обгортка** (картка, модалка, layout) і не знає, що в нього вкладуть → `children`.
- Кілька окремих місць для вмісту (шапка, підвал, бокова панель) → окремі props `ReactNode`.
- Вміст залежить від даних дитини → render prop (День 10).
- Вміст — **простий рядок** (заголовок) → краще `title: string`, ніж `ReactNode`: тип точніший, і компонент може використати його в `aria-label` чи `<title>`.

### Vue 2 → React
```vue
<!-- Vue 2 -->
<InfoCard>
  Видалити товар?
  <template v-slot:footer><button>Так</button></template>
</InfoCard>
<!-- всередині InfoCard -->
<div><slot /></div>
<div v-if="$slots.footer"><slot name="footer" /></div>
```
```tsx
// React
<InfoCard footer={<button type="button">Так</button>}>Видалити товар?</InfoCard>
// всередині: {children} і {footer !== undefined && <div>{footer}</div>}
```

**Різниця в мисленні.** Слот у Vue — окрема конструкція шаблону. У React «слот» — це **просто prop**, у якому лежить значення-JSX. Жодної спеціальної механіки: усе, що вмієш з props (типізувати, перевіряти, передавати далі), працює і тут.

### Пастки Vue-розробника
**1. Передати компонент замість елемента.**
```tsx
<PageLayout sidebar={UserMenu}>...</PageLayout>       // ❌ функція-компонент, а не JSX: TS не пропустить
<PageLayout sidebar={<UserMenu />}>...</PageLayout>   // ✅ елемент
```
**2. `{footer && ...}` замість явного порівняння** — див. 2.2c.
**3. Шукати `this.$slots`.** Перевірка «чи передали слот» — це звичайна перевірка prop на `undefined`.

Документація: https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children , https://react.dev/learn/typescript#typing-children

---

## 3. Prop drilling

### 3.1. Ідея
**Prop drilling** («просвердлювання props») — коли дані або функції передаються через кілька рівнів компонентів, які самі їх **не використовують**, лише передають далі.
```tsx
// App → ShopPage → ProductList → ProductRow: onAddToCart потрібна лише ProductRow
<ShopPage products={products} onAddToCart={addToCart} />
// ShopPage:    <ProductList products={products} onAddToCart={onAddToCart} />
// ProductList: <ProductRow product={p} onAddToCart={onAddToCart} />    ← нарешті використано
```

### 3.2. Чому це проблема
- проміжні компоненти мають props, які їм «не належать»: важче читати й перевикористовувати;
- додав новий callback унизу → змінюєш **кожен** рівень (interface, деструктуризацію, передачу);
- перейменування чи зміна типу прокочується через усі файли.

2–3 рівні явної передачі — **нормально**: потік даних видно в коді. Проблемою це стає, коли рівнів багато або тих самих props стає 4–5.

### 3.3. Що з цим роблять
**1. Композиція через `children` (спершу спробуй це).** Проміжний компонент приймає вже готовий JSX, і дані не проходять через нього:
```tsx
// ❌ ShopPage отримує user лише для того, щоб віддати його в UserMenu
<ShopPage user={user} />

// ✅ App сам рендерить UserMenu з user і передає готовий елемент
<ShopPage header={<UserMenu user={user} />}>
  <ProductList products={products} />
</ShopPage>
```
**2. Context (День 8)** — для даних, потрібних глибоко і багатьом (тема, поточний користувач, список задач).

### Vue 2 → React
Те саме явище у Vue: `props` вниз і `$emit` вгору через кожен рівень. Розв'язок у Vue — `provide` / `inject` (у React — Context) або Vuex.

### Пастка Vue-розробника
Одразу тягнути «глобальний стор» на кожні два рівні. У React спершу дивляться, чи не розв'язує проблему композиція (`children`), і лише потім Context чи стор.

Документація: https://react.dev/learn/passing-data-deeply-with-context#the-problem-with-passing-props

---

## 4. Керовані й некеровані компоненти як API

### 4.1. Ідея
На Дні 2 «керованим» був `<input>`: значення бере зі стану React. Те саме питання постає для **твоїх власних компонентів**: **хто володіє станом** компонента?
- **Керований** (controlled): значення приходить від батька через props (`value`), зміни йдуть батькові (`onChange`). Компонент сам нічого не пам'ятає.
- **Некерований** (uncontrolled): компонент тримає стан у собі (`useState`). Батько може лише задати **початкове** значення (`defaultValue`, `initialX`) і не знає, що відбувається далі.

### 4.2. Приклади
**Керований перемикач розміру:** батько знає, що вибрано, і може на це реагувати.
```tsx
type Size = 'sm' | 'md' | 'lg'

interface SizePickerProps {
  value: Size
  onChange: (value: Size) => void
}

export function SizePicker({ value, onChange }: SizePickerProps) {
  return (
    <div role="group" aria-label="Розмір">
      <button type="button" aria-pressed={value === 'sm'} onClick={() => { onChange('sm') }}>S</button>
      {/* ... так само для md і lg */}
    </div>
  )
}

// батько: const [size, setSize] = useState<Size>('md')
//         <SizePicker value={size} onChange={setSize} />  і size впливає на ціну, фото тощо
```

**Некерований акордеон:** батькові байдуже, відкритий він чи ні.
```tsx
interface FaqItemProps {
  question: string
  children: ReactNode
  defaultOpen?: boolean                          // лише ПОЧАТКОВЕ значення
}

export function FaqItem({ question, children, defaultOpen = false }: FaqItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)   // далі стан живе тут
  return (
    <div>
      <button type="button" onClick={() => { setIsOpen(o => !o) }}>{question}</button>
      {isOpen && <p>{children}</p>}
    </div>
  )
}
```

### 4.3. Як обрати
| Обирай | Коли |
|---|---|
| Керований | значення потрібне батьку або сусідам (фільтр впливає на список; вибір треба зберегти; кілька компонентів мають бути синхронні) |
| Некерований | це внутрішня деталь компонента (відкритий/закритий акордеон, текст у полі до відправки) |

Некерований простіший у використанні (менше коду в батька), керований гнучкіший. Деякі бібліотечні компоненти (shadcn, Radix) підтримують **обидва** режими: `value`/`onValueChange` або `defaultValue` (День 10).

**Конвенція назв:** prop з префіксом `default` чи `initial` (`defaultOpen`, `initialTitle`) означає «використовується тільки при першому рендері». Prop `value` чи `open` означає «компонент завжди показує саме це».

### 4.4. Стан, ініціалізований з props, сам не оновлюється
`useState(initial)` бере аргумент **лише на першому рендері** компонента на цьому місці дерева. Далі аргумент ігнорується.
```tsx
interface ProfileFormProps { user: User }

export function ProfileForm({ user }: ProfileFormProps) {
  const [name, setName] = useState(user.name)  // name = user.name ЛИШЕ на першому рендері
  // якщо батько передасть іншого user, name лишиться старим
  // ...
}
```
Це не баг, а саме те, що означає «початкове значення». Варіанти:
- значення **не треба редагувати** → не клади його в стан, використовуй prop напряму (`<h2>{user.name}</h2>`); копія props у стані — антипатерн (react.dev: *Choosing the State Structure*, «Don't mirror props in state»);
- це **чернетка для редагування**, і при зміні сутності вона має почати з нуля → скинь стан через `key` (розділ 5).

### Vue 2 → React
```vue
<!-- Vue 2: v-model на компоненті = prop value + подія input -->
<SizePicker v-model="size" />
<!-- .sync = prop + подія update:prop -->
<Drawer :open.sync="isOpen" />
```
```tsx
// React: те саме, записане явно
<SizePicker value={size} onChange={setSize} />
<Drawer open={isOpen} onOpenChange={setIsOpen} />
```
**Різниця в мисленні.** `v-model` і `.sync` у Vue — синтаксичний цукор над «prop + подія». У React цукру немає: ти завжди бачиш пару `value` / `onChange`. Ідея та сама: дані у власника, дитина лише просить їх змінити.

### Пастки Vue-розробника
**1. Чекати, що `useState(prop)` «стежить» за prop.** У Vue ти б написав `watch: { user() { this.name = this.user.name } }`. У React рука тягнеться до `useEffect`:
```tsx
useEffect(() => { setName(user.name) }, [user])   // ❌ зайвий рендер зі старим значенням, легко зламати
<ProfileForm key={user.id} user={user} />          // ✅ новий user → нова форма з нуля (розділ 5)
```
**2. Змішати режими:** взяти і `value`, і внутрішній `useState` для того самого значення. Компонент стає «напівкерованим»: батько передає `value`, а показується внутрішній стан. Обери одне.

Документація: https://react.dev/learn/sharing-state-between-components#controlled-and-uncontrolled-components , https://react.dev/learn/choosing-the-state-structure

---

## 5. Збереження і скидання стану

### 5.1. Ідея: стан прив'язаний до позиції в дереві
Стан **не живе всередині функції компонента** і не прив'язаний до змінної. React зберігає його у себе і прив'язує до **позиції компонента в дереві UI** (яке місце серед дітей батька він займає). Правила:
1. **Той самий тип компонента на тій самій позиції** → стан **зберігається**, навіть якщо змінились props.
2. **Інший тип на цій позиції** (або `<div>` став `<section>`) → старий компонент і **все його піддерево** розмонтовуються, стан знищується.
3. Компонент **прибрали з дерева** (умова дала `false`) → стан знищено. Повернули → починає з нуля.
4. **Інший `key`** на тій самій позиції → React вважає це іншим компонентом → стан скидається.

React бачить лише **дерево, яке ти повернув з JSX**, а не те, як воно написане в коді.

### 5.2. Приклади
**a) Props змінились, стан лишився** (правило 1):
```tsx
// Counter має всередині useState(0)
<Counter highlighted={isFancy} />
```
Перемикаєш `isFancy` → лічильник **не** скидається: це той самий `Counter` на тій самій позиції.

**b) Інший тип на позиції — стан знищено** (правило 2):
```tsx
{isPaused ? <p>Пауза</p> : <Counter />}
```
Пауза → `Counter` замінено на `<p>`, його стан знищено. Знову «грати» → `Counter` з нуля.

**c) Пастка: дві гілки тернарника — це ОДНА позиція**
```tsx
{isPlayerA ? <Counter person="Олена" /> : <Counter person="Ірина" />}
```
Здається, що це два різні лічильники. Але для React на цій позиції завжди стоїть `Counter`, лише з іншими props. Рахунок Олени **перейде** до Ірини.

**d) Виправлення через `key`:**
```tsx
{isPlayerA ? <Counter key="olena" person="Олена" /> : <Counter key="iryna" person="Ірина" />}
```
Тепер різні ключі → різні компоненти → кожен починає з нуля при перемиканні. (Альтернатива: дві різні позиції `{isPlayerA && <Counter .../>}{!isPlayerA && <Counter .../>}`.)

### 5.3. `key` для скидання стану: типовий робочий випадок
Чернетка повідомлення в чаті: користувач вибирає контакт зліва, справа поле вводу з `useState`. Без `key` текст, набраний для Олени, лишиться в полі, коли відкриєш Ірину (правило 1).
```tsx
interface ChatProps { contact: Contact }

function Chat({ contact }: ChatProps) {
  const [text, setText] = useState('')       // чернетка для ЦЬОГО контакту
  return <textarea value={text} onChange={e => { setText(e.target.value) }} placeholder={contact.name} />
}

// у батька:
<Chat key={contact.id} contact={contact} />   // новий id → новий Chat → text знову ''
```
Те саме для форми редагування: `useState(product.name)` + `key={product.id}` → при виборі іншого товару форма **розмонтовується і монтується заново**, і `useState` знову бере початкове значення з нового `product`.

Важливо:
- `key` працює **не лише в списках**. На будь-якому компоненті він означає «ідентичність»;
- ключі мають бути унікальні **серед сусідів** одного батька, а не глобально;
- скидається **весь** стан компонента і його дітей (і DOM: фокус, прокрутка всередині). Якщо треба скинути лише частину, `key` не підходить.

### 5.4. Чому не `useEffect`
```tsx
// ❌ «стежити» за зміною і переписувати стан
useEffect(() => {
  setText('')
}, [contact.id])
```
Проблеми: (1) спершу React рендерить компонент **зі старим** `text` і новим `contact`, а потім ефект викликає ще один рендер; (2) скидати треба **кожне** поле вручну, і забуте поле лишиться старим; (3) зайвий код і залежності. `key` робить це однією декларацією і без проміжного неправильного рендеру. Правило react.dev: *You Might Not Need an Effect → Resetting all state when a prop changes*.

### 5.5. Як побачити позиції
React DevTools → Components: дерево там і є «позиції». Якщо компонент зник з дерева і з'явився знову (або змінив `key`), його hooks у DevTools починаються з початкових значень.

### Vue 2 → React
```vue
<!-- Vue 2: v-if / v-else з тим самим типом перевикористовує елемент -->
<input v-if="loginType === 'username'" placeholder="Логін" />
<input v-else placeholder="Email" />          <!-- введений текст лишиться! -->
<input v-else key="email" placeholder="Email" />  <!-- з key — новий елемент -->

<!-- :key на компоненті, щоб пересоздати його -->
<ChatPanel :key="contact.id" :contact="contact" />
```
```tsx
// React: та сама ідея, той самий інструмент
<Chat key={contact.id} contact={contact} />
```
**Різниця в мисленні.** У Vue `:key` для пересоздання — рідкісний трюк, бо зазвичай пишуть `watch`. У React `key` — **основний, рекомендований** спосіб скинути стан, а «стежити за prop і переписувати стан» вважається антипатерном. Друга відмінність: у Vue стан живе в екземплярі компонента (`this`), у React — у React, прив'язаний до позиції, а функція компонента лише читає його на кожному рендері.

### Пастки Vue-розробника
**1. Чекати скидання стану, бо «це вже інший об'єкт у props».** Ні: та сама позиція + той самий тип = той самий стан (5.2a, 5.2c).
**2. `watch` → `useEffect` для скидання.** Див. 5.4. Правильно: `key`.
**3. Випадковий ключ.**
```tsx
<Chat key={Math.random()} contact={contact} />    // ❌ скидання на КОЖНОМУ рендері: текст зникає з кожною клавішею
<Chat key={contact.id} contact={contact} />       // ✅ скидання лише при зміні контакту
```
**4. Компонент, оголошений усередині іншого компонента**, на кожному рендері — новий тип, тож його стан скидається постійно. Детально і з експериментом на Дні 4.

Документація: https://react.dev/learn/preserving-and-resetting-state , https://react.dev/reference/react/useState#resetting-state-with-a-key , https://react.dev/learn/you-might-not-need-an-effect#resetting-all-state-when-a-prop-changes

---

## 6. Універсальні UI-компоненти: `Button` і `Modal`

### 6.1. Ідея
Кнопки в TaskFlow вже пишуться в п'яти місцях з однаковими класами `btn btn--...`. Універсальний компонент дає одне місце для класів, `type`, доступності. Такі компоненти:
- **не знають про бізнес-сутності** (`Task`, `Project`): лише текст, варіант, обробник;
- лежать окремо, у `components/ui/`. Саме туди на Дні 11 shadcn/ui покладе свої `Button`, `Dialog`, `Card`.

### 6.2. Необов'язкові props зі значенням за замовчуванням
Значення за замовчуванням задають **у деструктуризації** (не `defaultProps`: у функціональних компонентах React 19 його вже немає).
```tsx
type BadgeTone = 'neutral' | 'success' | 'danger'

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone            // необов'язковий union
  outlined?: boolean          // необов'язковий boolean
}

export function Badge({ children, tone = 'neutral', outlined = false }: BadgeProps) {
  // tone тут уже BadgeTone, без undefined
  const className = ['badge', `badge--${tone}`, outlined && 'badge--outlined'].filter(Boolean).join(' ')
  return <span className={className}>{children}</span>
}

<Badge>Чернетка</Badge>                     {/* class="badge badge--neutral" */}
<Badge tone="success" outlined>Оплачено</Badge>
```
Для boolean-prop `outlined` у JSX можна писати просто `outlined` (= `outlined={true}`), як атрибут HTML.

Складати класи можна масивом з `filter(Boolean).join(' ')`, шаблонним рядком або тернарником. Головне, щоб у результаті не з'являлися `undefined` чи `false`: `` `badge ${outlined && 'badge--outlined'}` `` дасть `"badge false"`.

**Числа в шаблонних рядках.** У нашому strict-конфігу ESLint `@typescript-eslint/restrict-template-expressions` забороняє `` `#${id}` ``, якщо `id: number` (`allowNumber: false`). Перетворюй явно: `` `Замовлення #${String(order.id)}` ``.

### 6.3. Нативні атрибути не прокидаються самі
У Vue 2 атрибути, яких немає в `props` (`aria-label`, `title`), падають на корінь через `$attrs` автоматично. У React компонент отримує **тільки** те, що описано в його props, і передає в DOM лише те, що ти явно написав.
```tsx
interface IconButtonProps {
  icon: ReactNode
  label: string                       // для скрінрідера
  onClick: () => void
}

export function IconButton({ icon, label, onClick }: IconButtonProps) {
  return <button type="button" aria-label={label} onClick={onClick}>{icon}</button>
}
```
Сьогодні потрібні атрибути описуємо явно. На Дні 10 Button розширить `ComponentProps<'button'>` і прийматиме **всі** атрибути кнопки через `...rest` (аналог `$attrs`).

Атрибут зі значенням `undefined` React у DOM **не пише**: `aria-pressed={undefined}` → атрибута немає. Тому необов'язковий prop можна передати в атрибут напряму.

### 6.4. `Modal`: анатомія
```tsx
<div className="dialog-backdrop">                   {/* фон на весь екран */}
  <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
    <h2 id="dlg-title">Видалити товар?</h2>         {/* скрінрідер прочитає як назву вікна */}
    {/* вміст і кнопки */}
  </div>
</div>
```
- `role="dialog"` + `aria-modal="true"`: скрінрідер знає, що це модальне вікно;
- `aria-labelledby` вказує на `id` заголовка. Поки `id` пишемо руками, на Дні 6 замінимо на `useId`.

**Хто вирішує, чи показувати модалку.** Два підходи:
```tsx
{isOpen && <ConfirmDialog onClose={close} />}   // 1) батько рендерить за умовою
<ConfirmDialog open={isOpen} onClose={close} /> // 2) модалка отримує open і сама повертає null
```
Сьогодні використовуємо перший: закрили → модалку прибрано з дерева → **весь її стан знищено** (правило 3 з розділу 5). Наступне відкриття починає з нуля.

**Закриття кліком по фону, але не по вікну.** Клік усередині вікна спливає до фону (День 2, 5.3). Відрізнити їх допомагає `e.target` (де клікнули) і `e.currentTarget` (на чому висить обробник):
```tsx
<div className="dialog-backdrop" onClick={e => {
  if (e.target === e.currentTarget) onClose()   // клік саме по фону, а не по вікну всередині
}}>
```
Альтернатива: `e.stopPropagation()` в `onClick` вікна.

**Чого поки немає** (День 6): рендер через портал у `document.body`, закриття по `Escape`, утримання й повернення фокусу. Тому сьогоднішня модалка — навчальна версія.

### Vue 2 → React
```vue
<!-- Vue 2 + Vuetify: бібліотечні компоненти -->
<v-btn color="primary" small @click="save">Зберегти</v-btn>
<v-dialog v-model="isOpen"><v-card>...</v-card></v-dialog>
```
```tsx
// React: свої компоненти (з Дня 11 — shadcn/ui, але це теж ваш код)
<Button variant="primary" size="sm" onClick={save}>Зберегти</Button>
{isOpen && <Modal title="..." onClose={close}>...</Modal>}
```
**Різниця в мисленні.** У Vue `v-dialog` з `v-model` зазвичай **завжди змонтований** і ховається; його стан живе між відкриттями. У React з умовним рендером модалка **розмонтовується** при закритті, і це зручно: форма всередині щоразу чиста без жодного коду скидання.

### Пастки Vue-розробника
**1. `<button>` без `type` всередині форми** — це `submit`. Універсальна `Button` має за замовчуванням `type="button"`, а `submit` вмикати явно.
**2. Чекати `$attrs`:** передав `<Button title="...">`, а TS свариться, що такого prop немає. Опиши prop явно (або День 10: `...rest`).
**3. Класи з `undefined`:** `` className={`btn btn--${variant}`} `` при `variant = undefined` дає `"btn btn--undefined"`. Задай значення за замовчуванням або додавай клас за умовою.

Документація: https://react.dev/learn/passing-props-to-a-component#specifying-a-default-value-for-a-prop , https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/dialog_role , https://developer.mozilla.org/en-US/docs/Web/API/Event/currentTarget

---

## Підсумок: Vue 2 → React
| Vue 2 | React |
|---|---|
| `$emit('save', data)` / `@save="fn"` | виклик `onSave(data)` / `onSave={fn}` |
| `<slot />` | `{children}`, тип `ReactNode` |
| `<slot name="footer" />` + `v-slot:footer` | prop `footer: ReactNode` + `footer={<... />}` |
| `v-if="$slots.footer"` | `footer !== undefined && ...` |
| `v-model` на компоненті | `value` + `onChange` |
| `:open.sync` | `open` + `onOpenChange` |
| `data()` з `this.initialName` (не стежить за prop) | `useState(initialName)` — те саме: тільки початкове |
| `watch` prop → переписати `data` | `key` на компоненті |
| `:key` для пересоздання | `key` (основний інструмент, не трюк) |
| `$attrs` | явні props (День 10: `...rest`) |
| `provide` / `inject` | Context (День 8) |
