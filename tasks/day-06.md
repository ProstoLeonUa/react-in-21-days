# День 6. Завдання: портал, фокус, `useId`, `useImperativeHandle`, прокрутка до нової задачі

Проєкт: `taskflow/`. Сьогодні TaskFlow стає зручним **з клавіатури**: модалки відкриваються з курсором у потрібному місці, закриваються по Escape і повертають фокус, а список сам прокручується до щойно доданої задачі.

## Загальне завдання

**Що видно на сторінці.**
- Натискаєш **N** (або кнопку «+ Нова задача (N)»): відкривається «Нова задача», і **курсор уже в полі назви**. Літера «n»/«т» у поле **не** друкується.
- **Escape** закриває будь-яку модалку (і «Нова задача», і редагування).
- Після закриття модалки (Escape, «×», клік по фону, «Зберегти», «Додати») **фокус повертається** на кнопку, якою її відкрили: «+ Нова задача (N)» або «Редагувати» в потрібній картці.
- Модалка редагування при відкритті одразу «забирає» фокус: перше натискання Tab веде на «×» усередині модалки, а не на елементи сторінки під фоном.
- Після додавання задачі через модалку список **плавно прокручується** до нової картки.
- Клік по підпису «Назва» чи «Пріоритет» у модалці редагування фокусує відповідне поле.
- Зовні все інше як на Дні 5.

**Що робимо в коді.**
1. Новий універсальний `Input`: підпис + поле, `id` через `useId`, `ref` як звичайний prop (React 19).
2. Форми переходять на `Input`, а `id` для `select` генеруються через `useId`. Жодного захардкодженого `id` у формах і модалці.
3. `Modal`: рендер через `createPortal` у `document.body`; `id` заголовка через `useId`; фокус переходить у вікно при відкритті й повертається при закритті (callback ref з cleanup); Escape закриває.
4. `TaskForm` надає батькові метод `focusTitle()` через `useImperativeHandle`.
5. `App`: функція `openCreate` відкриває модалку і фокусує поле назви (`flushSync`); гаряча клавіша N використовує її.
6. `TaskList` надає метод `scrollToTask(id)` (callback refs на кожен `<li>` + `useImperativeHandle`); `App` прокручує до нової задачі після додавання (`flushSync`).
7. Експеримент: ref проти стану на лічильнику натискань N (тимчасовий код).

| Компонент / модуль | Файл | Що це | Що нового |
|---|---|---|---|
| `Input` | `components/ui/Input.tsx` | **новий**: підпис + текстове поле | `useId`, prop `ref` |
| `TaskForm` | `components/TaskForm.tsx` | форма «Нова задача» | `Input` замість `TitleField`, `useId` для `select`, prop `ref` + `useImperativeHandle` → `focusTitle()` |
| `EditTaskForm` | `components/EditTaskForm.tsx` | форма редагування | `Input` замість поля назви, `useId` для `select` |
| `Modal` | `components/ui/Modal.tsx` | модальне вікно | `createPortal`, `useId`, фокус при відкритті/закритті, Escape |
| `TaskList` | `components/TaskList.tsx` | список карток | callback refs на `<li>`, prop `ref` + `useImperativeHandle` → `scrollToTask(id)` |
| `App` | `App.tsx` | кореневий компонент | `taskFormRef`, `taskListRef`, `openCreate`, `handleCreate` з прокруткою, `preventDefault` у гарячій клавіші |

**Як компоненти вкладені** (нове позначено ★):
```
App                               refs: taskFormRef ★, taskListRef ★
├── Header
├── TaskStats
├── <div> панель
│   ├── TaskFilters
│   └── кнопки                    «+ Нова задача (N)» → openCreate ★
├── TaskList                      ref = taskListRef ★ → handle { scrollToTask }
│   └── <li> (×N)                 callback ref ★ → Map id → <li>
│       └── TaskCard
├── TaskTemplates
├── Modal «Нова задача»           ──► портал у document.body ★ (у DOM поза #root)
│   └── TaskForm                  ref = taskFormRef ★ → handle { focusTitle }
│       └── Input ★               ref = titleRef (внутрішній ref TaskForm)
└── Modal редагування             ──► портал у document.body ★
    └── EditTaskForm
        └── Input ★
```

**Що вже готово (зроблено Claude):**
- `components/ui/Modal.css`: правило `.modal:focus { outline: none; }` (вікно фокусується програмно, рамка на ньому не потрібна) і оновлений коментар. Файл уже підключений у `Modal.tsx`.
- Для `Input` окремий CSS не потрібен: він використовує глобальні класи `field`, `field__label`, `input`, `visually-hidden` з `src/styles/global.css`.
- Клас `task-form__title` у `TaskForm.css` (`flex: 1`) тепер застосовуватиметься до обгортки `Input`, і верстка форми не зміниться.

