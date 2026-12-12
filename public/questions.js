// Єдине джерело питань анкети.
// Використовується лендінгом (рендер форми), адмінкою (підписи) і сервером (перевірка).
// Якщо змінюєте текст — міняйте `label`/`title`. Значення `v` краще не чіпати:
// вони зберігаються в базі, і адмінка рахує по них позначки «пріоритет» та «ризик».

export const BLOCKS = [
  { id: 'intro', title: 'Знайомство' },
  { id: 'now', title: 'Де ти зараз' },
  { id: 'ready', title: 'Готовність' },
  {
    id: 'style',
    title: 'Стиль спілкування',
    note: 'Тут немає правильних відповідей. Вони допоможуть зібрати чат, де тобі буде комфортно.',
  },
];

export const QUESTIONS = [
  {
    id: 'name_age', block: 'intro', short: "Ім'я та вік", type: 'name_age',
    title: 'Як тебе звати і скільки тобі років?',
  },
  {
    id: 'telegram', block: 'intro', short: 'Telegram', type: 'telegram',
    title: 'Твій нікнейм у Telegram',
    hint: 'Знайдеш у Налаштуваннях → Ім\'я користувача. Без нього ми не зможемо додати тебе в чат.',
  },
  {
    id: 'occupation', block: 'intro', short: 'Зайнятість', type: 'radio',
    title: 'Чим ти зараз займаєшся і який у тебе графік?',
    options: [
      { v: 'fixed', label: 'Робота з фіксованим графіком' },
      { v: 'shift', label: 'Змінний графік' },
      { v: 'freelance', label: 'Фриланс або свій бізнес' },
      { v: 'study', label: 'Навчання' },
      { v: 'parental', label: 'Декрет' },
      { v: 'searching', label: 'Зараз без роботи' },
    ],
  },
  {
    id: 'dissatisfied', block: 'now', short: 'Що не влаштовує', type: 'text',
    title: 'Що найбільше не влаштовує тебе у твоєму житті зараз?',
    hint: 'Пиши чесно і своїми словами. Ці відповіді бачать лише організатори.',
  },
  {
    id: 'control_score', block: 'now', short: 'Контроль життя', type: 'scale', min: 1, max: 10,
    title: 'Наскільки ти зараз контролюєш своє життя?',
    scaleLabels: ['Повний хаос', 'Усе під контролем'],
  },
  {
    id: 'spheres', block: 'now', short: 'Сфери змін', type: 'checkbox', maxChoices: 2,
    title: 'Яка сфера найбільше потребує змін?',
    hint: 'Обери одну або дві.',
    options: [
      { v: 'health', label: "Здоров'я" },
      { v: 'finance', label: 'Фінанси' },
      { v: 'career', label: "Кар'єра" },
      { v: 'relations', label: 'Стосунки' },
      { v: 'family', label: "Сім'я" },
      { v: 'growth', label: 'Особистий розвиток' },
      { v: 'rest', label: 'Відпочинок' },
      { v: 'circle', label: 'Оточення' },
    ],
  },
  {
    id: 'tried_before', block: 'now', short: 'Що вже пробував(ла)', type: 'text',
    title: 'Що ти вже пробував(ла), щоб змінити життя, і чому це не спрацювало?',
  },
  {
    id: 'daily_time', block: 'ready', short: 'Час на день', type: 'radio',
    title: 'Скільки часу на день ти готовий(а) приділяти завданням?',
    options: [
      { v: '15', label: '15 хвилин' },
      { v: '30', label: '30 хвилин' },
      { v: '60', label: '1 година' },
      { v: 'more', label: 'Більше години' },
    ],
  },
  {
    id: 'readiness', block: 'ready', short: 'Готовність', type: 'radio',
    title: 'Чи готовий(а) ти пройти 22 дні без пропусків і щодня звітувати?',
    options: [
      { v: 'full', label: 'Так, на 100%' },
      { v: 'afraid', label: 'Так, але боюся зірватися' },
      { v: 'unsure', label: 'Не впевнений(а)' },
    ],
  },
  {
    id: 'why_now', block: 'ready', short: 'Чому зараз', type: 'text',
    title: 'Чому саме зараз? Яким має бути твоє життя через 22 дні, щоб ти сказав(ла): «це було не дарма»?',
  },
  {
    id: 'chat_role', block: 'style', short: 'Роль у чаті', type: 'radio',
    title: 'Як ти зазвичай поводишся в групових чатах?',
    options: [
      { v: 'initiator', label: 'Пишу першим(ою), запускаю обговорення' },
      { v: 'supporter', label: 'Активно відповідаю й підтримую інших' },
      { v: 'reader', label: 'Читаю, пишу, коли є що сказати' },
      { v: 'silent', label: 'Переважно мовчки читаю' },
    ],
  },
  {
    id: 'support_style', block: 'style', short: 'Що мотивує', type: 'radio',
    title: 'Що допомагає тобі не здатися, коли пропадає мотивація?',
    options: [
      { v: 'push', label: 'Жорсткий «пінок» і прямота' },
      { v: 'calm', label: 'Спокійна підтримка' },
      { v: 'compete', label: 'Змагання з іншими' },
      { v: 'buddy', label: 'Партнер, з яким іду в парі' },
      { v: 'reminder', label: 'Просто нагадування, далі сам(а)' },
    ],
  },
  {
    id: 'energy_peak', block: 'style', short: 'Пік енергії', type: 'radio',
    title: 'Коли в тебе найбільше енергії?',
    options: [
      { v: 'morning', label: 'Зранку, до 9:00' },
      { v: 'day', label: 'Удень' },
      { v: 'evening', label: 'Увечері' },
      { v: 'night', label: 'Пізно вночі' },
    ],
  },
  {
    id: 'setback', block: 'style', short: 'Коли щось не так', type: 'radio',
    title: 'Що ти робиш, коли щось іде не за планом?',
    options: [
      { v: 'analyze', label: 'Аналізую і шукаю рішення' },
      { v: 'recover', label: 'Засмучуюся, але швидко збираюся' },
      { v: 'need_support', label: 'Мені потрібна підтримка, щоб повернутися' },
      { v: 'quit', label: 'Часто кидаю справу' },
    ],
  },
  {
    id: 'comm_style', block: 'style', short: 'Формат спілкування', type: 'radio',
    title: 'Який формат спілкування тобі ближчий?',
    options: [
      { v: 'short', label: 'Коротко й по ділу' },
      { v: 'fun', label: 'Емоції, жарти, меми' },
      { v: 'deep', label: 'Глибокі розмови' },
      { v: 'voice', label: 'Голосові та кружечки' },
    ],
  },
];

export const TEXT_MIN = 10;     // мінімум символів у відкритих відповідях
export const TEXT_MAX = 2000;   // максимум символів у відкритих відповідях
export const TELEGRAM_RE = /^@[A-Za-z0-9_]{5,32}$/;

// Приводить «nick», «@nick», «t.me/nick», «https://t.me/nick» до вигляду «@nick».
export function normalizeTelegram(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^https?:\/\//i, '').replace(/^(www\.)?(t\.me|telegram\.me)\//i, '');
  s = s.replace(/^@+/, '').replace(/\/+$/, '');
  return s ? '@' + s : '';
}
