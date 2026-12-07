# День 3. Завдання: розбиваємо App на компоненти і редагуємо задачу в модалці

Проєкт: `taskflow/`. Дані досі в пам'яті (`mockTasks`).

## Загальне завдання

**Що видно на сторінці.** Майже те саме, що після Дня 2: шапка, форма додавання, панель фільтрів з кнопкою демо-задач, список карток. Нове:
- у кожній картці між міткою пріоритету і «Видалити» з'являється кнопка **«Редагувати»**;
- клік по ній відкриває **модальне вікно** «Редагування задачі #3» поверх затемненої сторінки. У вікні форма з полями «Назва» і «Пріоритет» та кнопками «Скасувати» і «Зберегти». Внизу вікна (у підвалі) кнопки **«← Попередня»** і **«Наступна →»**, щоб перейти до сусідньої задачі списку, не закриваючи вікна;
- при переході до іншої задачі форма **скидається** і показує дані нової задачі, навіть якщо в полі вже був набраний текст. Робиться це через `key={...id}`, без жодного `useEffect`;
- «Зберегти» змінює задачу в списку і закриває вікно; «Скасувати», «×» у шапці вікна і клік по затемненому фону закривають вікно без змін.

**Що робимо в коді.** Розбиваємо «розпухлий» `App` на компоненти і вирішуємо, де живе кожен шматок стану:
| Компонент | Файл | Що робить | Свій стан |
|---|---|---|---|
| `Button` | `components/ui/Button.tsx` | універсальна кнопка з варіантами `default / primary / danger` і розмірами `md / sm` | немає |
| `Card` | `components/ui/Card.tsx` | та сама картка з Дня 1, лише переїжджає в `ui/` | немає |
| `Modal` | `components/ui/Modal.tsx` | модальне вікно: заголовок, вміст (`children`), необов'язковий підвал (`footer`) | немає |
| `TaskForm` | `components/TaskForm.tsx` | форма додавання задачі, винесена з `App` | `title`, `priority` (поля форми) |
| `TaskFilters` | `components/TaskFilters.tsx` | три кнопки фільтра, **керований** компонент (`value` + `onChange`) | немає |
| `EditTaskForm` | `components/EditTaskForm.tsx` | форма редагування задачі в модалці | `title`, `priority` (чернетка), ініціалізуються з `task` |
| `TaskCard` | `components/TaskCard.tsx` | картка задачі (роль `TaskItem` з плану курсу), + кнопка «Редагувати» | немає |
| `TaskList` | `components/TaskList.tsx` | список, передає ще й `onEdit` | немає |
| `App` | `App.tsx` | власник списку задач, фільтра і задачі, що редагується | `tasks`, `filter`, `editingTask` |

**Як компоненти вкладені:**
```
App                              стан: tasks, filter, editingTask
├── Header
├── TaskForm                     props: onAdd                       стан: title, priority
├── <div> панель (розмітка App)
│   ├── TaskFilters              props: value, onChange
│   │   └── Button (×3)
│   └── Button                   «Додати 3 демо-задачі»
├── TaskList                     props: tasks, onToggle, onDelete, onEdit
│   └── TaskCard (×N)            props: task, onToggle, onDelete, onEdit
│       └── Card
│           └── Button (×2)      «Редагувати», «Видалити»
└── Modal (тільки якщо editingTask не null)   props: title, footer, onClose, children
    ├── EditTaskForm             key = id задачі; props: task, onSave, onCancel   стан: title, priority
    └── footer: Button (×2)      «← Попередня», «Наступна →»
```

**Куди йдуть дані.**
- `tasks` живе в `App`, бо його читає `TaskList`, а змінюють `TaskForm`, `TaskCard` і `EditTaskForm` (теорія 1.2: найближчий спільний батько).
- `title` і `priority` форми додавання **опускаються** в `TaskForm`: вони потрібні лише формі, а `App` отримує готову задачу через `onAdd` (теорія 1.3).
- `filter` лишається в `App`, бо від нього залежить `visibleTasks`. Тому `TaskFilters` **керований**: показує `value` і просить змінити через `onChange` (теорія 4).
- Чернетка редагування живе в `EditTaskForm` і ініціалізується з `task` лише один раз. Щоб вона оновилась при переході до іншої задачі, форму **скидаємо через `key`** (теорія 4.4, 5.3).
- `editingTask` сьогодні зберігає **копію об'єкта** задачі. Це свідоме спрощення: на Дні 4 ти заміниш його на `editingTaskId` і побачиш чому.

**Порядок роботи.** Кроки 1–2 готують `ui/`. Кроки 3–4 виносять форму і фільтри з `App` (після кожного сторінка працює як раніше). Крок 5 додає кнопку «Редагувати». Кроки 6–8 будують модалку і редагування. Крок 10 — перевірка й експеримент з `key`.