Твоя частина: refs, хуки, портал, обробники, умови, складання JSX з готової верстки.

## Структура файлів
```
taskflow/src/
├── App.tsx                          (ти, змінюєш)
└── components/
    ├── TaskForm.tsx                 (ти, змінюєш) прибрати TitleField, + TaskFormHandle
    ├── EditTaskForm.tsx             (ти, змінюєш)
    ├── TaskList.tsx                 (ти, змінюєш) + TaskListHandle
    └── ui/
        ├── Input.tsx                (ти) НОВИЙ
        ├── Modal.tsx                (ти, змінюєш)
        └── Modal.css                (оновлено Claude) .modal:focus
```

### Чому саме така структура (нове)
| Файл / тип | Чому тут |
|---|---|
| `components/ui/Input.tsx` | Компонент **нічого не знає про задачі**: лише підпис, поле, `value`/`onChange`. Як `Button`, `Card`, `Modal`, він живе в `ui/`. Аналог у Vue 2: `components/base/BaseInput.vue`. На Дні 11 його замінить `Input` від shadcn, і він ляже в ту саму папку `components/ui/`. |
| Без `Input.css` | Усі потрібні стилі вже є глобальними утилітами (`.field`, `.input`), бо поля використовуються в багатьох формах. Окремий CSS-файл поруч потрібен, лише коли в компонента є **власні** класи. |
| `TaskFormHandle` у `TaskForm.tsx`, `TaskListHandle` у `TaskList.tsx` | Тип handle — це публічний API **конкретного** компонента, як його props. Він змінюється разом з компонентом, тому лежить у його файлі й експортується звідти (`export interface`). У `types/` лишаються типи **даних** (`Task`, `Priority`), спільні для багатьох модулів. Експорт типу з файлу компонента не заважає `react-refresh`: правило `only-export-components` типи ігнорує. |

## Кроки

### Крок 1. Компонент `Input` у `src/components/ui/Input.tsx`
**Загальна задача:** зробити універсальне текстове поле з підписом. Підпис зв'язаний з полем через `id`, згенерований `useId`, тож клік по підпису фокусує поле, а два `Input` на одній сторінці ніколи не мають однакових `id`. Батько може передати `ref` і отримати доступ до самого `<input>` (теорія 3.2).

**1.1. Props.** Оголоси `interface InputProps` (ESLint `consistent-type-definitions`):

| Prop | Тип | Обов'язковий | Значення за замовчуванням | Що робить |
|---|---|---|---|---|
| `label` | `string` | так | — | текст підпису |
| `value` | `string` | так | — | значення поля |
| `onChange` | `(value: string) => void` | так | — | отримує **рядок** (текст поля), а не подію |
| `hideLabel` | `boolean` | ні | `false` | `true` — підпис лише для скрінрідерів (клас `visually-hidden`) |
| `placeholder` | `string` | ні | — | плейсхолдер |
| `className` | `string` | ні | — | **додатковий** клас для обгортки |
| `ref` | `Ref<HTMLInputElement>` | ні | — | передається на `<input>` |

`Ref` імпортуй з `'react'` як тип (`verbatimModuleSyntax`: `import { useId, type Ref } from 'react'`).

**1.2. Логіка в компоненті `Input`:**
1. Деструктуризуй усі props; для `hideLabel` значення за замовчуванням `false`.
2. Створи константу `id` через `useId()`.

**1.3. Розмітка:**
1. Елемент `<div>`. Клас: `field`; якщо передано `className`, то через пробіл ще й він (`field task-form__title`). Якщо не передано, то лише `field`, без зайвого пробілу і без `undefined` у класі.
2. Усередині `<label>`: `htmlFor` — `id`; клас — `visually-hidden`, якщо `hideLabel` дорівнює `true`, інакше `field__label`; текст — `label`.
3. Далі `<input>`: `ref` — prop `ref`; `id` — `id`; `type="text"`; клас `input`; `value` — `value`; `placeholder` — `placeholder`; `onChange` — інлайн-обробник у фігурних дужках, який викликає prop `onChange` з `e.target.value`.

**Верстка (готова, встав у `return`):**
```tsx
{/* другий клас: className, тільки якщо його передали */}
<div className="field">
  {/* htmlFor: id; клас: visually-hidden, якщо hideLabel, інакше field__label */}
  <label className="field__label">{/* label */}</label>
  {/* ref: prop ref; id: id; value; placeholder; onChange: prop onChange з текстом поля */}
  <input type="text" className="input" />
</div>
```

