const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'twins_db',
  port: 3306
});

db.connect((err) => {
  if (err) {
    console.error('❌ Помилка підключення до БД XAMPP:', err.message);
  } else {
    console.log('✅ Успішно підключено до бази даних twins_db у XAMPP!');
    db.query('ALTER TABLE schemes MODIFY user_id INT NULL', () => {});
  }
});

// Відповідність ключів фронтенду до type_key у таблиці components
const KEY_TO_DB_TYPE = {
  solar: 'solar',
  wind: 'wind',
  generator: 'generator',
  bess: 'bess',
  inverter: 'inverter',
  controller: 'controller',
  meter: 'meter',
  switch: 'switch',
  ats: 'switch',
  panel: 'panel',
  transformer: 'transformer',
  grid: 'grid',
  ground: 'ground',
  load: 'load'
};

const CONN_TO_DB_TYPE = {
  plus_line: 'PLUS',
  minus_line: 'MINUS',
  series_line: 'SERIES',
  ac_line: 'PLUS',
  dc_line: 'MINUS'
};

const MAIN_CHAIN_ORDER = [
  'controller',
  'bess',
  'inverter',
  'switch',
  'panel',
  'meter',
  'transformer',
  'grid',
  'load',
  'custom'
];

// Допустимі з'єднання за стандартами силових кіл СЕС/ВЕС та заземлення PE
const ALLOWED_CONNECTION_PAIRS = new Set([
  'solar:solar',
  'wind:wind',
  'generator:generator',
  'bess:bess',
  'solar:controller',
  'solar:inverter',
  'wind:controller',
  'wind:inverter',
  'generator:inverter',
  'generator:switch',
  'generator:panel',
  'generator:load',
  'controller:bess',
  'controller:inverter',
  'controller:load',
  'bess:inverter',
  'bess:load',
  'inverter:meter',
  'inverter:switch',
  'inverter:panel',
  'inverter:transformer',
  'inverter:grid',
  'inverter:load',
  'meter:switch',
  'meter:panel',
  'meter:grid',
  'meter:load',
  'switch:panel',
  'switch:grid',
  'switch:load',
  'panel:transformer',
  'panel:grid',
  'panel:load',
  'transformer:grid',
  'transformer:load',
  'ground:inverter',
  'ground:solar',
  'ground:wind',
  'ground:generator',
  'ground:controller',
  'ground:bess',
  'ground:meter',
  'ground:switch',
  'ground:panel',
  'ground:transformer',
  'ground:grid',
  'ground:load',
  'custom:solar',
  'custom:wind',
  'custom:generator',
  'custom:controller',
  'custom:bess',
  'custom:inverter',
  'custom:panel',
  'custom:meter',
  'custom:switch',
  'custom:transformer',
  'custom:grid',
  'custom:load',
  'custom:ground'
]);

function normalizeLineType(rawType) {
  const val = String(rawType || '').toLowerCase();
  if (val === 'series_line' || val === 'series' || val === 'jumper') {
    return 'series_line';
  }
  if (val === 'minus_line' || val === 'dc_line' || val === 'minus') {
    return 'minus_line';
  }
  return 'plus_line';
}

function getCanonicalType(item) {
  const checkStr = (str) => {
    const s = String(str || '').toLowerCase();
    if (s === 'ats' || s === 'switch') return 'switch';
    if (KEY_TO_DB_TYPE[s]) return KEY_TO_DB_TYPE[s];
    return null;
  };

  if (item.category) {
    const byCat = checkStr(item.category);
    if (byCat) return byCat;
  }
  if (item.originalKey) {
    const byOrig = checkStr(item.originalKey);
    if (byOrig) return byOrig;
  }
  const prefix = String(item.id || '').split('_')[0];
  return checkStr(prefix) || 'custom';
}