**Стилі вже готові.** Створено `ui/Modal.css`, `TaskForm.css`, `TaskFilters.css`, `EditTaskForm.css`; `App.css` скорочено (у ньому лишилась тільки `.app-toolbar`). `Button` окремого CSS не має: класи `.btn`, `.btn--primary`, `.btn--danger`, `.btn--sm` уже є в `styles/global.css`. Поля форми редагування використовують `.field`, `.field__label`, `.input` з `global.css`. У кожному кроці є блок «Верстка». Твоя частина: типи props, стан, обробники, умови, складання класів.

> Поки ти не виконав крок 3, форма додавання буде без стилів: її CSS переїхав з `App.css` у `TaskForm.css`. Це нормально.

## Структура файлів (усе в `taskflow/src/`)
```
src/
├── main.tsx                              (є)
├── App.tsx                               (ти, змінюєш) стан tasks / filter / editingTask, модалка
├── App.css                               (оновлено) лишилась тільки .app-toolbar
├── styles/
│   └── global.css                        (є, без змін) .btn, .btn--*, .field, .input
├── types/
│   └── task.ts                           (є, без змін)
├── utils/
│   └── task.ts                           (є, без змін)
├── data/
│   ├── mockTasks.ts                      (є)
│   └── demoTasks.ts                      (є)
└── components/
    ├── ui/                               НОВА папка: універсальні компоненти без бізнес-логіки
    │   ├── Button.tsx                    (ти) новий
    │   ├── Card.tsx    + Card.css        (ти переносиш з components/)
    │   └── Modal.tsx   + Modal.css       (TSX ти, CSS створено)
    ├── Header.tsx      + Header.css      (є, без змін)
    ├── TaskForm.tsx    + TaskForm.css    (TSX ти, CSS створено)
    ├── TaskFilters.tsx + TaskFilters.css (TSX ти, CSS створено)
    ├── EditTaskForm.tsx + EditTaskForm.css (TSX ти, CSS створено)
    ├── TaskCard.tsx    + TaskCard.css    (TSX ти змінюєш)
    └── TaskList.tsx    + TaskList.css    (TSX ти змінюєш)
```

### Чому саме така структура (нове)
| Папка / файл | Що там лежить | Чому тут |
|---|---|---|
| `components/ui/` | `Button`, `Card`, `Modal`: компоненти, які **нічого не знають про задачі**. Вони приймають текст, варіант, `children`, обробник | Їх можна взяти в будь-який інший проєкт без змін. Бізнес-компоненти (`TaskCard`, `TaskForm`) лежать рівнем вище і **використовують** `ui/`, але не навпаки. На Дні 11 shadcn/ui покладе свої `button.tsx`, `dialog.tsx`, `card.tsx` саме в `src/components/ui/`, і заміна буде природною. У Vue 2 це аналог папки `components/base/` (`BaseButton.vue`, `BaseModal.vue`) з офіційного style guide. |
| `Card` переїжджає в `ui/` | | `Card` — така сама «рамка без змісту», як `Modal`. Тримати її поруч із `TaskCard` означало б змішувати два рівні. |
| `TaskForm.tsx`, `TaskFilters.tsx`, `EditTaskForm.tsx` у `components/` | Бізнес-компоненти задач | Вони знають про `Task`, `NewTask`, `TaskFilter`. Поки їх небагато, лежать у `components/`; на Дні 21 переїдуть у `features/tasks/`. |
| CSS форми й фільтрів переїхав з `App.css` | `TaskForm.css`, `TaskFilters.css` | Колокація з Дня 1: розмітка переїхала в компонент, і стилі переїхали за нею. В `App.css` лишилось лише те, що досі рендерить `App` (панель). |
| `Button` без CSS-файлу | | Стилі кнопок глобальні з Дня 1 (`.btn` у `global.css`): ними користуються й інші місця. `Button` лише збирає правильні класи. |

## Кроки

### Крок 1. Перенести `Card` у `components/ui/`
**Загальна задача:** підготувати папку для універсальних компонентів і перенести туди `Card`. На сторінці нічого не змінюється.

1. Створи папку `src/components/ui/`.
2. Перенеси в неї `Card.tsx` і `Card.css` (у VS Code перетягни обидва файли в провіднику: він запропонує оновити імпорти, погодься).
3. У `TaskCard.tsx` імпорт має стати `import { Card } from './ui/Card'`. Імпорт `'./Card.css'` усередині `Card.tsx` лишається без змін, бо CSS лежить поруч.

**Перевір:** сторінка виглядає як раніше, `npx tsc -b` без помилок.