**Перевір:** `npx tsc -b` без помилок (компонент ще ніде не використовується, це нормально).

### Крок 2. Форми на `Input` і `useId`
**Загальна задача:** прибрати з форм усі захардкоджені `id` (`new-task-title`, `new-task-priority`, `edit-task-title`, `edit-task-priority`). Поле назви в обох формах тепер `Input`, а для `select` id генерує `useId` (теорія 8). Зовні форми виглядають так само, як учора.

**2.1. `src/components/TaskForm.tsx`:**
1. **Видали** допоміжний компонент `TitleField` і його `interface TitleFieldProps` повністю: їхню роботу тепер робить `Input`.
2. Імпортуй `Input` з `'./ui/Input'`, а в імпорт з `'react'` додай `useId`.
3. У `TaskForm` створи константу `priorityId` через `useId()`.
4. На місці `<TitleField … />` встав `Input` з props: `label` — «Назва задачі», `hideLabel` — `true` (просто атрибут `hideLabel`), `placeholder` — «Нова задача…», `className` — `task-form__title`, `value` — `title`, `onChange` — `setTitle`.
5. У `<label>` пріоритету `htmlFor` — `priorityId`; у `<select>` `id` — `priorityId`.

**Верстка `TaskForm` (готова, встав у `return`; option-и і кнопка без змін):**
```tsx
<form className="task-form">
  {/* onSubmit: handleSubmit (як було) */}
  {/* value: title; onChange: setTitle; ref додаси в кроці 4 */}
  <Input label="Назва задачі" hideLabel placeholder="Нова задача…" className="task-form__title" />
  {/* htmlFor: priorityId */}
  <label className="visually-hidden">Пріоритет</label>
  {/* id: priorityId; value: priority; onChange: changePriority (як було) */}
  <select className="input task-form__priority">
    <option value="low">Низький</option>
    <option value="medium">Середній</option>
    <option value="high">Високий</option>
  </select>
  {/* disabled: isTitleEmpty */}
  <Button type="submit" variant="primary">Додати</Button>
</form>
```

**2.2. `src/components/EditTaskForm.tsx`:**
1. Імпортуй `Input` з `'./ui/Input'`, а в імпорт з `'react'` додай `useId`.
2. Створи константу `priorityId` через `useId()`.
3. Блок `<div className="field">` з підписом «Назва» і полем заміни на `Input`: `label` — «Назва», `value` — `title`, `onChange` — `setTitle`. Без `hideLabel` і `className`.
4. У блоці пріоритету: `<label>` `htmlFor` — `priorityId`; `<select>` `id` — `priorityId`.

**Верстка полів `EditTaskForm` (готова, заміни нею два блоки `field`; рядок статусу і кнопки без змін):**
```tsx
{/* value: title; onChange: setTitle */}
<Input label="Назва" />

<div className="field">
  {/* htmlFor: priorityId */}
  <label className="field__label">Пріоритет</label>
  {/* id: priorityId; value: priority; onChange: changePriority (як було) */}
  <select className="input">
    <option value="low">Низький</option>
    <option value="medium">Середній</option>
    <option value="high">Високий</option>
  </select>
</div>
```

**Що має вийти в браузері** (модалка редагування, id можуть відрізнятися, головне — пари збігаються):
```html
<div class="field">
  <label class="field__label" for="_r_5_">Назва</label>
  <input type="text" id="_r_5_" class="input" value="Налаштувати Vite">
</div>
<div class="field">
  <label class="field__label" for="_r_6_">Пріоритет</label>
  <select id="_r_6_" class="input">…</select>
</div>
```

**Перевір:**
1. «+ Нова задача (N)»: форма виглядає як учора (поле розтягнуте, select і кнопка праворуч).
2. «Редагувати» будь-яку задачу, клік по **тексту** «Назва»: курсор у полі назви. Клік по «Пріоритет»: фокус на select.
3. DevTools → Elements: у формах і модалках немає `new-task-title`, `edit-task-title` тощо; `for` кожного `label` дорівнює `id` свого поля.
4. Гаряча клавіша N досі не спрацьовує, коли друкуєш у полі назви (перевірка `instanceof HTMLInputElement` з Дня 5 бачить справжній `<input>` всередині `Input`).

### Крок 3. `Modal`: портал і `useId` для заголовка
**Загальна задача:** модалка має рендеритися не всередині `#root`, а прямо в `document.body`, поверх усього (теорія 6). А `id` заголовка, на який посилається `aria-labelledby`, має бути унікальним (зараз обидві модалки використовують однаковий `modal-title`).

Де працюємо: `src/components/ui/Modal.tsx`.