function resolveServerEdgeDirection(sourceId, targetId, srcType, tgtType) {
  const isGen = (t) => t === 'solar' || t === 'wind' || t === 'generator';

  if (srcType === tgtType && (isGen(srcType) || srcType === 'bess')) {
    const idxA = parseInt(String(sourceId).split('_').pop(), 10) || 0;
    const idxB = parseInt(String(targetId).split('_').pop(), 10) || 0;
    if (idxA > idxB) {
      return { source: targetId, target: sourceId, sourceHandle: 'right', targetHandle: 'left' };
    }
    return { source: sourceId, target: targetId, sourceHandle: 'right', targetHandle: 'left' };
  }

  if (isGen(srcType) && (tgtType === 'inverter' || tgtType === 'controller')) {
    return { source: sourceId, target: targetId, sourceHandle: 'bottom', targetHandle: 'top' };
  }
  if ((srcType === 'inverter' || srcType === 'controller') && isGen(tgtType)) {
    return { source: targetId, target: sourceId, sourceHandle: 'bottom', targetHandle: 'top' };
  }
  if (tgtType === 'ground') {
    return { source: sourceId, target: targetId, sourceHandle: 'bottom', targetHandle: 'top' };
  }
  if (srcType === 'ground') {
    return { source: targetId, target: sourceId, sourceHandle: 'bottom', targetHandle: 'top' };
  }

  const idxA = MAIN_CHAIN_ORDER.indexOf(srcType);
  const idxB = MAIN_CHAIN_ORDER.indexOf(tgtType);
  if (idxA !== -1 && idxB !== -1 && idxA > idxB) {
    return { source: targetId, target: sourceId, sourceHandle: 'right', targetHandle: 'left' };
  }

  return { source: sourceId, target: targetId, sourceHandle: 'right', targetHandle: 'left' };
}

function ensureGroundComponent(components, lang = 'ua') {
  const hasGround = components.some((c) => getCanonicalType(c) === 'ground');
  if (hasGround) return components;

  return [
    ...components,
    {
      id: 'ground_1',
      name: lang === 'en' ? 'Ground #1' : 'Заземлення #1',
      originalKey: 'ground',
      category: 'ground'
    }
  ];
}

function buildStandardConnections(components, plantType = 'Solar', solarMode = 'parallel') {
  const edges = [];
  const added = new Set();

  const pushPair = (aId, bId, sourceHandle = 'right', targetHandle = 'left') => {
    if (!aId || !bId || aId === bId) return;
    ['plus_line', 'minus_line'].forEach((lineType) => {
      const key = [aId, bId].sort().join('--') + `::${lineType}`;
      if (!added.has(key)) {
        added.add(key);
        edges.push({
          id: `std_${aId}_${bId}_${lineType}`,
          source: aId,
          target: bId,
          sourceHandle,
          targetHandle,
          type: lineType
        });
      }
    });
  };

  const pushSingle = (aId, bId, lineType = 'minus_line', sourceHandle = 'bottom', targetHandle = 'top') => {
    if (!aId || !bId || aId === bId) return;
    const key = [aId, bId].sort().join('--') + `::${lineType}`;
    if (!added.has(key)) {
      added.add(key);
      edges.push({
        id: `std_${aId}_${bId}_${lineType}`,
        source: aId,
        target: bId,
        sourceHandle,
        targetHandle,
        type: lineType
      });
    }
  };

  const byType = (t) => components.filter((c) => getCanonicalType(c) === t);
  const solars = byType('solar');
  const winds = byType('wind');
  const generators = byType('generator');
  const controllers = byType('controller');
  const batteries = byType('bess');
  const inverters = byType('inverter');
  const switches = byType('switch');
  const panels = byType('panel');
  const meters = byType('meter');
  const transformers = byType('transformer');
  const grids = byType('grid');
  const loads = byType('load');
  const grounds = byType('ground');
  const customs = byType('custom');

  const mainInverter = inverters[0];
  const mainController = controllers[0];
  const dcTarget = mainController || mainInverter;

  if (dcTarget) {
    if (solars.length > 1 && solarMode === 'series') {
      for (let i = 0; i < solars.length - 1; i++) {
        pushSingle(solars[i].id, solars[i + 1].id, 'series_line', 'right', 'left');
      }
      pushPair(solars[solars.length - 1].id, dcTarget.id, 'bottom', 'top');
    } else {
      solars.forEach((src) => pushPair(src.id, dcTarget.id, 'bottom', 'top'));
    }

    winds.forEach((src) => pushPair(src.id, dcTarget.id, 'bottom', 'top'));

    if (mainController && mainInverter) {
      pushPair(mainController.id, mainInverter.id, 'right', 'left');
    }

    batteries.forEach((bat) => {
      const batTarget = mainController || mainInverter;
      if (batTarget) pushPair(bat.id, batTarget.id, 'right', 'left');
    });
  }

  const acChain = [...switches, ...panels, ...meters, ...transformers, ...grids, ...loads];
  const acOrigin = mainInverter || panels[0] || switches[0];

  if (acOrigin) {
    generators.forEach((gen) => pushPair(gen.id, acOrigin.id, 'bottom', 'top'));

    let prev = acOrigin;
    acChain.forEach((next) => {
      if (prev.id !== next.id) {
        pushPair(prev.id, next.id, 'right', 'left');
        prev = next;
      }
    });

    customs.forEach((cst) => {
      const origin = panels[0] || acOrigin;
      pushPair(origin.id, cst.id, 'right', 'left');
    });
  }

  if (grounds.length > 0) {
    const mainGround = grounds[0];
    const groundTargets = [
      ...controllers,
      ...batteries,
      ...inverters,
      ...generators,
      ...switches,
      ...panels,
      ...meters,
      ...transformers,
      ...grids,
      ...loads,
      ...customs
    ];
    groundTargets.forEach((tgt) => {
      if (tgt.id !== mainGround.id) {
        pushSingle(tgt.id, mainGround.id, 'minus_line', 'bottom', 'top');
      }
    });
  }

  return edges;
}