### Крок 2. `Button` у `src/components/ui/Button.tsx`
**Загальна задача:** одна кнопка замість п'яти копій `<button className="btn ...">`. Вона сама складає класи з варіанта й розміру і за замовчуванням має `type="button"`, щоб випадково не відправити форму.

1. Опиши два типи (не експортуй, вони потрібні лише тут; union через `type`):
   - `ButtonVariant` — `'default' | 'primary' | 'danger'`;
   - `ButtonSize` — `'md' | 'sm'`.
2. `interface ButtonProps`:
   | Prop | Тип | Обов'язковий | За замовчуванням | Куди йде |
   |---|---|---|---|---|
   | `children` | `ReactNode` | так | | вміст кнопки |
   | `variant` | `ButtonVariant` | ні | `'default'` | клас |
   | `size` | `ButtonSize` | ні | `'md'` | клас |
   | `type` | `'button' \| 'submit'` | ні | `'button'` | атрибут `type` |
   | `disabled` | `boolean` | ні | `false` | атрибут `disabled` |
   | `onClick` | `() => void` | ні | | атрибут `onClick` |
   | `ariaLabel` | `string` | ні | | атрибут `aria-label` |
   | `pressed` | `boolean` | ні | | атрибут `aria-pressed` |

   Значення за замовчуванням задай у деструктуризації (теорія 6.2). `ReactNode` імпортуй через `import type`.
3. **Класи** (теорія 6.2, без `undefined` і `false` у рядку):
   - завжди `btn`;
   - `variant` = `'primary'` → додати `btn--primary`; `'danger'` → додати `btn--danger`; `'default'` → нічого;
   - `size` = `'sm'` → додати `btn--sm`; `'md'` → нічого.
4. `ariaLabel` і `pressed` передай в `aria-label` і `aria-pressed` як є: якщо їх не передали, React не напише атрибут (теорія 6.3).

**Верстка (готова, встав у `return`):**
```tsx
{/* type, disabled, onClick, aria-label (з ariaLabel), aria-pressed (з pressed); className складається з variant і size */}
<button className="btn">
  {/* children */}
</button>
```

**Що має вийти в браузері:**
| JSX | HTML |
|---|---|
| `<Button>Всі</Button>` | `<button type="button" class="btn">Всі</button>` |
| `<Button variant="primary" pressed>Активні</Button>` | `<button type="button" class="btn btn--primary" aria-pressed="true">Активні</button>` |
| `<Button type="submit" variant="primary" disabled>Додати</Button>` | `<button type="submit" class="btn btn--primary" disabled="">Додати</button>` |
| `<Button variant="danger" size="sm" ariaLabel="Видалити задачу: Х">Видалити</Button>` | `<button type="button" class="btn btn--danger btn--sm" aria-label="Видалити задачу: Х">Видалити</button>` |

### Крок 3. `TaskForm`: форма додавання як окремий компонент
**Загальна задача:** перенести форму додавання з `App` у власний компонент. Поля форми (`title`, `priority`) переїжджають разом з нею, бо більше нікому не потрібні. Коли користувач відправляє форму, `TaskForm` викликає `onAdd` з готовою `NewTask`, а додає задачу в список, як і раніше, `App`. На сторінці нічого не змінюється.

Файл `src/components/TaskForm.tsx`.
1. Першим рядком підключи стилі: `import './TaskForm.css'`.
2. `interface TaskFormProps` з одним полем: `onAdd` — функція, що приймає `newTask: NewTask` і повертає `void`.
3. **Перенеси з `App` у `TaskForm`:** стани `title` і `priority`, константу `isTitleEmpty`, обробник `handleSubmit`, обробник select (`changePriority`). Їхня логіка та сама, що на Дні 2, з однією зміною: замість `addTask(...)` обробник відправки викликає `onAdd(...)` з тим самим об'єктом `{ назва після trim(), priority }`.
4. Кнопку «Додати» заміни на `Button` (`type="submit"`, `variant="primary"`, `disabled` — `isTitleEmpty`).

**Верстка (готова, встав у `return`):**
```tsx
{/* onSubmit: handleSubmit */}
<form className="task-form">
  <label className="visually-hidden" htmlFor="new-task-title">Назва задачі</label>
  {/* value: title; onChange: записати текст у title */}
  <input id="new-task-title" type="text" className="input task-form__title" placeholder="Нова задача…" />

  <label className="visually-hidden" htmlFor="new-task-priority">Пріоритет</label>
  {/* value: priority; onChange: записати в priority, якщо isPriority повернув true */}
  <select id="new-task-priority" className="input task-form__priority">
    <option value="low">Низький</option>
    <option value="medium">Середній</option>
    <option value="high">Високий</option>
  </select>

  {/* disabled: isTitleEmpty */}
  <Button type="submit" variant="primary">Додати</Button>
</form>
```