1. **Імпорти:** додай `import { createPortal } from 'react-dom'`; у імпорт з `'react'` додай `useId` (типи `ReactNode`, `MouseEvent` лишаються з `type`).
2. **Id заголовка:** у компоненті створи константу `titleId` через `useId()`. У `<h2>` `id` — `titleId`; у вікні `.modal` `aria-labelledby` — `titleId`.
3. **Портал:** `return` тепер повертає не JSX напряму, а результат `createPortal(…)` з двома аргументами:
   - перший — **увесь** поточний JSX модалки (від `<div className="modal-backdrop">` до його закривального тегу);
   - другий — `document.body`.

**Перевір:**
1. Відкрий будь-яку модалку. DevTools → Elements: `<div class="modal-backdrop">` — **прямий нащадок `<body>`**, після `<div id="root">`, а не всередині `main`.
2. React DevTools → Components: `Modal` досі всередині `App` на тому самому місці.
3. Модалка виглядає і працює як раніше: «×», клік по фону, «Зберегти», навігація «← Попередня» / «Наступна →».
4. `aria-labelledby` вікна дорівнює `id` заголовка.

### Крок 4. `Modal`: фокус при відкритті й закритті, Escape
**Загальна задача:** коли модалка з'являється, вона запам'ятовує, який елемент сторінки був у фокусі (кнопку «Редагувати» чи «+ Нова задача»), і переводить фокус на саме вікно. Коли модалка зникає (будь-яким способом), фокус повертається на запам'ятований елемент. Escape закриває модалку (теорія 7).

Де працюємо: `src/components/ui/Modal.tsx`.

**4.1. Функція `focusDialog` поза компонентом.** Місце: **над** `export function Modal`, після `interface ModalProps`. Вона стоїть поза компонентом, бо не читає ні props, ні стан, і так буде **стабільною**: React викличе її лише при появі вікна в DOM і при його зникненні, а не на кожному ре-рендері (теорія 4.4).
1. Оголоси звичайну функцію `focusDialog` з одним параметром `node` типу `HTMLDivElement | null` (теорія 4.3, чому `| null`).
2. Першим рядком збережи в константу `previouslyFocused` значення `document.activeElement`.
3. Виклич `focus()` у `node`, з урахуванням, що він може бути `null` (`?.`, без `!`).
4. Поверни **функцію очищення** (стрілкову, без параметрів). Усередині: якщо `previouslyFocused` є `HTMLElement` (перевірка через `instanceof`), виклич у нього `focus` з об'єктом опцій `{ preventScroll: true }` (теорія 7.3, навіщо).

**4.2. Escape.** Усередині компонента `Modal`, поруч з наявною функцією `close`:
1. До імпорту типів з `'react'` додай `KeyboardEvent` (`type KeyboardEvent`). У цьому файлі це React-тип події, а не глобальний DOM-тип.
2. Створи функцію `handleKeyDown` з параметром `e` типу `KeyboardEvent<HTMLDivElement>`.
3. Усередині: якщо `e.key` дорівнює `'Escape'`, виклич `onClose()`.

**4.3. Атрибути вікна.** На `<div className="modal" …>` додай:
- `ref` — `focusDialog` (саму функцію, **без** виклику і без стрілки навколо);
- `tabIndex` — `{-1}` (щоб `div` можна було сфокусувати програмно, але Tab на нього не потрапляв);
- `onKeyDown` — `handleKeyDown`.

**Верстка `Modal` (готова; весь цей JSX — перший аргумент `createPortal`, другий — `document.body`):**
```tsx
<div className="modal-backdrop">
  {/* onClick на фоні: close (як було) */}
  {/* ref: focusDialog; aria-labelledby: titleId; onKeyDown: handleKeyDown */}
  <div className="modal" role="dialog" aria-modal="true" tabIndex={-1}>
    <div className="modal__header">
      {/* id: titleId */}
      <h2 className="modal__title">{/* title */}</h2>
      {/* onClick: onClose */}
      <button type="button" className="modal__close" aria-label="Закрити">
        ×
      </button>
    </div>
    <div className="modal__body">{/* children */}</div>
    {/* показувати тільки якщо footer передано (як було) */}
    <div className="modal__footer">{/* footer */}</div>
  </div>
</div>
```