function canConnectTypes(typeA, typeB, customAllowedMap = {}) {
  if (typeA === 'custom' || typeB === 'custom') return true;
  if (typeA === typeB) {
    return ['solar', 'wind', 'generator', 'bess'].includes(typeA);
  }
  const ab = `${typeA}:${typeB}`;
  const ba = `${typeB}:${typeA}`;
  if (ALLOWED_CONNECTION_PAIRS.has(ab) || ALLOWED_CONNECTION_PAIRS.has(ba)) {
    return true;
  }
  const allowedA = customAllowedMap[typeA] || [];
  const allowedB = customAllowedMap[typeB] || [];
  return allowedA.includes(typeB) || allowedB.includes(typeA);
}

function validateGraph(components, connections) {
  const compMap = new Map(components.map((c) => [c.id, c]));
  const customAllowedMap = {};

  components.forEach((c) => {
    if (Array.isArray(c.allowedTargets) && c.allowedTargets.length > 0) {
      customAllowedMap[getCanonicalType(c)] = c.allowedTargets;
    }
  });

  const seenEdges = new Set();
  const cleanConnections = [];

  for (const conn of connections || []) {
    if (!conn.source || !conn.target || conn.source === conn.target) {
      return { valid: false, error: 'Некоректний зв’язок між елементами' };
    }
    const srcComp = compMap.get(conn.source);
    const tgtComp = compMap.get(conn.target);
    if (!srcComp || !tgtComp) {
      return { valid: false, error: 'Зв’язок містить невідомий елемент' };
    }

    const lineType = normalizeLineType(conn.type);
    const pairKey = [conn.source, conn.target].sort().join('--') + `::${lineType}`;
    if (seenEdges.has(pairKey)) {
      return { valid: false, error: `Повторний зв’язок між ${srcComp.name} та ${tgtComp.name}` };
    }

    const typeA = getCanonicalType(srcComp);
    const typeB = getCanonicalType(tgtComp);
    if (!canConnectTypes(typeA, typeB, customAllowedMap)) {
      return {
        valid: false,
        error: `Неможливо з’єднати "${srcComp.name}" та "${tgtComp.name}"`
      };
    }

    const resolved = resolveServerEdgeDirection(conn.source, conn.target, typeA, typeB);

    seenEdges.add(pairKey);
    cleanConnections.push({
      ...conn,
      source: resolved.source,
      target: resolved.target,
      sourceHandle: resolved.sourceHandle,
      targetHandle: resolved.targetHandle,
      type: lineType
    });
  }

  if (components.length > 1) {
    const adj = new Map(components.map((c) => [c.id, []]));
    cleanConnections.forEach((e) => {
      adj.get(e.source)?.push(e.target);
      adj.get(e.target)?.push(e.source);
    });

    const visited = new Set([components[0].id]);
    const queue = [components[0].id];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const next of adj.get(curr) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    if (visited.size !== components.length) {
      const missing = components
        .filter((c) => !visited.has(c.id))
        .map((c) => c.name)
        .join(', ');
      return {
        valid: false,
        error: `Не всі елементи підключені до схеми: ${missing}`
      };
    }
  }

  return { valid: true, cleanConnections };
}