**Зміни в `App.tsx`:**
1. Прибери стани `title`, `priority`, константу `isTitleEmpty`, `handleSubmit`, `changePriority` і весь `<form>`.
2. На місці форми рендери `TaskForm`, prop `onAdd` — функція `addTask` (вона лишається в `App` без змін).
3. Прибери імпорти, які стали непотрібними (TS `noUnusedLocals` і ESLint `no-unused-vars` підкажуть).

**Перевір:** додавання працює кнопкою й Enter, поле очищається, select повертається на «Середній»; «Додати 3 демо-задачі» досі додає рівно три задачі.

### Крок 4. `TaskFilters`: керований компонент фільтра
**Загальна задача:** три кнопки «Всі / Активні / Виконані» стають окремим компонентом. Сам він **нічого не пам'ятає**: показує як активну ту кнопку, яку йому передали в `value`, а при кліку викликає `onChange` з новим значенням. Стан `filter` лишається в `App`, бо від нього залежить список (теорія 4.1, 4.3).

Файл `src/components/TaskFilters.tsx`.
1. Першим рядком: `import './TaskFilters.css'`.
2. `interface TaskFiltersProps`:
   - `value` — `TaskFilter` (поточний фільтр);
   - `onChange` — функція, що приймає `value: TaskFilter` і повертає `void`.
3. Перенеси з `App.tsx` у цей файл константу з варіантами фільтра (`SORT_OPTION`): вона потрібна лише тут. Перейменувати на `FILTER_OPTIONS` можна, але не обов'язково.
4. Для кожного варіанта рендери `Button`:
   - `key` — значення варіанта (`'all'`, `'active'`, `'done'`);
   - текст — підпис варіанта;
   - якщо значення варіанта дорівнює `value`: `variant="primary"` і `pressed` = `true`; інакше `variant="default"` і `pressed` = `false`;
   - `onClick` — виклик `onChange` зі значенням цього варіанта.

**Верстка (готова, встав у `return`):**
```tsx
<div className="task-filters" role="group" aria-label="Фільтр задач">
  {/* для кожного варіанта фільтра: <Button key=... variant=... pressed=... onClick=...>{підпис}</Button> */}
</div>
```

**Що має вийти в браузері**, коли вибрано «Виконані» (як на Дні 2):
```html
<div class="task-filters" role="group" aria-label="Фільтр задач">
  <button type="button" class="btn" aria-pressed="false">Всі</button>
  <button type="button" class="btn" aria-pressed="false">Активні</button>
  <button type="button" class="btn btn--primary" aria-pressed="true">Виконані</button>
</div>
```

**Зміни в `App.tsx`:**
1. Замість `<div className="task-filters">...</div>` рендери `TaskFilters`: `value` — стан `filter`, `onChange` — `setFilter` (сеттер можна передати напряму, теорія 1.4).
2. Кнопку «Додати 3 демо-задачі» заміни на `Button` з `onClick` — `handleAddDemo`.

**Верстка панелі в `App` (готова):**
```tsx
<div className="app-toolbar">
  {/* <TaskFilters ... /> з value і onChange */}

  {/* onClick: handleAddDemo */}
  <Button>Додати 3 демо-задачі</Button>
</div>
```

**Перевір:** фільтри працюють як раніше, активна кнопка синя.

### Крок 5. `TaskCard` і `TaskList`: кнопка «Редагувати»
**Загальна задача:** у кожній картці з'являється кнопка «Редагувати». Картка не відкриває модалку сама: вона викликає `onEdit` і передає туди **свою задачу**. Що з нею робити, вирішує `App` (крок 8). Обидві кнопки картки тепер `Button`.

**`src/components/TaskCard.tsx`:**
1. До `interface TaskCardProps` додай `onEdit` — функцію, що приймає `task: Task` і повертає `void`.
2. Імпортуй `Button` з `./ui/Button`.
3. У `<div>` з класом `task-card__header` тепер **п'ять** елементів по порядку: чекбокс, `<h3>`, мітка пріоритету (усі три без змін), потім:
   - **четвертий (новий):** `Button` з `size="sm"`, текст «Редагувати», `ariaLabel` — «Редагувати задачу: » + назва задачі; при кліку викликає `onEdit` з об'єктом задачі;
   - **п'ятий:** «Видалити» тепер `Button` з `variant="danger"`, `size="sm"`, `ariaLabel` — «Видалити задачу: » + назва; при кліку, як і раніше, `onDelete` з `id`.