**Перевір (тільки клавіатура, мишку не чіпай після першого кліку):**
| Дія | Результат |
|---|---|
| клік «Редагувати» в задачі 2, далі Tab | фокус на «×» усередині модалки (не на елементах під фоном) |
| ще кілька Tab | поле назви → select → «Скасувати» → «Зберегти» → кнопки футера |
| Escape | модалка закрилась, фокус (рамка) на кнопці «Редагувати» **задачі 2** |
| Enter на ній (вона у фокусі): модалка знову відкрита; Tab двічі до поля назви, допиши « 2», Enter | збережено, модалка закрилась, фокус знову на «Редагувати» задачі 2 |
| відкрити редагування, «Наступна →» двічі, Escape | фокус на «Редагувати» тієї задачі, з якої **відкривав** (модалка не перемонтовувалась) |
| клік «+ Нова задача (N)», Escape | фокус на «+ Нова задача (N)» |
| відкрити модалку, клік по фону | фокус повертається так само |

### Крок 5. `TaskForm`: метод `focusTitle()` через `useImperativeHandle`
**Загальна задача:** `App` має вміти сказати формі «сфокусуй своє поле назви», не отримуючи доступу ні до самого `<input>`, ні до стану форми. Форма надає батькові об'єкт з одним методом `focusTitle` (теорія 5).

Де працюємо: `src/components/TaskForm.tsx`.

1. **Тип handle.** Над `interface TaskFormProps` оголоси й **експортуй** `interface TaskFormHandle` з одним полем: `focusTitle` — функція без параметрів, що повертає `void`.
2. **Prop `ref`.** У `TaskFormProps` додай необов'язкове поле `ref` типу `Ref<TaskFormHandle>` (`Ref` — тип з `'react'`). У деструктуризації props `TaskForm` додай `ref`.
3. **Імпорти:** у `'react'` додай `useRef` і `useImperativeHandle`.
4. **Внутрішній ref на поле.** У `TaskForm` створи `titleRef` через `useRef` з типом `HTMLInputElement` і початковим значенням `null`.
5. **Передай його в `Input`:** prop `ref` — `titleRef`.
6. **Handle.** Після `titleRef` виклич `useImperativeHandle` з трьома аргументами:
   - перший — prop `ref`;
   - другий — стрілкова функція, що повертає об'єкт з одним методом `focusTitle`, який викликає `focus()` у `titleRef.current` (з `?.`);
   - третій — масив залежностей. Яких — підкаже `react-hooks/exhaustive-deps` (підказка: `titleRef` стабільний).

**Перевір:** `npx tsc -b` і `npm run lint` чисті. У браузері поки нічого не змінилось: метод ще ніхто не викликає.

### Крок 6. `App`: відкрити «Нову задачу» з курсором у полі
**Загальна задача:** кнопка «+ Нова задача (N)» і клавіша N відкривають модалку і **одразу** ставлять курсор у поле назви. Проблема: після `setIsCreateOpen(true)` форми ще немає в DOM (стан — знімок, рендер буде пізніше), тож `taskFormRef.current` дорівнює `null`. `flushSync` змушує React відрендерити модалку **до** наступного рядка (теорія 9).

Де працюємо: `src/App.tsx`.

**6.1. Ref на форму.**
1. Імпорти: у `'react'` додай `useRef`; додай `import { flushSync } from 'react-dom'`; з `'./components/TaskForm'` імпортуй ще й тип `TaskFormHandle` (`import { TaskForm, type TaskFormHandle } from …`).
2. Поруч зі станами створи `taskFormRef` через `useRef` з типом `TaskFormHandle` і початковим значенням `null`.
3. У модалці «Нова задача» передай у `TaskForm` prop `ref` — `taskFormRef`.

**6.2. Функція `openCreate`.** Місце: після `handleReset`, перед ефектами.
1. Оголоси стрілкову функцію `openCreate` без параметрів.
2. Першим рядком тіла встав **готовий коментар** (він вимикає правило `react-dom/no-flush-sync` лише для наступного рядка і пояснює чому, теорія 9.3):
   ```ts
   // eslint-disable-next-line react-dom/no-flush-sync -- форма має бути в DOM до focusTitle()
   ```
3. Наступним рядком виклич `flushSync` зі стрілковою функцією у фігурних дужках, яка викликає `setIsCreateOpen(true)`.
4. Після `flushSync` виклич `focusTitle()` у `taskFormRef.current` (з `?.`).

**6.3. Кнопка.** У кнопки «+ Нова задача (N)» `onClick` — `openCreate` (заміни поточну інлайн-функцію).

**6.4. Гаряча клавіша N: спершу без `preventDefault` (побач баг).**
1. У функції `onHotkey` заміни рядок `setIsCreateOpen(true)` на виклик `openCreate()`.
2. Онови сторінку, клікни по порожньому місці, натисни N.
3. **Що побачиш:** модалка відкрилась, курсор у полі, але в полі вже **надрукована літера** «n» (або «т» в українській розкладці). Чому: обробник `keydown` перевів фокус у поле, і браузер надрукував символ клавіші вже в нього (теорія 7.5).