const generateGraphLayout = (components, connections, generationPlacement = 'together') => {
  const byType = (t) => components.filter((c) => getCanonicalType(c) === t);

  const sources = [...byType('solar'), ...byType('wind'), ...byType('generator')];
  const controllers = byType('controller');
  const batteries = byType('bess');
  const inverters = byType('inverter');
  const switches = byType('switch');
  const panels = byType('panel');
  const meters = byType('meter');
  const transformers = byType('transformer');
  const grids = byType('grid');
  const loads = byType('load');
  const grounds = byType('ground');
  const customs = byType('custom');

  const STEP_X = 250;
  const TOP_Y = 40;
  const MAIN_Y = 280;
  const BOTTOM_Y = 520;

  const mainChain = [
    ...controllers,
    ...batteries,
    ...inverters,
    ...switches,
    ...panels,
    ...meters,
    ...transformers,
    ...grids,
    ...loads,
    ...customs
  ];

  const posMap = new Map();

  mainChain.forEach((comp, idx) => {
    posMap.set(comp.id, { posX: 80 + idx * STEP_X, posY: MAIN_Y, level: 1 });
  });

  const anchorNode = inverters[0] || controllers[0];
  const invPos = anchorNode
    ? posMap.get(anchorNode.id)
    : { posX: 80 + Math.floor(mainChain.length / 2) * STEP_X, posY: MAIN_Y };

  if (sources.length > 0) {
    const totalWidth = (sources.length - 1) * STEP_X;
    const startX = Math.max(80, invPos.posX - totalWidth / 2);
    sources.forEach((src, idx) => {
      const offsetY = generationPlacement === 'together' ? 0 : idx % 2 === 0 ? -28 : 28;
      posMap.set(src.id, {
        posX: startX + idx * STEP_X,
        posY: TOP_Y + offsetY,
        level: 0
      });
    });
  }

  if (grounds.length > 0) {
    const chainCenterX =
      mainChain.length > 0
        ? 80 + ((mainChain.length - 1) * STEP_X) / 2
        : invPos.posX;
    const totalWidth = (grounds.length - 1) * STEP_X;
    const startX = Math.max(80, chainCenterX - totalWidth / 2);
    grounds.forEach((g, idx) => {
      posMap.set(g.id, {
        posX: startX + idx * STEP_X,
        posY: BOTTOM_Y,
        level: 2
      });
    });
  }

  const positionedComponents = components.map((comp, idx) => {
    const pos = posMap.get(comp.id) || { posX: 80 + idx * STEP_X, posY: MAIN_Y, level: 1 };
    return {
      ...comp,
      posX: pos.posX,
      posY: pos.posY,
      level: pos.level
    };
  });

  const formattedConnections = (connections || []).map((conn) => {
    const lineType = normalizeLineType(conn.type);
    const isMinus = lineType === 'minus_line';
    const isSeries = lineType === 'series_line';
    return {
      ...conn,
      type: lineType,
      strokeColor: isSeries ? '#6b7280' : isMinus ? '#111827' : '#ef4444',
      edgeLabel: isSeries ? 'Series' : isMinus ? '- Line' : '+ Line'
    };
  });

  return {
    positionedComponents,
    formattedConnections
  };
};