**Верстка (готова, заміни нею `<div className="task-card__header">`):**
```tsx
<div className="task-card__header">
  {/* чекбокс, <h3> і <span> пріоритету — без змін з Дня 2 */}

  {/* onClick: виклик onEdit із задачею; ariaLabel: "Редагувати задачу: " + назва */}
  <Button size="sm">Редагувати</Button>
  {/* onClick: виклик onDelete з id; ariaLabel: "Видалити задачу: " + назва */}
  <Button variant="danger" size="sm">Видалити</Button>
</div>
```

**`src/components/TaskList.tsx`:**
1. До `interface TaskListProps` додай `onEdit` того самого типу, що в `TaskCardProps`.
2. Передай `onEdit` у кожен `TaskCard`.

Зверни увагу: `TaskList` отримує вже **три** функції, жодну з яких не використовує сам. Це prop drilling (теорія 3); на Дні 8 приберемо його Context-ом.

Після цього кроку TS підкреслить `<TaskList>` в `App`: бракує `onEdit`. Виправимо в кроці 8.

### Крок 6. `Modal` у `src/components/ui/Modal.tsx`
**Загальна задача:** універсальне модальне вікно: затемнений фон на весь екран, по центру вікно із заголовком, хрестиком «×», вмістом і необов'язковим підвалом. Модалка не знає, що в ній лежить, і не вирішує, коли їй показуватись: її рендерить батько за умовою, а закривається вона, викликаючи `onClose` (теорія 6.4).

1. Першим рядком: `import './Modal.css'`.
2. `interface ModalProps`:
   | Prop | Тип | Обов'язковий | Що це |
   |---|---|---|---|
   | `title` | `string` | так | текст заголовка вікна |
   | `children` | `ReactNode` | так | вміст вікна («default slot») |
   | `footer` | `ReactNode` | ні | вміст підвалу («named slot») |
   | `onClose` | `() => void` | так | що робити, коли вікно просять закрити |
3. **Фон** (`<div>` з класом `modal-backdrop`): при кліку викликає `onClose`, **але тільки якщо клікнули саме по фону**, а не по вікну всередині (теорія 6.4). Обери один спосіб:
   - **а)** на фоні умова `e.target === e.currentTarget` (аналог Vue `@click.self`);
   - **б)** на фоні `onClose` без умови, а на вікні (`<div>` з класом `modal`) `onClick`, який викликає `e.stopPropagation()`.
4. **Хрестик** (`<button>` з класом `modal__close`): при кліку викликає `onClose`. Це звичайний `<button>`, а не `Button`: у нього свій вигляд.
5. **Підвал** (`<div>` з класом `modal__footer`) показуй **тільки якщо `footer` передано** (`footer !== undefined`, теорія 2.2c).
6. `id="modal-title"` пишемо руками, на Дні 6 замінимо на `useId`. Портал, `Escape` і фокус — теж День 6.

**Верстка (готова, встав у `return`):**
```tsx
{/* onClick: onClose, тільки якщо клік саме по фону */}
<div className="modal-backdrop">
  <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div className="modal__header">
      <h2 id="modal-title" className="modal__title">{/* title */}</h2>
      {/* onClick: onClose */}
      <button type="button" className="modal__close" aria-label="Закрити">×</button>
    </div>

    <div className="modal__body">{/* children */}</div>

    {/* показувати тільки якщо footer передано */}
    <div className="modal__footer">{/* footer */}</div>
  </div>
</div>
```

### Крок 7. `EditTaskForm` у `src/components/EditTaskForm.tsx`
**Загальна задача:** форма редагування однієї задачі: поле «Назва», select «Пріоритет», кнопки «Скасувати» і «Зберегти». Поля показують **чернетку**: власний стан форми, початкові значення якого беруться з задачі. Поки користувач не натисне «Зберегти», задача в списку не змінюється. «Зберегти» віддає зміни в `App` через `onSave`.

1. Першим рядком: `import './EditTaskForm.css'`.
2. `interface EditTaskFormProps`:
   - `task` — `Task` (задача, яку редагуємо);
   - `onSave` — функція `(id: number, changes: NewTask) => void`;
   - `onCancel` — функція `() => void`.
3. **Стан чернетки:**
   | Стан | Тип | Початкове значення |
   |---|---|---|
   | `title` / `setTitle` | `string` | `task.title` |
   | `priority` / `setPriority` | `Priority` | `task.priority` |

   Пам'ятай: ці значення беруться з `task` **лише на першому рендері** (теорія 4.4). Свідомо не пиши `useEffect`, який «підтягує» нову задачу: скидання зробить `key` у кроці 8.