**6.5. Виправ.** У `onHotkey` безпосередньо **перед** викликом `openCreate()` (тобто після перевірки всіх умов) виклич `e.preventDefault()`. Саме там, а не першим рядком функції: інакше N перестане друкуватися **всюди**, навіть у полях.

**Перевір:**
| Дія | Результат |
|---|---|
| клік «+ Нова задача (N)» | модалка, курсор у полі назви, поле порожнє |
| клік по порожньому місці, N | те саме, поле порожнє |
| українська розкладка, клавіша «Т» | те саме, поле порожнє |
| у полі назви надрукувати «Новий план» | «Н» і «н» друкуються (`preventDefault` спрацьовує лише після всіх перевірок) |
| Escape | модалка закрилась, фокус на кнопці (якщо відкривав кнопкою) |
| `npm run lint` | чисто, `eslint-disable` лише для `react-dom/no-flush-sync` |

### Крок 7. `TaskList`: `scrollToTask(id)` і прокрутка після додавання
**Загальна задача:** після додавання задачі через модалку список плавно прокручується до нової картки. Для цього `TaskList` тримає `Map` «id задачі → DOM-вузол `<li>`», яку заповнюють callback refs (теорія 4.3, приклад «а»), і надає батькові метод `scrollToTask(id)`. `App` після додавання викликає його, а `flushSync` гарантує, що нова картка вже в DOM.

**7.1. `src/components/TaskList.tsx`:**
1. **Тип handle.** Оголоси й **експортуй** `interface TaskListHandle` з одним полем: `scrollToTask` — функція з параметром `id: number`, що повертає `void`.
2. **Prop `ref`.** У `TaskListProps` додай необов'язкове поле `ref` типу `Ref<TaskListHandle>`; додай `ref` у деструктуризацію props.
3. **Імпорти** з `'react'`: `useRef`, `useImperativeHandle`, тип `Ref`.
4. **Map вузлів.** Першим рядком компонента (до раннього `return` з «Задач немає»: хуки не можна викликати після умовного `return`, `rules-of-hooks`) створи `itemsRef` через `useRef`, початкове значення — `new Map<number, HTMLLIElement>()`.
5. **Handle.** Одразу після `itemsRef` виклич `useImperativeHandle`: перший аргумент — `ref`; другий — функція, що повертає об'єкт з методом `scrollToTask(id: number)`. У методі:
   - дістань з `itemsRef.current` вузол за `id` (`get`);
   - виклич у нього (з `?.`, бо задачі може не бути у відфільтрованому списку) `scrollIntoView` з опціями `{ behavior: 'smooth', block: 'center' }`.
   Третій аргумент — масив залежностей, як вимагає лінтер.
6. **Callback ref на `<li>`.** У `map` додай до `<li>` prop `ref` — інлайн-стрілкову функцію з параметром `node`. Усередині:
   - якщо `node` не `null`, запиши його в `itemsRef.current` за ключем `task.id` (`set`);
   - поверни функцію очищення, яка видаляє ключ `task.id` з `itemsRef.current` (`delete`).
   Тут інлайн-функція доречна: повторна реєстрація того самого вузла нічого не змінює (теорія 4.4).

**Верстка `TaskList` (готова, заміни нею другий `return`; ранній `return` з «Задач немає» без змін):**
```tsx
<ul className="task-list">
  {/* <li> для кожної задачі з tasks: key — task.id;
      ref — callback: зареєструвати вузол у itemsRef.current, повернути cleanup з delete */}
  <li>
    {/* TaskCard: task, onToggle, onDelete, onEdit (як було) */}
    <TaskCard />
  </li>
</ul>
```

**7.2. `src/App.tsx`:**
1. З `'./components/TaskList'` імпортуй ще й тип `TaskListHandle`.
2. Поруч з `taskFormRef` створи `taskListRef` через `useRef` з типом `TaskListHandle` і значенням `null`.
3. У `TaskList` передай prop `ref` — `taskListRef`.
4. Перепиши `handleCreate(newTask: NewTask)` по кроках:
   1. Першим рядком створи константу `newId` = `getNextId(tasks)`. Тут можна брати `tasks` зі знімка (а не з функції-оновлювача), бо до цього рядка в обробнику не було жодного `setTasks`, і `addTask` усередині порахує той самий id. У `handleAddDemo` так робити не можна (День 2).
   2. Наступним рядком **готовий коментар**:
      ```ts
      // eslint-disable-next-line react-dom/no-flush-sync -- нова задача має бути в DOM до прокрутки
      ```
   3. `flushSync` зі стрілковою функцією у фігурних дужках, усередині два виклики: `addTask(newTask)` і `setIsCreateOpen(false)`.
   4. Після `flushSync`: виклич `scrollToTask(newId)` у `taskListRef.current` (з `?.`).