// ==================== AUTH ====================
app.post('/api/auth/register', async (req, res) => {
  const userName = req.body.username || req.body.name;
  const { email, password } = req.body;

  if (!userName || !email || !password) {
    return res.status(400).json({ error: 'Заповніть усі поля!' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const role = email.toLowerCase() === 'admin@example.com' ? 'admin' : 'user';
    const sql = 'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)';

    db.query(sql, [userName, email, hashedPassword, role], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ error: 'Користувач із такою поштою вже існує' });
        }
        return res.status(500).json({ error: 'Помилка бази даних при реєстрації' });
      }

      res.status(201).json({
        success: true,
        user: {
          id: result.insertId,
          user_id: result.insertId,
          username: userName,
          email,
          role
        }
      });
    });
  } catch (e) {
    res.status(500).json({ error: 'Серверна помилка' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Заповніть усі поля!' });
  }

  const sql = 'SELECT * FROM users WHERE email = ?';
  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ error: 'Помилка БД' });
    if (results.length === 0) {
      return res.status(401).json({ error: 'Невірний email або пароль' });
    }

    const user = results[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Невірний email або пароль' });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        user_id: user.id,
        username: user.username,
        email: user.email,
        role: user.role || 'user'
      }
    });
  });
});

// ==================== COMPONENTS (СИСТЕМНІ + КАСТОМНІ КЛІЄНТА) ====================
app.get(['/api/components', '/api/components/catalog'], (req, res) => {
  const rawUid = Number(req.query.userId);
  const hasValidUser = Number.isInteger(rawUid) && rawUid > 0;

  const sql = hasValidUser
    ? `SELECT id, user_id, type_key, name, category, icon_key, svg_code, description
       FROM components
       WHERE user_id IS NULL OR user_id = ?
       ORDER BY user_id IS NOT NULL ASC, id ASC`
    : `SELECT id, user_id, type_key, name, category, icon_key, svg_code, description
       FROM components
       WHERE user_id IS NULL
       ORDER BY id ASC`;

  db.query(sql, hasValidUser ? [rawUid] : [], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Помилка завантаження каталогу компонентів' });
    }
    res.status(200).json(results);
  });
});