4. Поля керовані, як у `TaskForm`: `value` + `onChange`; для select знову `isPriority`, без `as`.
5. Константа `isTitleEmpty` (не стан): `true`, якщо `title` після `trim()` порожній. Кнопці «Зберегти» передай `disabled` — `isTitleEmpty`.
6. **Обробник відправки** (тип події `SubmitEvent<HTMLFormElement>`), по порядку:
   1. `preventDefault`;
   2. якщо `isTitleEmpty`, вийти;
   3. викликати `onSave` з `id` задачі і об'єктом `{ title: назва після trim(), priority }`.
7. «Скасувати» при кліку викликає `onCancel`.

**Верстка (готова, встав у `return`):**
```tsx
{/* onSubmit: обробник відправки */}
<form className="edit-task-form">
  <div className="field">
    <label className="field__label" htmlFor="edit-task-title">Назва</label>
    {/* value: title; onChange: записати текст у title */}
    <input id="edit-task-title" type="text" className="input" />
  </div>

  <div className="field">
    <label className="field__label" htmlFor="edit-task-priority">Пріоритет</label>
    {/* value: priority; onChange: записати в priority, якщо isPriority повернув true */}
    <select id="edit-task-priority" className="input">
      <option value="low">Низький</option>
      <option value="medium">Середній</option>
      <option value="high">Високий</option>
    </select>
  </div>

  <div className="edit-task-form__actions">
    {/* onClick: onCancel */}
    <Button>Скасувати</Button>
    {/* disabled: isTitleEmpty */}
    <Button type="submit" variant="primary">Зберегти</Button>
  </div>
</form>
```

### Крок 8. `App`: редагування в модалці і перемикання між задачами
**Загальна задача:** `App` запам'ятовує, яку задачу зараз редагують. Якщо таку задачу вибрано, внизу `App` рендериться `Modal` з `EditTaskForm` усередині і кнопками «← Попередня» / «Наступна →» у підвалі. «Зберегти» оновлює задачу в списку і закриває вікно. Перехід до сусідньої задачі показує в формі дані нової задачі завдяки `key`.

**8.1. Стан.** Створи стан `editingTask` / `setEditingTask` з типом `Task | null` і початковим значенням `null` (`null` — модалка закрита).

**8.2. Відкрити і закрити.**
- `handleEdit(task: Task)` записує `task` в `editingTask`. Передай її в `TaskList` як `onEdit` (або передай `setEditingTask` напряму: тип сумісний, теорія 1.4).
- `handleCloseEdit()` записує `null` в `editingTask`.

**8.3. Зберегти.** `handleSaveTask(id: number, changes: NewTask)`:
1. оновлює в `tasks` задачу з цим `id`: нові `title` і `priority` з `changes`, решта полів (`done`, `assignee`) без змін. Без мутацій, через функцію-оновлювач (як `handleToggle`);
2. закриває модалку.

**8.4. Сусідні задачі.** Перемикаємося між задачами, **які зараз видно** (`visibleTasks`), бо саме їх бачить користувач. Обчисли під час рендеру (звичайні `const`, не стан):
| Константа | Тип | Значення |
|---|---|---|
| `editingIndex` | `number` | позиція задачі з `id` як у `editingTask` у `visibleTasks`; `-1`, якщо `editingTask` = `null` |
| `prevTask` | `Task \| null` | задача перед нею у `visibleTasks`; `null`, якщо вона перша або модалка закрита |
| `nextTask` | `Task \| null` | задача після неї; `null`, якщо вона остання або модалка закрита |

Увага, TS-пастка: у нашому `tsconfig` немає `noUncheckedIndexedAccess`, тому `visibleTasks[i]` TS вважає `Task` **навіть за межами масиву** (насправді там `undefined`). Межі індексу перевіряй сам. І не використовуй `.at(editingIndex - 1)`: для першої задачі це `.at(-1)`, тобто **остання**.

**8.5. Модалка.** Показуй `Modal` **тільки якщо** `editingTask` не `null`. Props:
| Prop | Значення |
|---|---|
| `title` | «Редагування задачі #» + `id` задачі, наприклад `Редагування задачі #3`. ESLint `restrict-template-expressions` не пустить число в шаблонний рядок: перетвори через `String(...)` (теорія 6.2) |
| `onClose` | `handleCloseEdit` |
| `footer` | дві кнопки з верстки нижче |
| `children` | `EditTaskForm` |

`EditTaskForm` отримує:
| Prop | Значення |
|---|---|
| `key` | `id` задачі, що редагується (**головне в цьому дні**: без нього форма не скинеться при перемиканні) |
| `task` | `editingTask` |
| `onSave` | `handleSaveTask` |
| `onCancel` | `handleCloseEdit` |