**Перевір:**
1. Натисни «Додати 3 демо-задачі» 2–3 рази, щоб список став довшим за екран. Прокрути сторінку на самий **верх**.
2. Клік «+ Нова задача (N)», введи «Перевірити прокрутку», Enter.
3. Модалка закрилась, сторінка **плавно** проїхала вниз, і картка «Перевірити прокрутку» по центру екрана.
4. Те саме клавішею N з верху сторінки: прокрутка є.
5. Фільтр «Виконані», додай задачу «Невидима задача»: модалка закрилась, прокрутки немає, помилок у консолі немає (нової картки немає у списку, `get` повертає `undefined`).
6. «Додати» з блоку шаблонів і «Додати 3 демо-задачі» **не** прокручують (вони не йдуть через `handleCreate`): так і має бути.

### Крок 8. Експеримент: ref проти стану (тимчасовий код)
**Загальна задача:** на практиці побачити, чим ref відрізняється від стану і від звичайної змінної, на лічильнику натискань N (теорія 1). Після експерименту **весь код кроку прибрати**.

Де працюємо: `src/App.tsx`, функція `onHotkey`.

1. **Ref.** Поруч з іншими refs створи `hotkeyCountRef` через `useRef(0)`. У `onHotkey` після `e.preventDefault()` збільш `hotkeyCountRef.current` на 1 і виведи його в консоль: `console.log('N натиснуто:', hotkeyCountRef.current)`.
   - Натисни N тричі (закриваючи модалку Escape): у консолі 1, 2, 3.
   - React DevTools → «Highlight updates when components render»: збільшення лічильника саме по собі ре-рендер не викликає (підсвічування дає лише відкриття модалки).
2. **Ref у JSX.** Тимчасово додай під `Header` рядок `<p>Натискань N: {hotkeyCountRef.current}</p>`.
   - `npm run lint`: помилка `react-hooks/refs` («Cannot access refs during render»). Запиши її текст.
   - Прибери цей `<p>`.
3. **Звичайна змінна.** Заміни `hotkeyCountRef` на `let hotkeyCount = 0` у тілі `App` (і `hotkeyCount += 1` в `onHotkey`). Натисни N тричі: що в консолі і чому (теорія 1.4, пастка 3)?
4. **Прибери все з кроку 8:** змінну/ref, інкремент, `console.log`. Відповіді знадобляться в питанні 1.

### Крок 9. Перевірка
`npm run dev`, свіжа сторінка.
1. **Нічого не зламалось:** CRUD, фільтри, «Додати 3 демо-задачі» (рівно 3), редагування з навігацією і кнопкою статусу, шаблони, `localStorage`, «Скинути до початкових».
2. **Клавіатурний сценарій без миші** (після F5 один раз клікни по порожньому місці сторінки):
   | Дія | Результат |
   |---|---|
   | N | модалка, курсор у полі |
   | надрукувати «Клавіатурна задача», Tab (на select), стрілка вниз (пріоритет «Високий»), Tab (на «Додати»), Enter | задача додана з пріоритетом high, модалка закрилась, список прокрутився до неї |
   | Tab кілька разів до «Редагувати» нової задачі, Enter | модалка редагування, фокус у вікні |
   | Tab двічі до поля назви, дописати « 2», Enter | збережено, фокус на «Редагувати» цієї задачі |
   | Enter, Escape | модалка закрилась, фокус там само |
3. **DOM:** модалки — прямі нащадки `body`; у формах немає захардкоджених `id`.
4. **Нічого тимчасового:** немає коду кроку 8.
5. **Інструменти:** `npx tsc -b` і `npm run lint` без помилок і попереджень; панель Problems порожня; у консолі браузера немає помилок і попереджень.

## Готово, коли
Модалкою можна повністю керувати з клавіатури (відкрити, працювати всередині, закрити Escape, повернутися на «відкривачку»), і ти можеш пояснити, коли ref доречний, а коли потрібен стан.