app.post(['/api/components', '/api/components/custom'], (req, res) => {
  const { userId, name, category, iconKey, svgCode, description } = req.body;
  const numericUserId = Number(userId);

  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    return res.status(401).json({
      error: 'Створювати власні елементи можуть лише авторизовані користувачі.'
    });
  }

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Вкажіть назву компонента' });
  }

  db.query('SELECT id FROM users WHERE id = ? LIMIT 1', [numericUserId], (uErr, uRows) => {
    if (uErr) {
      return res.status(500).json({ error: 'Помилка перевірки користувача в БД' });
    }
    if (!uRows || uRows.length === 0) {
      return res.status(401).json({ error: 'Користувача не знайдено. Увійдіть у систему повторно.' });
    }

    const typeKey = `custom_${numericUserId}_${Date.now()}`;
    const finalIconKey = iconKey || typeKey;
    const cleanName = String(name).trim();
    const cleanCategory = String(category || 'Користувацькі').trim();
    const cleanSvg = svgCode ? String(svgCode).trim() : null;
    const cleanDesc = description ? String(description).trim() : 'Користувацький елемент';

    const sql = `
      INSERT INTO components (user_id, type_key, name, category, icon_key, svg_code, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [numericUserId, typeKey, cleanName, cleanCategory, finalIconKey, cleanSvg, cleanDesc],
      (err, result) => {
        if (err) {
          return res.status(500).json({ error: 'Помилка збереження кастомного компонента' });
        }
        res.status(201).json({
          id: result.insertId,
          user_id: numericUserId,
          type_key: typeKey,
          name: cleanName,
          category: cleanCategory,
          icon_key: finalIconKey,
          svg_code: cleanSvg,
          description: cleanDesc
        });
      }
    );
  });
});

app.delete('/api/components/:id', (req, res) => {
  const componentId = Number(req.params.id);
  const numericUserId = Number(req.body?.userId || req.query.userId);

  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    return res.status(401).json({ error: 'Необхідна авторизація для видалення елемента.' });
  }

  if (!Number.isInteger(componentId) || componentId <= 0) {
    return res.status(400).json({ error: 'Некоректний ідентифікатор компонента.' });
  }

  db.query(
    'DELETE FROM components WHERE id = ? AND user_id = ?',
    [componentId, numericUserId],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Помилка видалення компонента' });
      }
      if (result.affectedRows === 0) {
        return res.status(403).json({
          error: 'Елемент не знайдено або ви не маєте прав на його видалення.'
        });
      }
      res.status(200).json({ success: true, deletedId: componentId });
    }
  );
});

// ==================== TEMPLATES ====================
app.get('/api/templates', (req, res) => {
  const sql = `
    SELECT t.id, t.type_id, t.name, t.description, t.template_data,
           p.code AS plant_code, p.name AS plant_name
    FROM templates t
    JOIN powerplanttypes p ON t.type_id = p.id
    ORDER BY t.id
  `;
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Помилка завантаження шаблонів' });
    }
    res.status(200).json(results);
  });
});

// ==================== SCHEMES ====================
app.post(['/api/schemes', '/api/schemes/generate'], (req, res) => {
  const {
    name,
    type,
    selectedItems,
    components,
    connections,
    userId,
    generationPlacement,
    solarConnectionMode,
    lang
  } = req.body;

  const incomingComponents =
    Array.isArray(selectedItems) && selectedItems.length > 0
      ? selectedItems
      : Array.isArray(components)
      ? components
      : [];

  if (incomingComponents.length === 0) {
    return res.status(400).json({ error: 'Не вибрано жодного елемента' });
  }

  const compsWithGround = ensureGroundComponent(incomingComponents, lang || 'ua');
  const activeConnections =
    connections && connections.length > 0
      ? connections
      : buildStandardConnections(compsWithGround, type || 'Solar', solarConnectionMode || 'parallel');

  const validation = validateGraph(compsWithGround, activeConnections);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const { positionedComponents, formattedConnections } = generateGraphLayout(
    compsWithGround,
    validation.cleanConnections,
    generationPlacement || 'together'
  );

  const schemeUserId = userId ? parseInt(userId, 10) : null;
  const plantCode = String(type || 'solar').toLowerCase().includes('wind') ? 'wind' : 'solar';

  db.query('SELECT id FROM powerplanttypes WHERE code = ?', [plantCode], (tErr, tRows) => {
    const typeId = !tErr && tRows.length > 0 ? tRows[0].id : 1;

    db.query('SELECT id, type_key FROM components', (cDictErr, compDictRows) => {
      const compMap = {};
      if (!cDictErr && compDictRows) {
        compDictRows.forEach((row) => {
          compMap[row.type_key] = row.id;
        });
      }

      const sqlScheme = 'INSERT INTO schemes (user_id, type_id, name) VALUES (?, ?, ?)';
      db.query(
        sqlScheme,
        [schemeUserId, typeId, name || 'Схема електростанції'],
        (err, result) => {
          if (err) {
            return res.status(500).json({ error: 'Помилка збереження в базу даних' });
          }

          const schemeId = result.insertId;
          const uidToDbId = {};
          let insertedCount = 0;

          const finalizeConnectionsAndSnapshot = () => {
            formattedConnections.forEach((conn) => {
              const srcDbId = uidToDbId[conn.source];
              const tgtDbId = uidToDbId[conn.target];
              if (srcDbId && tgtDbId) {
                const dbConnType = CONN_TO_DB_TYPE[conn.type] || 'PLUS';
                db.query(
                  'INSERT INTO connections (scheme_id, source_component_id, target_component_id, connection_type) VALUES (?, ?, ?, ?)',
                  [schemeId, srcDbId, tgtDbId, dbConnType],
                  (connErr) => {
                    if (connErr) console.error('❌ Помилка запису зв’язку:', connErr.message);
                  }
                );
              }
            });

            const snapshotJson = JSON.stringify({
              generationPlacement: generationPlacement || 'together',
              solarConnectionMode: solarConnectionMode || 'parallel',
              components: positionedComponents,
              connections: formattedConnections
            });
            db.query(
              'INSERT INTO generatedschemes (scheme_id, generated_json) VALUES (?, ?)',
              [schemeId, snapshotJson],
              (genErr) => {
                if (genErr) console.error('❌ Помилка запису generatedschemes:', genErr.message);
              }
            );

            res.status(200).json({
              schemeId,
              name,
              type,
              generationPlacement: generationPlacement || 'together',
              solarConnectionMode: solarConnectionMode || 'parallel',
              components: positionedComponents,
              connections: formattedConnections
            });
          };

          positionedComponents.forEach((comp) => {
            const rawKey = String(comp.originalKey || comp.id || '').toLowerCase();
            const prefixKey = rawKey.split('_')[0];
            const dbTypeKey = compMap[rawKey]
              ? rawKey
              : KEY_TO_DB_TYPE[prefixKey] || (compMap[prefixKey] ? prefixKey : 'solar');

            const componentId = compMap[dbTypeKey] || compMap['solar'] || 1;
            const idxMatch = String(comp.id).match(/_(\d+)$/);
            const instanceIndex = idxMatch ? parseInt(idxMatch[1], 10) : 1;

            const sqlComp = `
              INSERT INTO schemecomponents
              (scheme_id, component_id, node_uid, instance_index, label, pos_x, pos_y, rotation, quantity)
              VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1)
            `;

            db.query(
              sqlComp,
              [schemeId, componentId, comp.id, instanceIndex, comp.name, comp.posX, comp.posY],
              (cErr, cRes) => {
                if (!cErr && cRes) {
                  uidToDbId[comp.id] = cRes.insertId;
                }
                insertedCount += 1;
                if (insertedCount === positionedComponents.length) {
                  finalizeConnectionsAndSnapshot();
                }
              }
            );
          });
        }
      );
    });
  });
});

app.get('/api/schemes', (req, res) => {
  const { userId } = req.query;

  let sql = `
    SELECT 
      s.id AS scheme_id,
      s.user_id,
      s.name,
      CONCAT(UCASE(LEFT(p.code, 1)), SUBSTRING(p.code, 2)) AS type_name,
      s.created_at,
      u.username AS author,
      COUNT(sc.id) AS components_count
    FROM schemes s
    JOIN powerplanttypes p ON s.type_id = p.id
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN schemecomponents sc ON s.id = sc.scheme_id
  `;

  const params = [];
  if (userId) {
    sql += ' WHERE s.user_id = ?';
    params.push(userId);
  }

  sql += ' GROUP BY s.id ORDER BY s.created_at DESC';

  db.query(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Помилка бази даних при завантаженні бібліотеки' });
    }
    res.status(200).json(results);
  });
});

app.get('/api/schemes/:id', (req, res) => {
  const { id } = req.params;

  const sqlScheme = `
    SELECT s.id AS scheme_id, s.name,
           CONCAT(UCASE(LEFT(p.code, 1)), SUBSTRING(p.code, 2)) AS type_name
    FROM schemes s
    JOIN powerplanttypes p ON s.type_id = p.id
    WHERE s.id = ?
  `;

  db.query(sqlScheme, [id], (err, schemeRows) => {
    if (err) return res.status(500).json({ error: 'Помилка бази даних' });
    if (schemeRows.length === 0) {
      return res.status(404).json({ error: 'Схему не знайдено' });
    }

    const scheme = schemeRows[0];

    db.query(
      'SELECT generated_json FROM generatedschemes WHERE scheme_id = ? ORDER BY id DESC LIMIT 1',
      [id],
      (gErr, gRows) => {
        if (!gErr && gRows.length > 0 && gRows[0].generated_json) {
          try {
            const parsed =
              typeof gRows[0].generated_json === 'string'
                ? JSON.parse(gRows[0].generated_json)
                : gRows[0].generated_json;

            const cleanConns = (parsed.connections || [])
              .filter((c) => c.type !== 'data_line' && c.type !== 'SCADA')
              .map((c) => ({
                ...c,
                type: normalizeLineType(c.type)
              }));

            return res.status(200).json({
              schemeId: scheme.scheme_id,
              name: scheme.name,
              type: scheme.type_name,
              generationPlacement: parsed.generationPlacement || 'together',
              solarConnectionMode: parsed.solarConnectionMode || 'parallel',
              components: parsed.components || [],
              connections: cleanConns
            });
          } catch (parseErr) {
            console.error('❌ Помилка парсингу generated_json:', parseErr.message);
          }
        }

        const sqlComps = `
          SELECT sc.id, sc.node_uid, sc.label, sc.pos_x, sc.pos_y, c.type_key, c.icon_key, c.svg_code
          FROM schemecomponents sc
          JOIN components c ON sc.component_id = c.id
          WHERE sc.scheme_id = ?
          ORDER BY sc.id
        `;

        db.query(sqlComps, [id], (cErr, compRows) => {
          if (cErr) return res.status(500).json({ error: 'Помилка завантаження компонентів' });

          const components = compRows.map((row) => ({
            id: row.node_uid || `${row.type_key}_${row.id}`,
            name: row.label,
            originalKey: row.type_key === 'ats' ? 'switch' : row.type_key,
            iconKey: row.icon_key,
            svgCode: row.svg_code || null,
            posX: row.pos_x,
            posY: row.pos_y
          }));

          const sqlConns = `
            SELECT conn.id, conn.connection_type,
                   src.node_uid AS source_uid, src.id AS src_id, src_c.type_key AS src_key,
                   tgt.node_uid AS target_uid, tgt.id AS tgt_id, tgt_c.type_key AS tgt_key
            FROM connections conn
            JOIN schemecomponents src ON conn.source_component_id = src.id
            JOIN components src_c ON src.component_id = src_c.id
            JOIN schemecomponents tgt ON conn.target_component_id = tgt.id
            JOIN components tgt_c ON tgt.component_id = tgt_c.id
            WHERE conn.scheme_id = ?
              AND UPPER(conn.connection_type) != 'SCADA'
          `;

          db.query(sqlConns, [id], (connErr, connRows) => {
            if (connErr) return res.status(500).json({ error: 'Помилка завантаження звʼязків' });

            const connections = connRows.map((row) => ({
              id: `conn_${row.id}`,
              source: row.source_uid || `${row.src_key}_${row.src_id}`,
              target: row.target_uid || `${row.tgt_key}_${row.tgt_id}`,
              type: normalizeLineType(row.connection_type)
            }));

            res.status(200).json({
              schemeId: scheme.scheme_id,
              name: scheme.name,
              type: scheme.type_name,
              components,
              connections
            });
          });
        });
      }
    );
  });
});

app.delete('/api/schemes/:id', (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM schemes WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: 'Помилка при видаленні схеми' });
    }
    res.status(200).json({ success: true, message: 'Схему успішно видалено' });
  });
});

// ==================== USERS ====================
app.get(['/api/users', '/api/admin/users'], (req, res) => {
  const sql = `
    SELECT u.id AS user_id, u.id, u.username, u.email, u.role, u.created_at,
           COUNT(s.id) AS schemes_count
    FROM users u
    LEFT JOIN schemes s ON s.user_id = u.id
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: 'Помилка завантаження користувачів' });
    res.status(200).json(results);
  });
});

app.delete(['/api/users/:id', '/api/admin/users/:id'], (req, res) => {
  db.query('DELETE FROM users WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: 'Помилка видалення користувача' });
    res.status(200).json({ success: true });
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Сервер TWINS працює на порту ${PORT}`);
});