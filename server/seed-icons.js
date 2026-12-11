const mysql = require('mysql2/promise');
const path = require('path');
const { pathToFileURL } = require('url');

// SVG-іконка для генератора в єдиному стилі з BASE_ICONS_REGISTRY (96x96)
const GENERATOR_ICON_DEF = {
  name: 'generator',
  category: 'generator',
  viewBox: '0 0 96 96',
  width: 96,
  height: 96,
  paths: [
    {
      d: 'M8 0.5H88C92.1421 0.5 95.5 3.85786 95.5 8V88C95.5 92.1421 92.1421 95.5 88 95.5H8C3.85786 95.5 0.5 92.1421 0.5 88V8C0.5 3.85786 3.85786 0.5 8 0.5Z',
      fill: 'white',
      stroke: 'none'
    },
    {
      d: 'M8 0.5H88C92.1421 0.5 95.5 3.85786 95.5 8V88C95.5 92.1421 92.1421 95.5 88 95.5H8C3.85786 95.5 0.5 92.1421 0.5 88V8C0.5 3.85786 3.85786 0.5 8 0.5Z',
      stroke: '#CBD5E1',
      fill: 'none'
    },
    {
      d: 'M32 32V28C32 26.8954 32.8954 26 34 26H50C51.1046 26 52 26.8954 52 28V32',
      stroke: '#2563EB',
      strokeWidth: 2,
      fill: 'none'
    },
    {
      d: 'M62 32V25H66',
      stroke: '#2563EB',
      strokeWidth: 2.2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      fill: 'none'
    },
    {
      d: 'M49 39L43 49H49L46 59L54 48H48L49 39Z',
      fill: '#F4B400',
      stroke: 'none'
    }
  ],
  rects: [
    { x: 24, y: 32, width: 48, height: 34, rx: 4, fill: '#EFF6FF', stroke: '#2563EB', strokeWidth: 2 },
    { x: 28, y: 66, width: 8, height: 4, rx: 1, fill: '#64748B', stroke: 'none' },
    { x: 60, y: 66, width: 8, height: 4, rx: 1, fill: '#64748B', stroke: 'none' },
    { x: 59, y: 38, width: 7, height: 9, rx: 1, fill: '#CBD5E1', stroke: '#2563EB', strokeWidth: 1.5 }
  ],
  circles: [
    { cx: 62.5, cy: 55, r: 3.5, fill: 'white', stroke: '#2563EB', strokeWidth: 1.8 }
  ],
  lines: [
    { x1: 30, y1: 40, x2: 39, y2: 40, stroke: '#2563EB', strokeWidth: 2 },
    { x1: 30, y1: 46, x2: 39, y2: 46, stroke: '#2563EB', strokeWidth: 2 },
    { x1: 30, y1: 52, x2: 39, y2: 52, stroke: '#2563EB', strokeWidth: 2 },
    { x1: 30, y1: 58, x2: 39, y2: 58, stroke: '#2563EB', strokeWidth: 2 }
  ]
};

(async () => {
  try {
    const registryPath = pathToFileURL(
      path.resolve(__dirname, '../client/src/iconsRegistry.js')
    ).href;
    const registryModule = await import(registryPath);

    const BASE_ICONS = registryModule.BASE_ICONS_REGISTRY || {};
    const renderSvg = registryModule.renderIconSvgString;

    // Об'єднуємо базовий реєстр з іконкою генератора
    const fullRegistry = {
      ...BASE_ICONS,
      generator: BASE_ICONS.generator || GENERATOR_ICON_DEF
    };

    const catalog = [
      { id: 1,  type_key: 'solar',       name: 'Solar PV',           category: 'Генерація',           desc: 'Сонячна фотоелектрична панель' },
      { id: 2,  type_key: 'wind',        name: 'Wind Turbine',       category: 'Генерація',           desc: 'Вітрогенераторна установка' },
      { id: 3,  type_key: 'bess',        name: 'BESS',               category: 'Накопичення',         desc: 'Акумуляторна система зберігання енергії' },
      { id: 4,  type_key: 'inverter',    name: 'Inverter',           category: 'Перетворення',        desc: 'Перетворювач постійного струму у змінний' },
      { id: 5,  type_key: 'meter',       name: 'Smart Meter',        category: 'Облік та комутація',  desc: 'Інтелектуальний лічильник електроенергії' },
      { id: 6,  type_key: 'switch',      name: 'Switch / Breaker',   category: 'Облік та комутація',  desc: 'Автоматичний вимикач / перемикач' },
      { id: 7,  type_key: 'panel',       name: 'Distribution Panel', category: 'Облік та комутація',  desc: 'Головний розподільчий щит' },
      { id: 8,  type_key: 'transformer', name: 'Transformer',        category: 'Трансформація',       desc: 'Силовий трансформатор' },
      { id: 9,  type_key: 'grid',        name: 'Power Grid',         category: 'Мережа',              desc: 'Зовнішня електрична мережа' },
      { id: 10, type_key: 'controller',  name: 'Charge Controller',  category: 'Керування та захист', desc: 'MPPT/PWM контролер заряду АКБ' },
      { id: 11, type_key: 'ground',      name: 'Grounding',          category: 'Захист',              desc: 'Контур захисного заземлення' },
      { id: 12, type_key: 'load',        name: 'Electrical Load',    category: 'Споживання',          desc: 'Кінцеве електричне навантаження' },
      { id: 13, type_key: 'generator',   name: 'Generator',          category: 'Генерація',           desc: 'Резервний паливний електрогенератор' }
    ];

    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'twins_db',
      port: 3306
    });

    let syncedCount = 0;

    for (const item of catalog) {
      // Генеруємо повноцінний <svg ...> рядок за допомогою вашої функції
      const svgString = renderSvg
        ? renderSvg(item.type_key, fullRegistry, { size: 96 })
        : null;

      await db.execute(
        `INSERT INTO components (id, user_id, type_key, name, category, icon_key, svg_code, description)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           type_key = VALUES(type_key),
           name = VALUES(name),
           category = VALUES(category),
           icon_key = VALUES(icon_key),
           svg_code = VALUES(svg_code),
           description = VALUES(description)`,
        [item.id, item.type_key, item.name, item.category, item.type_key, svgString, item.desc]
      );

      if (svgString) syncedCount++;
    }

    console.log(`✅ Успішно синхронізовано ${catalog.length} компонентів (SVG завантажено: ${syncedCount}) у twins_db!`);
    await db.end();
  } catch (err) {
    console.error('❌ Помилка під час імпорту іконок:', err);
  }
})();