## Критерії для перевірки коду
- `npx tsc -b` і `npm run lint` без помилок і попереджень. Рівно два `eslint-disable-next-line`, обидва для `react-dom/no-flush-sync`, обидва з поясненням після `--`; жодних інших `eslint-disable`.
- Немає `forwardRef`; `ref` приймається як звичайний prop з типом `Ref<…>` (`Input`, `TaskForm`, `TaskList`).
- Немає захардкоджених `id` у `Input`, `TaskForm`, `EditTaskForm`, `Modal`; усі пари `label`/поле і `aria-labelledby` через `useId`. `TitleField` видалено.
- `Modal` рендериться через `createPortal(…, document.body)`.
- `focusDialog` оголошена **поза** компонентом (стабільна), запам'ятовує `document.activeElement`, повертає cleanup з поверненням фокусу (`instanceof HTMLElement`, `preventScroll: true`). Вікно має `tabIndex={-1}`.
- Escape обробляється через `onKeyDown` на вікні з `e.key === 'Escape'`, без нового ефекту і без слухача `window`.
- `useImperativeHandle` віддає лише методи (`focusTitle`, `scrollToTask`), а не DOM-вузли; типи handle експортуються з файлів компонентів через `interface`.
- `useImperativeHandle` у `TaskList` викликано до раннього `return` (`rules-of-hooks`).
- Callback ref на `<li>` повертає cleanup з `delete`; немає `!` і `as`.
- `flushSync` лише в обробниках (`openCreate`, `handleCreate`), імперативні дії (`focusTitle`, `scrollToTask`) **після** нього, а не всередині.
- `e.preventDefault()` у `onHotkey` викликається лише після всіх перевірок.
- Refs не читаються і не змінюються під час рендеру (`react-hooks/refs`); стан не використовується для значень, які не рендеряться; модалка, як і раніше, відкривається через стан `isCreateOpen`, а не через імперативний `open()`.
- Без `any`, `!`, `as`; типи через `import type` / `type` в імпорті; props і handle через `interface`; інлайн-обробники з фігурними дужками.

## Питання
**Блок А (по теорії, відповідай письмово разом з результатами кроку 8):**
1. Чим `useRef` відрізняється від `useState` і від `let` у тілі компонента та змінної модуля? Що ти побачив у кроці 8 у кожному з трьох варіантів, і що сказав лінтер про `{hotkeyCountRef.current}` у JSX? Чому ref не можна читати під час рендеру? Де зберігати id таймера, а де текст поля пошуку?
2. Коли React записує DOM-вузол у `ref.current` і коли повертає `null`? Чому в тілі компонента не можна викликати `inputRef.current?.focus()`, і чому `?.`, а не `!`? Що в React замість Vue-шного `this.$refs.title.focus()` у `$nextTick`?
3. Що змінилось у React 19 щодо `ref` для власних компонентів, і як це було з `forwardRef`? Що дає `useImperativeHandle` порівняно з передачею `ref` прямо на `<input>`? Чому відкривати модалку через `modalRef.current.open()` — погана ідея, а `focusTitle()` — нормальна?
4. Що таке callback ref і коли він потрібен замість `useRef` (два випадки)? Що повертає callback ref у React 19 і коли React викликає цю функцію? Чому `focusDialog` оголошена поза компонентом, а callback ref на `<li>` у `TaskList` може бути інлайн-функцією?
5. Яку проблему розв'язує `createPortal`? Куди спливають події React з порталу: по дереву DOM чи по дереву React? Опиши, що робить твоя модалка для користувача клавіатури (три речі), і навіщо `tabIndex={-1}`, `preventScroll: true` і `e.preventDefault()` у гарячій клавіші N.
6. Навіщо `useId`, якщо можна написати `id="edit-task-title"`? Чому не можна генерувати id через `Math.random()` у тілі компонента? Що робить `flushSync`, чому без нього `taskFormRef.current` дорівнює `null` в `openCreate`, і чому ESLint забороняє `flushSync` за замовчуванням?

**Блок Б (подумати; відповіді на Дні 7):**
7. У `App` зараз живе логіка, яку хочеться перевикористати: читання/запис `localStorage` (з Дня 5) і підписка на гарячу клавішу через `window` + `useEffectEvent`. У Vue 2 ти виніс би її в mixin. Як у React винести таку логіку в окрему функцію `useHotkey('KeyN', handler)` чи `useLocalStorage('taskflow:tasks', initial)`? Якщо два різні компоненти викличуть `useLocalStorage` з тим самим ключем, чи матимуть вони **спільний** стан? *(День 7: custom hooks ділять логіку, а не стан)*
8. Зміни задач розкидані по `App`: `addTask`, `handleToggle`, `handleDelete`, `handleSaveTask`, `handleReset`, і кожна по-своєму викликає `setTasks`. У Vuex усі зміни стану зібрані в `mutations`. Як у React зібрати всі зміни `tasks` в **одну** чисту функцію, і як описати в TypeScript можливі дії так, щоб `{ type: 'toggle' }` без `id` не скомпілювався? *(День 7: `useReducer`, actions як discriminated union)*