Кнопки підвалу:
- «← Попередня»: `disabled`, якщо `prevTask` = `null`; при кліку робить `prevTask` задачею, що редагується;
- «Наступна →»: `disabled`, якщо `nextTask` = `null`; при кліку робить `nextTask` задачею, що редагується.

**Верстка модалки (готова, встав останньою всередині `<main>`, після `TaskList`):**
```tsx
{/* показувати тільки якщо editingTask не null */}
{/* title: "Редагування задачі #" + id; onClose: handleCloseEdit; footer: фрагмент нижче */}
<Modal>
  {/* key: id задачі; task: editingTask; onSave: handleSaveTask; onCancel: handleCloseEdit */}
  <EditTaskForm />
</Modal>
```
**Вміст prop `footer` (готовий):**
```tsx
<>
  {/* disabled: prevTask === null; onClick: зробити prevTask задачею, що редагується */}
  <Button size="sm">← Попередня</Button>
  {/* disabled: nextTask === null; onClick: зробити nextTask задачею, що редагується */}
  <Button size="sm">Наступна →</Button>
</>
```

**Що має вийти в браузері** при відкритті задачі 1 (фільтр «Всі»):
```html
<div class="modal-backdrop">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal__header">
      <h2 id="modal-title" class="modal__title">Редагування задачі #1</h2>
      <button type="button" class="modal__close" aria-label="Закрити">×</button>
    </div>
    <div class="modal__body">
      <form class="edit-task-form"> … поле зі значенням «Налаштувати проєкт», select «Високий» … </form>
    </div>
    <div class="modal__footer">
      <button type="button" class="btn btn--sm" disabled="">← Попередня</button>
      <button type="button" class="btn btn--sm">Наступна →</button>
    </div>
  </div>
</div>
```

### Крок 9. Підсумкова верстка `App` (для звірки)
```tsx
<main className="container">
  {/* <Header ... /> як на Дні 1 */}

  {/* <TaskForm ... /> з onAdd */}

  <div className="app-toolbar">
    {/* <TaskFilters ... /> з value і onChange */}
    <Button>Додати 3 демо-задачі</Button>
  </div>

  {/* <TaskList ... /> з visibleTasks, onToggle, onDelete, onEdit */}

  {/* <Modal ...> з <EditTaskForm key=... /> — тільки якщо editingTask не null */}
</main>
```
У `App` більше немає жодного `<form>`, `<input>`, `<select>` чи `<button>`: лише стан, обробники і композиція компонентів.

### Крок 10. Перевірка
`npm run dev`, свіжа сторінка.
1. **Нічого не зламалось.** Додавання (кнопкою і Enter), чекбокси, видалення, фільтри і «Додати 3 демо-задачі» (рівно 3 задачі, `id` 6, 7, 8) працюють як на Дні 2.
2. **Редагування.**
   - Натисни «Редагувати» в задачі 3: вікно «Редагування задачі #3», у полі «Зробити компонент TaskCard», select «Високий».
   - Зміни назву на `Зробити компонент TaskCard з кнопками`, пріоритет «Низький», натисни «Зберегти»: вікно закрилось, картка показує нову назву і мітку LOW, чекбокс і виконавець «Леонід» на місці.
   - Відкрий задачу 4, зітри назву повністю: «Зберегти» сіра. Натисни «Скасувати»: картка без змін.
3. **Закриття.** Відкрий будь-яку задачу. Клік по «×» закриває. Клік по затемненому фону закриває. Клік **усередині** вікна (по заголовку, між полями) **не** закриває.
4. **Перемикання і `key` (головне).**
   - Відкрий задачу 1. «← Попередня» вимкнена.
   - Допиши в поле назви ` ЧЕРНЕТКА` (не зберігай) і натисни «Наступна →»: заголовок «Редагування задачі #2», у полі «Створити тип Task», select «Середній». Чернетка задачі 1 зникла, і задача 1 у списку не змінилась.
   - Дійди до останньої задачі: «Наступна →» вимкнена.
   - Вибери фільтр «Активні» і відкрий першу активну задачу: перемикання ходить лише по активних.
5. **Експеримент «без key».** Тимчасово прибери `key` з `EditTaskForm`. Повтори пункт 4: заголовок став «#2», а в полі досі назва задачі 1 з « ЧЕРНЕТКА». Поясни собі чому (теорія 5.1, правило 1; 4.4). У React DevTools → Components знайди `EditTaskForm` і подивись hooks: стан не змінився. Поверни `key`.
6. **Експеримент «закрили — забули».** Відкрий задачу 2, допиши щось у назву, закрий «×», відкрий задачу 2 знову: у полі знову її початкова назва, чернетки немає. Чому тут `key` не знадобився (теорія 5.1, правило 3; 6.4)?
7. **Експеримент «стан опустився».** Набери текст у формі **додавання**, не відправляй, відкрий і закрий модалку будь-якої задачі: текст у формі додавання на місці. Чому (теорія 1.3, 5.1)?
8. **Перевірки інструментами.** `npx tsc -b` і `npm run lint` без помилок і попереджень; панель Problems (`Ctrl+Shift+M`) порожня; у консолі браузера немає попереджень.

## Готово, коли
Редагування працює, компоненти перевикористовуються (`Button` у формах, фільтрах, картці й модалці; `Modal` не знає про задачі), і ти можеш пояснити, чому форма скидається при переході до іншої задачі і що стане без `key`.

## Критерії для перевірки коду
- `npx tsc -b` і `npm run lint` без помилок і попереджень.
- Структура файлів збігається зі схемою: `Button`, `Card`, `Modal` у `components/ui/` і не імпортують нічого з `types/task`.
- `Button`: значення за замовчуванням у деструктуризації (`variant`, `size`, `type = 'button'`, `disabled`); у класі немає `undefined`/`false`; `aria-label` і `aria-pressed` беруться з props.
- `Modal`: `children` і `footer` типу `ReactNode`; підвал показується тільки якщо `footer !== undefined`; клік по вікну не закриває модалку (`target`/`currentTarget` або `stopPropagation`); у хрестика `type="button"` і `aria-label="Закрити"`.
- Стан на своєму місці: `title`/`priority` форми додавання — у `TaskForm`, а не в `App`; `tasks`, `filter`, `editingTask` — в `App`; `TaskFilters` не має власного стану (керований).
- `TaskForm` і `EditTaskForm` не змінюють список самі, лише викликають `onAdd` / `onSave`; `TaskCard` викликає `onEdit(task)`.
- `EditTaskForm` скидається через `key={id задачі}`; **немає `useEffect`**, який копіює `task` у стан.
- `prevTask`, `nextTask`, `editingIndex`, `visibleTasks`, `isTitleEmpty` — похідні значення, а не стан; індекси перевіряються на межі; немає `.at(-1)`-бага для першої задачі.
- Оновлення задачі при збереженні через функцію-оновлювач і `map` з новим об'єктом, без мутацій.
- Число в шаблонному рядку через `String(...)` (`restrict-template-expressions`); без `as`, `!`, `any`.
- Інлайн-обробники з фігурними дужками (`no-confusing-void-expression`); обробники передаються як функції, а не як виклики.
- Немає «звичок з Vue»: зміни props, копії `tasks` у дочірніх компонентах, `watch`-подібних ефектів.

## Питання
**Блок А (по теорії, відповідай письмово):**
1. Що таке підйом стану? Де має жити стан, яким користуються два компоненти-брати, а де — стан, потрібний лише одному компоненту? Як дитина передає дані батькові, якщо props ідуть лише вниз, і чим це відрізняється від `$emit`?
2. Як у React зробити аналог default slot і named slots з Vue 2? Який тип у `children` і чому необов'язковий «слот» краще перевіряти через `footer !== undefined`, а не `footer && ...`?
3. Чим керований компонент відрізняється від некерованого як API? Як записати в React Vue-шні `v-model` на компоненті і `:open.sync`? Як обрати, яким зробити `TaskFilters`?
4. Компонент має `const [name, setName] = useState(user.name)`. Батько передав іншого `user`. Що буде в `name` і чому? Чому `useEffect(() => { setName(user.name) }, [user])` — поганий розв'язок?
5. До чого React прив'язує стан компонента? Що станеться зі станом у трьох випадках: (а) той самий компонент на тій самій позиції з іншими props; (б) `{isA ? <Counter /> : <p>…</p>}` при перемиканні; (в) `{isA ? <Counter person="A" /> : <Counter person="B" />}`? Як виправити (в)?
6. Що таке prop drilling, чому це проблема і які два способи його зменшити? Де в TaskFlow він уже є?

**Блок Б (подумати; відповіді на Дні 4):**
7. Сьогодні `App` зберігає в `editingTask` **копію об'єкта** задачі. Уяви, що поки модалка відкрита, задача змінюється в `tasks` (наприклад, інша вкладка чи сервер позначили її виконаною). Що покаже модалка і чому? Як інакше зберігати «вибрану задачу», щоб такого не могло статися? *(День 4: Choosing the State Structure)*
8. Якщо всередині `TaskForm` оголосити `function TitleField() { return <input ... /> }` і рендерити `<TitleField />`, інпут втрачатиме фокус після кожної набраної літери. Чому, з огляду на сьогоднішнє правило «стан і DOM прив'язані до типу і позиції компонента»? *(День 4: reconciliation, чому не можна оголошувати компонент усередині компонента)*
