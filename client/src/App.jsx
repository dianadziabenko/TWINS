import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  BaseEdge,
  getSmoothStepPath
} from 'reactflow';
import 'reactflow/dist/style.css';
import './App.css';

import CustomNode from './components/CustomNode';
import Home from './Home';
import Auth from './Auth';
import AdminPanel from './AdminPanel';
import Library from './Library';
import { getIconByName, renderIconSvgString } from './iconsRegistry';

const NODE_WIDTH = 96;
const NODE_HEIGHT = 96;

const CATEGORY_ALIASES = {
  solar_panel: 'solar',
  pv: 'solar',
  pv_panel: 'solar',
  solar: 'solar',
  wind_turbine: 'wind',
  wind: 'wind',
  generator: 'generator',
  diesel_generator: 'generator',
  genset: 'generator',
  battery: 'battery',
  bess: 'battery',
  inverter: 'inverter',
  grid: 'grid',
  meter: 'meter',
  switch: 'switch',
  breaker: 'switch',
  ats: 'switch',
  panel: 'panel',
  distribution_panel: 'panel',
  transformer: 'transformer',
  ground: 'ground',
  grounding: 'ground',
  earthing: 'ground',
  controller: 'controller',
  mppt: 'controller',
  charge_controller: 'controller',
  load: 'load',
  consumer: 'load'
};

const normalizeCategory = (raw = '') => {
  const key = String(raw).toLowerCase().trim();
  return CATEGORY_ALIASES[key] || key;
};

const STATION_ROLE_GROUPS = {
  solar: [
    'solar',
    'generator',
    'inverter',
    'battery',
    'controller',
    'switch',
    'panel',
    'transformer',
    'meter',
    'ground',
    'grid',
    'load'
  ],
  wind: [
    'wind',
    'generator',
    'inverter',
    'battery',
    'controller',
    'switch',
    'panel',
    'transformer',
    'meter',
    'ground',
    'grid',
    'load'
  ]
};

const DEFAULT_STAGE_ORDER = {
  solar: 1,
  wind: 1,
  generator: 1,
  controller: 2,
  battery: 2,
  inverter: 3,
  switch: 4,
  panel: 4,
  transformer: 4,
  meter: 5,
  grid: 6,
  load: 6,
  ground: 7
};

const BASE_EQUIPMENT = [
  { id: 'solar', labelUa: 'Сонячні панелі', labelEn: 'Solar Panels', category: 'solar', iconName: 'solar' },
  { id: 'wind', labelUa: 'Вітрогенератор', labelEn: 'Wind Turbine', category: 'wind', iconName: 'wind' },
  { id: 'generator', labelUa: 'Генератор', labelEn: 'Generator', category: 'generator', iconName: 'generator' },
  { id: 'controller', labelUa: 'Контролер', labelEn: 'Controller', category: 'controller', iconName: 'controller' },
  { id: 'battery', labelUa: 'АКБ (Батарея)', labelEn: 'Battery Bank', category: 'battery', iconName: 'battery' },
  { id: 'inverter', labelUa: 'Інвертор', labelEn: 'Inverter', category: 'inverter', iconName: 'inverter' },
  { id: 'switch', labelUa: 'Вимикач / АВР', labelEn: 'Switch / Breaker', category: 'switch', iconName: 'switch' },
  { id: 'panel', labelUa: 'Розподільчий щит', labelEn: 'Distribution Panel', category: 'panel', iconName: 'panel' },
  { id: 'transformer', labelUa: 'Трансформатор', labelEn: 'Transformer', category: 'transformer', iconName: 'transformer' },
  { id: 'meter', labelUa: 'Лічильник', labelEn: 'Smart Meter', category: 'meter', iconName: 'meter' },
  { id: 'ground', labelUa: 'Заземлення', labelEn: 'Grounding', category: 'ground', iconName: 'ground' },
  { id: 'load', labelUa: 'Навантаження', labelEn: 'Load / Consumers', category: 'load', iconName: 'load' },
  { id: 'grid', labelUa: 'Електромережа', labelEn: 'Power Grid', category: 'grid', iconName: 'grid' }
];

const CONNECTION_TYPES = [
  { id: 'plus', labelUa: 'Плюс (DC+) / Фаза (L)', labelEn: 'Positive (DC+) / Phase (L)' },
  { id: 'minus', labelUa: 'Мінус (DC-) / Нуль (N) / PE', labelEn: 'Negative (DC-) / Neutral (N) / PE' },
  { id: 'series', labelUa: 'Послідовна перемичка (− → +)', labelEn: 'Series Jumper (− → +)' }
];

const PRESET_TEMPLATES = [
  {
    id: 'solar_grid_tied',
    type: 'Solar',
    titleUa: 'Мережева СЕС',
    titleEn: 'Grid-Tied Solar Plant',
    items: [
      { id: 'solar', quantity: 2 },
      { id: 'inverter', quantity: 1 },
      { id: 'meter', quantity: 1 },
      { id: 'ground', quantity: 1 },
      { id: 'grid', quantity: 1 }
    ]
  },
  {
    id: 'solar_hybrid',
    type: 'Solar',
    titleUa: 'Гібридна СЕС з АКБ',
    titleEn: 'Hybrid Solar + Storage',
    items: [
      { id: 'solar', quantity: 2 },
      { id: 'battery', quantity: 1 },
      { id: 'inverter', quantity: 1 },
      { id: 'meter', quantity: 1 },
      { id: 'load', quantity: 1 },
      { id: 'ground', quantity: 1 },
      { id: 'grid', quantity: 1 }
    ]
  },
  {
    id: 'wind_industrial',
    type: 'Wind',
    titleUa: 'Промислова ВЕС',
    titleEn: 'Industrial Wind Plant',
    items: [
      { id: 'wind', quantity: 2 },
      { id: 'inverter', quantity: 1 },
      { id: 'transformer', quantity: 1 },
      { id: 'meter', quantity: 1 },
      { id: 'ground', quantity: 1 },
      { id: 'grid', quantity: 1 }
    ]
  }
];

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('twin_user') || localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const normalizeLineType = (rawType) => {
  if (!rawType) return 'plus';
  const t = String(rawType).toLowerCase();
  if (t === 'series' || t.includes('jumper') || t.includes('series')) {
    return 'series';
  }
  if (
    t === 'minus' ||
    t.includes('minus') ||
    t.includes('ground') ||
    t.includes('neutral') ||
    t === 'n' ||
    t === 'pe'
  ) {
    return 'minus';
  }
  return 'plus';
};

const getEdgeStyle = (rawType, theme, isJumper = false) => {
  const norm = normalizeLineType(rawType);
  if (isJumper || norm === 'series') {
    return {
      stroke: theme === 'dark' ? '#9ca3af' : '#4b5563',
      strokeWidth: 2.5
    };
  }
  if (norm === 'minus') {
    return {
      stroke: theme === 'dark' ? '#e5e7eb' : '#111827',
      strokeWidth: 2.5
    };
  }
  return {
    stroke: '#ef4444',
    strokeWidth: 2.5
  };
};

// Перетворення SVG-рядка з БД у формат customIcon для CustomNode та SVG-експорту
const svgCodeToCustomIcon = (svgCode) => {
  if (!svgCode || typeof svgCode !== 'string') return null;
  const trimmed = svgCode.trim();
  if (!trimmed.startsWith('<svg')) return null;
  const encoded = `data:image/svg+xml;utf8,${encodeURIComponent(trimmed)}`;
  return { type: 'image', data: encoded, rawSvg: trimmed };
};

// Перетворення завантаженого файлу (.svg або .png/.jpg) у чистий SVG-рядок 96x96
const normalizeUploadedIconToSvg = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      reader.onload = () => {
        const rawSvg = String(reader.result || '').trim();
        if (!rawSvg.includes('<svg')) {
          return reject(new Error('Файл не містить коректної SVG-розмітки.'));
        }
        resolve(rawSvg);
      };
      reader.onerror = () => reject(new Error('Не вдалося прочитати SVG-файл.'));
      reader.readAsText(file);
    } else if (file.type.startsWith('image/')) {
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const wrappedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect x="0.5" y="0.5" width="95" height="95" rx="7.5" fill="white" stroke="#CBD5E1"/><image href="${dataUrl}" x="12" y="12" width="72" height="72" preserveAspectRatio="xMidYMid meet"/></svg>`;
        resolve(wrappedSvg);
      };
      reader.onerror = () => reject(new Error('Не вдалося прочитати зображення.'));
      reader.readAsDataURL(file);
    } else {
      reject(new Error('Підтримуються лише файли SVG, PNG, JPG або WebP.'));
    }
  });

const computeEdgeSvgPath = ({
  sx,
  sy,
  sourcePosition,
  tx,
  ty,
  targetPosition,
  offset = 0,
  seriesRole = ''
}) => {
  if (seriesRole === 'jumper') {
    if (sourcePosition === 'right' && targetPosition === 'left') {
      const startX = sx - 24;
      const startY = sy + NODE_HEIGHT / 2;
      const endX = tx + 24;
      const endY = ty + NODE_HEIGHT / 2;
      const loopY = Math.max(startY, endY) + 28;
      return `M ${startX} ${startY} L ${startX} ${loopY} L ${endX} ${loopY} L ${endX} ${endY}`;
    }
    if (sourcePosition === 'bottom' && targetPosition === 'top') {
      const startX = sx + NODE_WIDTH / 2;
      const startY = sy - 24;
      const endX = tx + NODE_WIDTH / 2;
      const endY = ty + 24;
      const loopX = Math.max(startX, endX) + 28;
      return `M ${startX} ${startY} L ${loopX} ${startY} L ${loopX} ${endY} L ${endX} ${endY}`;
    }
  }

  if (seriesRole === 'stringPlus' || seriesRole === 'stringMinus') {
    const isPlus = seriesRole === 'stringPlus';
    if (sourcePosition === 'bottom' && targetPosition === 'left') {
      const startX = isPlus ? sx - 14 : sx + 14;
      const targetEnterY = isPlus ? ty + 8 : ty - 8;
      const busY = isPlus ? sy + 68 : sy + 52;
      return `M ${startX} ${sy} L ${startX} ${busY} L ${tx - 24} ${busY} L ${tx - 24} ${targetEnterY} L ${tx} ${targetEnterY}`;
    }
    if (sourcePosition === 'right' && targetPosition === 'top') {
      const startY = isPlus ? sy - 14 : sy + 14;
      const targetEnterX = isPlus ? tx + 8 : tx - 8;
      const busX = isPlus ? sx + 68 : sx + 52;
      return `M ${sx} ${startY} L ${busX} ${startY} L ${busX} ${ty - 24} L ${targetEnterX} ${ty - 24} L ${targetEnterX} ${ty}`;
    }
  }

  const isVerticalFlow =
    (sourcePosition === 'bottom' && targetPosition === 'top') ||
    (sourcePosition === 'top' && targetPosition === 'bottom');

  const adjSx = isVerticalFlow ? sx + offset : sx;
  const adjTx = isVerticalFlow ? tx + offset : tx;
  const adjSy = !isVerticalFlow ? sy + offset : sy;
  const adjTy = !isVerticalFlow ? ty + offset : ty;

  const centerX = !isVerticalFlow ? (adjSx + adjTx) / 2 + offset * 0.7 : undefined;
  const centerY = isVerticalFlow ? (adjSy + adjTy) / 2 + offset * 0.7 : undefined;

  const [edgePath] = getSmoothStepPath({
    sourceX: adjSx,
    sourceY: adjSy,
    sourcePosition,
    targetX: adjTx,
    targetY: adjTy,
    targetPosition,
    borderRadius: 10,
    centerX,
    centerY
  });

  return edgePath;
};

function PowerLineEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data
}) {
  const edgePath = computeEdgeSvgPath({
    sx: sourceX,
    sy: sourceY,
    sourcePosition,
    tx: targetX,
    ty: targetY,
    targetPosition,
    offset: data?.parallelOffset || 0,
    seriesRole: data?.seriesRole || ''
  });

  return <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />;
}

const nodeTypes = { customTwinNode: CustomNode };
const edgeTypes = { powerLineEdge: PowerLineEdge };

const getItemLabel = (item, lang) => {
  if (!item) return '';
  if (lang === 'ua') {
    return item.labelUa || item.label || item.name || item.id;
  }
  return item.labelEn || item.label || item.name || item.id;
};

const applyParallelOffsets = (edgesList, theme) => {
  const pairGroups = {};
  edgesList.forEach((edge, idx) => {
    if (edge.data?.seriesRole) return;
    const pairKey = [edge.source, edge.target].sort().join('__');
    if (!pairGroups[pairKey]) pairGroups[pairKey] = [];
    pairGroups[pairKey].push(idx);
  });

  return edgesList.map((edge, idx) => {
    const seriesRole = edge.data?.seriesRole || '';
    const lineType = normalizeLineType(edge.data?.lineType || edge.type);

    if (seriesRole) {
      return {
        ...edge,
        type: 'powerLineEdge',
        animated: false,
        style: getEdgeStyle(lineType, theme, seriesRole === 'jumper'),
        data: {
          ...(edge.data || {}),
          lineType,
          parallelOffset: 0,
          seriesRole
        }
      };
    }

    const pairKey = [edge.source, edge.target].sort().join('__');
    const siblings = pairGroups[pairKey] || [idx];
    const posInGroup = siblings.indexOf(idx);
    const totalInGroup = siblings.length;

    let parallelOffset = 0;
    if (totalInGroup > 1) {
      parallelOffset = (posInGroup - (totalInGroup - 1) / 2) * 16;
    }

    return {
      ...edge,
      type: 'powerLineEdge',
      animated: false,
      style: getEdgeStyle(lineType, theme, false),
      data: {
        ...(edge.data || {}),
        lineType,
        parallelOffset,
        seriesRole: ''
      }
    };
  });
};

const resolveEdgeDirectionAndHandles = (
  rawSource,
  rawTarget,
  rawSrcCat,
  rawTgtCat,
  placement = 'horizontal',
  solarMode = 'parallel',
  allComponents = []
) => {
  const srcCat = normalizeCategory(rawSrcCat);
  const tgtCat = normalizeCategory(rawTgtCat);
  const isVertical = placement === 'vertical';
  const solars = allComponents.filter((c) => normalizeCategory(c.category) === 'solar');
  const isSeriesSolar = solarMode === 'series' && solars.length > 1;

  let source = rawSource;
  let target = rawTarget;
  let sCat = srcCat;
  let tCat = tgtCat;

  if (sCat === 'ground' && tCat !== 'ground') {
    source = rawTarget;
    target = rawSource;
    sCat = tgtCat;
    tCat = srcCat;
  } else if (tCat !== 'ground') {
    const sStage = DEFAULT_STAGE_ORDER[sCat] ?? 3;
    const tStage = DEFAULT_STAGE_ORDER[tCat] ?? 3;
    if (sStage > tStage) {
      source = rawTarget;
      target = rawSource;
      sCat = tgtCat;
      tCat = srcCat;
    } else if (sStage === tStage && sCat === 'solar' && tCat === 'solar') {
      const sNum = parseInt(String(rawSource).split('_').pop(), 10) || 0;
      const tNum = parseInt(String(rawTarget).split('_').pop(), 10) || 0;
      if (sNum > tNum) {
        source = rawTarget;
        target = rawSource;
      }
    }
  }

  let sourceHandle = isVertical ? 'bottom' : 'right';
  let targetHandle = isVertical ? 'top' : 'left';
  let seriesRole = '';

  if (isSeriesSolar && sCat === 'solar' && tCat === 'solar') {
    sourceHandle = isVertical ? 'bottom' : 'right';
    targetHandle = isVertical ? 'top' : 'left';
    seriesRole = 'jumper';
  } else if (isSeriesSolar && sCat === 'solar' && tCat !== 'solar') {
    sourceHandle = isVertical ? 'right' : 'bottom';
    targetHandle = isVertical ? 'top' : 'left';
    const isFirstSolar = solars[0]?.uniqueId === source;
    seriesRole = isFirstSolar ? 'stringPlus' : 'stringMinus';
  } else if (tCat === 'ground') {
    sourceHandle = isVertical ? 'right' : 'bottom';
    targetHandle = isVertical ? 'left' : 'top';
  } else if (sCat === 'battery' || tCat === 'battery') {
    sourceHandle = isVertical ? 'right' : 'bottom';
    targetHandle = isVertical ? 'left' : 'top';
  } else if (tCat === 'load') {
    sourceHandle = isVertical ? 'right' : 'bottom';
    targetHandle = isVertical ? 'left' : 'top';
  }

  return { source, target, sourceHandle, targetHandle, seriesRole };
};

const computeStructuredLayout = (
  componentsList,
  placement = 'horizontal',
  solarMode = 'parallel'
) => {
  const positions = new Map();
  if (!componentsList || componentsList.length === 0) return positions;

  const isHorizontal = placement === 'horizontal';

  const normalizedList = componentsList.map((c) => {
    const rawCat = c.category || c.originalKey || String(c.id).split('_')[0];
    return {
      ...c,
      normCat: normalizeCategory(rawCat)
    };
  });

  const solars = normalizedList.filter((c) => c.normCat === 'solar');
  const isSeriesSolar = solarMode === 'series' && solars.length > 1;

  const hasTransformer = normalizedList.some((c) => c.normCat === 'transformer');
  const hasController = normalizedList.some((c) => c.normCat === 'controller');

  const upperItems = [];
  const mainItems = [];
  const lowerItems = [];

  normalizedList.forEach((comp) => {
    const cat = comp.normCat;
    if (cat === 'battery') {
      upperItems.push(comp);
    } else if (cat === 'ground' || cat === 'load') {
      lowerItems.push(comp);
    } else if (!(isSeriesSolar && cat === 'solar')) {
      mainItems.push(comp);
    }
  });

  const stageBuckets = {};
  mainItems.forEach((comp) => {
    let st = 1;
    if (comp.normCat === 'solar' || comp.normCat === 'wind' || comp.normCat === 'generator') st = 0;
    else if (comp.normCat === 'controller') st = 1;
    else if (comp.normCat === 'inverter') st = hasController ? 2 : 1;
    else if (comp.normCat === 'switch' || comp.normCat === 'panel' || comp.normCat === 'transformer') {
      st = hasController ? 3 : 2;
    } else if (comp.normCat === 'meter') {
      st = hasTransformer ? (hasController ? 4 : 3) : (hasController ? 3 : 2);
    } else {
      st = hasTransformer ? (hasController ? 5 : 4) : (hasController ? 4 : 3);
    }

    if (!stageBuckets[st]) stageBuckets[st] = [];
    stageBuckets[st].push(comp);
  });

  const sortedStages = Object.keys(stageBuckets)
    .map(Number)
    .sort((a, b) => a - b);

  const stageSpacing = isHorizontal ? 240 : 185;
  const itemSpacing = isHorizontal ? 165 : 220;

  const seriesSpan = isSeriesSolar ? (solars.length - 1) * 145 + 150 : 0;

  const baseStageCoord = isHorizontal
    ? 100 + seriesSpan
    : 80 + seriesSpan;

  const centerCrossCoord = isHorizontal
    ? isSeriesSolar
      ? 295
      : upperItems.length > 0
      ? 310
      : 220
    : isSeriesSolar
    ? 340
    : upperItems.length > 0
    ? 390
    : 300;

  if (isSeriesSolar) {
    solars.forEach((panel, idx) => {
      if (isHorizontal) {
        positions.set(panel.id, {
          x: 90 + idx * 145,
          y: 95
        });
      } else {
        positions.set(panel.id, {
          x: 110,
          y: 75 + idx * 145
        });
      }
    });
  }

  const stageCoordMap = {};
  const catStageMap = {};

  sortedStages.forEach((st, idx) => {
    const coord = baseStageCoord + idx * stageSpacing;
    stageCoordMap[st] = coord;
    const bucket = stageBuckets[st];
    const totalSpan = (bucket.length - 1) * itemSpacing;
    const startCross = centerCrossCoord - totalSpan / 2;

    bucket.forEach((comp, itemIdx) => {
      catStageMap[comp.normCat] = coord;
      const cross = startCross + itemIdx * itemSpacing;
      positions.set(
        comp.id,
        isHorizontal ? { x: coord, y: cross } : { x: cross, y: coord }
      );
    });
  });

  const fallbackCoord =
    catStageMap.inverter ??
    catStageMap.controller ??
    stageCoordMap[sortedStages[Math.floor(sortedStages.length / 2)]] ??
    baseStageCoord;

  if (upperItems.length > 0) {
    const anchorCoord = catStageMap.inverter ?? catStageMap.controller ?? fallbackCoord;
    const upperCross = isHorizontal ? 95 : 110;
    upperItems.forEach((comp, idx) => {
      const offset = (idx - (upperItems.length - 1) / 2) * (isHorizontal ? 160 : 140);
      positions.set(
        comp.id,
        isHorizontal
          ? { x: anchorCoord + offset, y: upperCross }
          : { x: upperCross, y: anchorCoord + offset }
      );
    });
  }

  if (lowerItems.length > 0) {
    const lowerCross = centerCrossCoord + (isHorizontal ? 190 : 230);

    lowerItems.forEach((comp) => {
      const anchorCoord =
        comp.normCat === 'load'
          ? catStageMap.grid ?? catStageMap.meter ?? catStageMap.inverter ?? fallbackCoord
          : catStageMap.inverter ?? catStageMap.transformer ?? fallbackCoord;

      const sameGroup = lowerItems.filter((x) => x.normCat === comp.normCat);
      const subIdx = sameGroup.findIndex((x) => x.id === comp.id);
      const offset = (subIdx - (sameGroup.length - 1) / 2) * (isHorizontal ? 160 : 140);

      positions.set(
        comp.id,
        isHorizontal
          ? { x: anchorCoord + offset, y: lowerCross }
          : { x: lowerCross, y: anchorCoord + offset }
      );
    });
  }

  return positions;
};

const buildAutoConnectionsForComponents = (
  componentsList,
  solarMode,
  placement,
  lang
) => {
  const byCat = (cat) =>
    componentsList.filter((c) => normalizeCategory(c.category) === cat);

  const solars = byCat('solar');
  const winds = byCat('wind');
  const generators = byCat('generator');
  const controllers = byCat('controller');
  const batteries = byCat('battery');
  const inverters = byCat('inverter');
  const switches = byCat('switch');
  const panels = byCat('panel');
  const transformers = byCat('transformer');
  const meters = byCat('meter');
  const grids = byCat('grid');
  const loads = byCat('load');
  const grounds = byCat('ground');

  const autoPairs = [];
  const seenPairs = new Set();

  const pushLines = (src, tgt, typesList = ['plus', 'minus']) => {
    if (!src || !tgt || src.uniqueId === tgt.uniqueId) return;

    const resolved = resolveEdgeDirectionAndHandles(
      src.uniqueId,
      tgt.uniqueId,
      src.category,
      tgt.category,
      placement,
      solarMode,
      componentsList
    );

    const resolvedSrcObj = componentsList.find((c) => c.uniqueId === resolved.source);
    const resolvedTgtObj = componentsList.find((c) => c.uniqueId === resolved.target);

    typesList.forEach((lineType, idx) => {
      const pairKey = `${resolved.source}->${resolved.target}:${lineType}`;
      if (seenPairs.has(pairKey)) return;
      seenPairs.add(pairKey);

      const connObj = CONNECTION_TYPES.find((c) => c.id === lineType);
      autoPairs.push({
        id: Date.now() + autoPairs.length * 10 + idx,
        source: resolved.source,
        target: resolved.target,
        sourceName: resolvedSrcObj?.displayName || resolved.source,
        targetName: resolvedTgtObj?.displayName || resolved.target,
        type: lineType,
        typeName: getItemLabel(connObj, lang),
        sourceHandle: resolved.sourceHandle,
        targetHandle: resolved.targetHandle,
        seriesRole: resolved.seriesRole
      });
    });
  };

  const dcReceivers =
    controllers.length > 0
      ? controllers
      : inverters.length > 0
      ? inverters
      : batteries;

  if (solars.length > 0 && dcReceivers.length > 0) {
    if (solarMode === 'series' && solars.length > 1) {
      for (let i = 0; i < solars.length - 1; i++) {
        pushLines(solars[i], solars[i + 1], ['series']);
      }
      const receiver = dcReceivers[0];
      pushLines(solars[0], receiver, ['plus']);
      pushLines(solars[solars.length - 1], receiver, ['minus']);
    } else {
      solars.forEach((pan, idx) => {
        const receiver = dcReceivers[idx % dcReceivers.length];
        pushLines(pan, receiver, ['plus', 'minus']);
      });
    }
  }

  if (winds.length > 0 && dcReceivers.length > 0) {
    winds.forEach((w, idx) => {
      const receiver = dcReceivers[idx % dcReceivers.length];
      pushLines(w, receiver, ['plus', 'minus']);
    });
  }

  if (controllers.length > 0) {
    if (batteries.length > 0) {
      controllers.forEach((ctrl, idx) => {
        const bat = batteries[idx % batteries.length];
        pushLines(ctrl, bat, ['plus', 'minus']);
      });
      if (inverters.length > 0) {
        batteries.forEach((bat, idx) => {
          const inv = inverters[idx % inverters.length];
          pushLines(bat, inv, ['plus', 'minus']);
        });
      }
    } else if (inverters.length > 0) {
      controllers.forEach((ctrl, idx) => {
        const inv = inverters[idx % inverters.length];
        pushLines(ctrl, inv, ['plus', 'minus']);
      });
    }
  } else if (inverters.length > 0 && batteries.length > 0) {
    batteries.forEach((bat, idx) => {
      const inv = inverters[idx % inverters.length];
      pushLines(bat, inv, ['plus', 'minus']);
    });
  }

  let acTail = inverters;

  if (generators.length > 0) {
    const genReceivers = switches.length > 0 ? switches : panels.length > 0 ? panels : acTail;
    if (genReceivers.length > 0) {
      generators.forEach((gen, idx) => {
        const rec = genReceivers[idx % genReceivers.length];
        pushLines(gen, rec, ['plus', 'minus']);
      });
    }
  }

  if (switches.length > 0 && acTail.length > 0) {
    acTail.forEach((src, idx) => {
      const sw = switches[idx % switches.length];
      pushLines(src, sw, ['plus', 'minus']);
    });
    acTail = switches;
  }

  if (panels.length > 0 && acTail.length > 0) {
    acTail.forEach((src, idx) => {
      const pnl = panels[idx % panels.length];
      pushLines(src, pnl, ['plus', 'minus']);
    });
    acTail = panels;
  }

  if (transformers.length > 0 && acTail.length > 0) {
    acTail.forEach((src, idx) => {
      const tr = transformers[idx % transformers.length];
      pushLines(src, tr, ['plus', 'minus']);
    });
    acTail = transformers;
  }

  if (meters.length > 0 && acTail.length > 0) {
    acTail.forEach((src, idx) => {
      const m = meters[idx % meters.length];
      pushLines(src, m, ['plus', 'minus']);
    });
    acTail = meters;
  }

  if (grids.length > 0 && acTail.length > 0) {
    acTail.forEach((src, idx) => {
      const g = grids[idx % grids.length];
      pushLines(src, g, ['plus', 'minus']);
    });
  }

  if (loads.length > 0 && acTail.length > 0) {
    loads.forEach((ld, idx) => {
      const src = acTail[idx % acTail.length];
      pushLines(src, ld, ['plus', 'minus']);
    });
  }

  if (grounds.length > 0) {
    const groundTarget =
      inverters[0] || transformers[0] || controllers[0] || generators[0] || solars[0] || winds[0];
    if (groundTarget) {
      grounds.forEach((gr) => {
        pushLines(groundTarget, gr, ['minus']);
      });
    }
  }

  return autoPairs;
};

function App() {
  const [theme, setTheme] = useState('light');
  const [lang, setLang] = useState('ua');
  const [currentPage, setCurrentPage] = useState('home');
  const [user, setUser] = useState(() => readStoredUser());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [step, setStep] = useState(1);
  const [schemeName, setSchemeName] = useState('');
  const [schemeType, setSchemeType] = useState('Solar');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [generationPlacement, setGenerationPlacement] = useState('horizontal');
  const [solarConnectionMode, setSolarConnectionMode] = useState('parallel');

  const [availableItems, setAvailableItems] = useState(BASE_EQUIPMENT);
  const [iconsRegistry] = useState({});

  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customItemNameUa, setCustomItemNameUa] = useState('');
  const [customItemNameEn, setCustomItemNameEn] = useState('');
  const [customItemCategory, setCustomItemCategory] = useState('inverter');
  const [customIconMode, setCustomIconMode] = useState('preset');
  const [customPresetIcon, setCustomPresetIcon] = useState('inverter');
  const [customUploadedSvg, setCustomUploadedSvg] = useState('');
  const [customFileName, setCustomFileName] = useState('');
  const [isSavingCustom, setIsSavingCustom] = useState(false);

  const [selectedItems, setSelectedItems] = useState([]);
  const [expandedComponents, setExpandedComponents] = useState([]);
  const [firstItem, setFirstItem] = useState('');
  const [secondItem, setSecondItem] = useState('');
  const [connType, setConnType] = useState(CONNECTION_TYPES[0].id);
  const [connections, setConnections] = useState([]);
  const [generatedSchemeId, setGeneratedSchemeId] = useState(null);
  const [svgSnapshot, setSvgSnapshot] = useState(null);
  const [isExportingSvg, setIsExportingSvg] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const isRoleAllowed = useCallback((itemCategory, currentStationType) => {
    const normCat = normalizeCategory(itemCategory);
    if (!normCat || normCat === 'custom') return true;
    const stationKey = String(currentStationType || '').toLowerCase() === 'wind' ? 'wind' : 'solar';
    const allowedList = STATION_ROLE_GROUPS[stationKey] || STATION_ROLE_GROUPS.solar;
    return allowedList.includes(normCat);
  }, []);

  const visibleAvailableItems = availableItems.filter((item) =>
    isRoleAllowed(item.category || item.id, schemeType)
  );

  const solarCountInExpanded = expandedComponents.filter(
    (c) => normalizeCategory(c.category) === 'solar'
  ).length;

  const availableConnectionTypes = CONNECTION_TYPES.filter(
    (t) => t.id !== 'series' || (solarConnectionMode === 'series' && solarCountInExpanded > 1)
  );

  useEffect(() => {
    document.body.className = theme === 'dark' ? 'dark-theme' : '';
  }, [theme]);

  useEffect(() => {
    const syncAuthFromStorage = () => {
      setUser(readStoredUser());
    };
    window.addEventListener('storage', syncAuthFromStorage);
    return () => window.removeEventListener('storage', syncAuthFromStorage);
  }, []);

  // Завантаження каталогу компонентів із БД (системні + власні елементи авторизованого користувача)
  const loadComponentsCatalog = useCallback((activeUser) => {
    const uid = activeUser?.id || activeUser?.user_id;
    const url = uid
      ? `http://localhost:5000/api/components?userId=${encodeURIComponent(uid)}`
      : 'http://localhost:5000/api/components';

    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) {
          setAvailableItems(BASE_EQUIPMENT);
          return;
        }

        const mergedMap = new Map();
        BASE_EQUIPMENT.forEach((baseItem) => {
          mergedMap.set(baseItem.id, baseItem);
        });

        data.forEach((row) => {
          const isUserCustom = row.user_id !== null && row.user_id !== undefined;
          const key = isUserCustom
            ? row.type_key
            : normalizeCategory(row.type_key || row.icon_key);

          const baseMatch = mergedMap.get(key);
          const customSvgObj = isUserCustom ? svgCodeToCustomIcon(row.svg_code) : null;

          mergedMap.set(key, {
            id: key,
            dbId: row.id,
            userId: row.user_id || null,
            labelUa: baseMatch?.labelUa || row.name,
            labelEn: baseMatch?.labelEn || row.name,
            category: normalizeCategory(row.icon_key || key || row.category),
            iconName: row.icon_key || key,
            customIcon: customSvgObj || baseMatch?.customIcon || null,
            isCustom: isUserCustom
          });
        });

        setAvailableItems(Array.from(mergedMap.values()));
      })
      .catch(() => {
        setAvailableItems(BASE_EQUIPMENT);
      });
  }, []);

  useEffect(() => {
    loadComponentsCatalog(user);
  }, [user, loadComponentsCatalog]);

  useEffect(() => {
    setConnections((prev) =>
      prev.map((conn) => {
        const normType = normalizeLineType(conn.type);
        const connObj = CONNECTION_TYPES.find((c) => c.id === normType);
        return {
          ...conn,
          type: normType,
          typeName: getItemLabel(connObj, lang)
        };
      })
    );

    setNodes((nds) =>
      nds.map((node) => {
        const itemObj = availableItems.find((i) => i.id === node.data.itemKey);
        const baseLabel = itemObj ? getItemLabel(itemObj, lang) : node.data.label;
        const suffix = node.data.quantityIndex ? ` #${node.data.quantityIndex}` : '';
        return {
          ...node,
          data: {
            ...node.data,
            label: `${baseLabel}${suffix}`,
            iconsRegistry,
            theme,
            lang
          }
        };
      })
    );

    setEdges((eds) => applyParallelOffsets(eds, theme));
  }, [lang, theme, availableItems, iconsRegistry, setNodes, setEdges]);

  const handleNavClick = (page) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (u) => {
    if (u && typeof u === 'object') {
      try {
        localStorage.setItem('twin_user', JSON.stringify(u));
      } catch (err) {
        console.error('Failed to persist user in localStorage:', err);
      }
      setUser(u);
    }
    handleNavClick('create');
  };

  const handleLogout = () => {
    localStorage.removeItem('twin_user');
    localStorage.removeItem('user');
    setUser(null);
    setSelectedItems((prev) => prev.filter((item) => !item.isCustom));
    handleNavClick('home');
  };

  const handleSchemeTypeChange = (newType) => {
    setSchemeType(newType);
    setSelectedTemplateId('');
    setSelectedItems((prev) =>
      prev.filter((item) => isRoleAllowed(item.category || item.id, newType))
    );
  };

  const handleTemplateChange = (templateId) => {
    setSelectedTemplateId(templateId);
    if (!templateId) return;

    const tpl = PRESET_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    setSchemeType(tpl.type);
    if (!schemeName.trim()) {
      setSchemeName(lang === 'ua' ? tpl.titleUa.split(' (')[0] : tpl.titleEn.split(' (')[0]);
    }

    const populated = tpl.items
      .map((tplItem) => {
        const def = availableItems.find((a) => a.id === tplItem.id);
        if (!def) return null;
        return {
          ...def,
          quantity: tplItem.quantity
        };
      })
      .filter(Boolean);

    setSelectedItems(populated);
  };

  const handleOpenSavedScheme = async (scheme) => {
    const targetId = scheme.scheme_id || scheme.id;
    try {
      const res = await fetch(`http://localhost:5000/api/schemes/${targetId}`);
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || (lang === 'ua' ? 'Не вдалося відкрити схему' : 'Failed to load scheme'));
        return;
      }

      setGeneratedSchemeId(data.schemeId || targetId);
      setSchemeName(data.name || scheme.name);
      setSchemeType(data.type || scheme.type_name || 'Solar');

      const hasSolarChain = (data.connections || []).some(
        (c) => String(c.source).startsWith('solar') && String(c.target).startsWith('solar')
      );
      const detectedMode = hasSolarChain ? 'series' : 'parallel';
      setSolarConnectionMode(detectedMode);

      const layoutPositions = computeStructuredLayout(
        data.components || [],
        generationPlacement,
        detectedMode
      );

      const loadedNodes = (data.components || []).map((c) => {
        const rawKey = c.originalKey || String(c.id).split('_')[0];
        const itemKey = String(rawKey).startsWith('custom_') ? rawKey : normalizeCategory(rawKey);
        const itemObj = availableItems.find((i) => i.id === itemKey);
        const idxMatch = String(c.id).match(/_(\d+)$/);
        const quantityIndex = idxMatch ? parseInt(idxMatch[1], 10) : undefined;

        let labelText = itemObj ? getItemLabel(itemObj, lang) : c.name;
        if (quantityIndex) {
          labelText += ` #${quantityIndex}`;
        }

        const pos = layoutPositions.get(c.id) || { x: c.posX, y: c.posY };
        const fallbackSvgObj = c.svgCode ? svgCodeToCustomIcon(c.svgCode) : null;

        return {
          id: c.id,
          type: 'customTwinNode',
          data: {
            label: labelText,
            itemKey,
            iconName: c.iconName || c.iconKey || itemObj?.iconName || itemKey,
            iconsRegistry,
            customIcon: itemObj?.customIcon || fallbackSvgObj || null,
            theme,
            lang,
            quantityIndex
          },
          position: pos,
          draggable: true
        };
      });

      const expList = (data.components || []).map((c) => {
        const rawKey = c.originalKey || String(c.id).split('_')[0];
        const itemKey = String(rawKey).startsWith('custom_') ? rawKey : normalizeCategory(rawKey);
        const itemDef = availableItems.find((i) => i.id === itemKey);
        const idxMatch = String(c.id).match(/_(\d+)$/);
        const fallbackSvgObj = c.svgCode ? svgCodeToCustomIcon(c.svgCode) : null;

        return {
          uniqueId: c.id,
          displayName: c.name,
          originalKey: itemKey,
          iconName: c.iconName || c.iconKey || itemDef?.iconName || itemKey,
          category: itemDef?.category || normalizeCategory(itemKey),
          customIcon: itemDef?.customIcon || fallbackSvgObj || null,
          quantityIndex: idxMatch ? parseInt(idxMatch[1], 10) : 1
        };
      });

      const counts = {};
      expList.forEach((e) => {
        counts[e.originalKey] = (counts[e.originalKey] || 0) + 1;
      });
      const rebuiltSelected = Object.entries(counts)
        .map(([key, qty]) => {
          const def = availableItems.find((i) => i.id === key);
          return def ? { ...def, quantity: qty } : null;
        })
        .filter(Boolean);

      const enrichedConnections = (data.connections || [])
        .filter((conn) => conn.type !== 'data_line' && conn.type !== 'SCADA')
        .map((conn) => {
          const srcObj = expList.find((e) => e.uniqueId === conn.source);
          const tgtObj = expList.find((e) => e.uniqueId === conn.target);
          const isSolarToSolar =
            normalizeCategory(srcObj?.category) === 'solar' &&
            normalizeCategory(tgtObj?.category) === 'solar';
          const normType = isSolarToSolar ? 'series' : normalizeLineType(conn.type);
          const connObj = CONNECTION_TYPES.find((ct) => ct.id === normType);
          const connTypeName = getItemLabel(connObj, lang);
          const resolved = resolveEdgeDirectionAndHandles(
            conn.source,
            conn.target,
            srcObj?.category,
            tgtObj?.category,
            generationPlacement,
            detectedMode,
            expList
          );

          const resolvedSrcObj = expList.find((e) => e.uniqueId === resolved.source);
          const resolvedTgtObj = expList.find((e) => e.uniqueId === resolved.target);

          return {
            ...conn,
            source: resolved.source,
            target: resolved.target,
            type: normType,
            sourceHandle: resolved.sourceHandle,
            targetHandle: resolved.targetHandle,
            seriesRole: resolved.seriesRole,
            sourceName: resolvedSrcObj?.displayName || resolved.source,
            targetName: resolvedTgtObj?.displayName || resolved.target,
            typeName: connTypeName || normType
          };
        });

      const loadedEdges = applyParallelOffsets(
        enrichedConnections.map((conn) => ({
          id: String(conn.id),
          source: conn.source,
          target: conn.target,
          sourceHandle: conn.sourceHandle || (generationPlacement === 'vertical' ? 'bottom' : 'right'),
          targetHandle: conn.targetHandle || (generationPlacement === 'vertical' ? 'top' : 'left'),
          animated: false,
          type: 'powerLineEdge',
          data: { lineType: conn.type, seriesRole: conn.seriesRole || '' },
          style: getEdgeStyle(conn.type, theme, conn.seriesRole === 'jumper')
        })),
        theme
      );

      setSelectedItems(rebuiltSelected);
      setExpandedComponents(expList);
      if (expList.length > 0) {
        setFirstItem(expList[0].uniqueId);
        setSecondItem(expList[1]?.uniqueId || expList[0].uniqueId);
      }
      setConnections(enrichedConnections);
      setNodes(loadedNodes);
      setEdges(loadedEdges);
      setSvgSnapshot(null);
      handleNavClick('create');
      setStep(3);
    } catch (err) {
      alert(lang === 'ua' ? 'Помилка завантаження схеми з сервера!' : 'Error loading scheme from server!');
    }
  };

  const handleCheckboxChange = (itemObj) => {
    const exists = selectedItems.find((i) => i.id === itemObj.id);
    if (exists) {
      setSelectedItems(selectedItems.filter((i) => i.id !== itemObj.id));
    } else {
      setSelectedItems([...selectedItems, { ...itemObj, quantity: 1 }]);
    }
  };

  const handleQuantityChange = (id, qty) => {
    const parsed = parseInt(qty, 10);
    const validQty = isNaN(parsed) || parsed < 1 ? 1 : Math.min(parsed, 50);
    setSelectedItems(
      selectedItems.map((item) => (item.id === id ? { ...item, quantity: validQty } : item))
    );
  };

  // Відкриття модалки створення елемента (тільки для авторизованих користувачів)
  const handleOpenCustomModal = () => {
    const activeUserId = user?.id || user?.user_id;
    if (!activeUserId) {
      alert(
        lang === 'ua'
          ? 'Додавати власні елементи можуть лише авторизовані користувачі. Будь ласка, увійдіть в акаунт.'
          : 'Only authorized users can create custom components. Please log in.'
      );
      handleNavClick('auth');
      return;
    }
    setShowCustomModal(true);
  };

  const handleCustomSvgUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomFileName(file.name);

    try {
      const normalizedSvg = await normalizeUploadedIconToSvg(file);
      setCustomUploadedSvg(normalizedSvg);
    } catch (err) {
      alert(err.message);
      setCustomFileName('');
      setCustomUploadedSvg('');
    }
  };

  const handleCreateCustomItem = async (e) => {
    e.preventDefault();
    const activeUserId = user?.id || user?.user_id;
    if (!activeUserId) {
      setShowCustomModal(false);
      handleNavClick('auth');
      return;
    }

    const nameUa = customItemNameUa.trim();
    const nameEn = customItemNameEn.trim() || nameUa;

    if (!nameUa) {
      alert(lang === 'ua' ? 'Введіть назву елемента!' : 'Enter equipment name!');
      return;
    }

    if (customIconMode === 'upload' && !customUploadedSvg) {
      alert(lang === 'ua' ? 'Завантажте файл іконки (SVG/PNG)!' : 'Upload an icon file (SVG/PNG)!');
      return;
    }

    const normCat = normalizeCategory(customItemCategory);
    const finalSvgCode =
      customIconMode === 'upload'
        ? customUploadedSvg
        : renderIconSvgString(customPresetIcon, iconsRegistry, { size: 96 });

    setIsSavingCustom(true);
    try {
      const res = await fetch('http://localhost:5000/api/components', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUserId,
          name: nameUa,
          category: normCat,
          iconKey: customIconMode === 'preset' ? customPresetIcon : normCat,
          svgCode: finalSvgCode,
          description: nameEn
        })
      });

      const savedRow = await res.json();
      if (!res.ok) {
        alert(savedRow.error || (lang === 'ua' ? 'Помилка збереження елемента' : 'Failed to save component'));
        return;
      }

      const newCustomItem = {
        id: savedRow.type_key,
        dbId: savedRow.id,
        userId: savedRow.user_id,
        labelUa: nameUa,
        labelEn: nameEn,
        category: normCat,
        iconName: savedRow.icon_key,
        customIcon: svgCodeToCustomIcon(savedRow.svg_code),
        isCustom: true
      };

      setAvailableItems((prev) => [...prev, newCustomItem]);
      if (isRoleAllowed(newCustomItem.category, schemeType)) {
        setSelectedItems((prev) => [...prev, { ...newCustomItem, quantity: 1 }]);
      }

      setCustomItemNameUa('');
      setCustomItemNameEn('');
      setCustomUploadedSvg('');
      setCustomFileName('');
      setShowCustomModal(false);
    } catch (err) {
      alert(
        lang === 'ua'
          ? 'Сервер недоступний. Перевірте підключення до бекенду.'
          : 'Server unavailable. Please check backend connection.'
      );
    } finally {
      setIsSavingCustom(false);
    }
  };

  // Видалення власного елемента користувача з БД
  const handleDeleteCustomItem = async (itemObj, e) => {
    e.stopPropagation();
    const activeUserId = user?.id || user?.user_id;
    if (!activeUserId || !itemObj.dbId) return;

    const confirmMsg =
      lang === 'ua'
        ? `Видалити власний елемент «${getItemLabel(itemObj, lang)}»?`
        : `Delete custom component "${getItemLabel(itemObj, lang)}"?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/components/${itemObj.dbId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: activeUserId })
      });

      if (res.ok) {
        setAvailableItems((prev) => prev.filter((item) => item.id !== itemObj.id));
        setSelectedItems((prev) => prev.filter((item) => item.id !== itemObj.id));
      } else {
        const errData = await res.json();
        alert(errData.error || 'Не вдалося видалити елемент');
      }
    } catch {
      alert('Помилка з’єднання із сервером');
    }
  };

  const handleNextStep1 = () => {
    if (!schemeName.trim()) {
      alert(lang === 'ua' ? 'Введіть назву схеми!' : 'Please enter a scheme name!');
      return;
    }
    if (selectedItems.length === 0) {
      alert(lang === 'ua' ? 'Оберіть хоча б один елемент!' : 'Select at least one component!');
      return;
    }

    const expanded = [];
    selectedItems.forEach((item) => {
      const baseName = getItemLabel(item, lang);
      for (let i = 1; i <= item.quantity; i++) {
        expanded.push({
          uniqueId: `${item.id}_${i}`,
          displayName: item.quantity > 1 ? `${baseName} #${i}` : baseName,
          originalKey: item.id,
          iconName: item.iconName || item.category || item.id,
          category: normalizeCategory(item.category || item.id),
          customIcon: item.customIcon || null,
          quantityIndex: item.quantity > 1 ? i : undefined
        });
      }
    });

    setExpandedComponents(expanded);
    if (expanded.length > 0) {
      setFirstItem(expanded[0].uniqueId);
      setSecondItem(expanded.length > 1 ? expanded[1].uniqueId : expanded[0].uniqueId);
    }

    const validIds = new Set(expanded.map((e) => e.uniqueId));
    setConnections((prev) =>
      prev.filter((c) => validIds.has(c.source) && validIds.has(c.target))
    );

    setStep(2);
  };

  const handlePlacementChange = (newPlacement) => {
    setGenerationPlacement(newPlacement);
    setConnections((prev) =>
      prev.map((conn) => {
        const srcObj = expandedComponents.find((c) => c.uniqueId === conn.source);
        const tgtObj = expandedComponents.find((c) => c.uniqueId === conn.target);
        const resolved = resolveEdgeDirectionAndHandles(
          conn.source,
          conn.target,
          srcObj?.category,
          tgtObj?.category,
          newPlacement,
          solarConnectionMode,
          expandedComponents
        );
        return {
          ...conn,
          sourceHandle: resolved.sourceHandle,
          targetHandle: resolved.targetHandle,
          seriesRole: resolved.seriesRole
        };
      })
    );
  };

  const handleSolarModeChange = (newMode) => {
    setSolarConnectionMode(newMode);
    if (newMode === 'parallel') {
      if (connType === 'series') {
        setConnType('plus');
      }
      setConnections((prev) =>
        prev
          .filter((c) => {
            const sComp = expandedComponents.find((e) => e.uniqueId === c.source);
            const tComp = expandedComponents.find((e) => e.uniqueId === c.target);
            return !(
              normalizeCategory(sComp?.category) === 'solar' &&
              normalizeCategory(tComp?.category) === 'solar'
            );
          })
          .map((c) => ({ ...c, seriesRole: '' }))
      );
    }
  };

  const validateConnectionRule = (sourceComp, targetComp, lineTypeToCheck = connType) => {
    if (!sourceComp || !targetComp) {
      return {
        valid: false,
        reason: lang === 'ua' ? 'Компонент не знайдено.' : 'Component not found.'
      };
    }

    if (sourceComp.uniqueId === targetComp.uniqueId) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Неможливо з’єднати елемент сам із собою.'
          : 'Cannot connect a component to itself.'
      };
    }

    const srcCat = normalizeCategory(sourceComp.category);
    const tgtCat = normalizeCategory(targetComp.category);
    const normLine = normalizeLineType(lineTypeToCheck);

    if (srcCat === 'solar' && tgtCat === 'solar') {
      if (solarConnectionMode !== 'series') {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Помилка топології: сонячні панелі можна з’єднувати між собою лише при послідовному з’єднанні!'
            : 'Topology error: Solar panels can only be connected to each other in series mode!'
        };
      }

      if (normLine !== 'series') {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Помилка полярності: між сонячними панелями при послідовному з’єднанні ставиться «Послідовна перемичка (− → +)»!'
            : 'Polarity error: Use "Series Jumper (− → +)" between series solar panels!'
        };
      }

      const existingBetweenPanels = connections.filter(
        (c) =>
          (c.source === sourceComp.uniqueId && c.target === targetComp.uniqueId) ||
          (c.source === targetComp.uniqueId && c.target === sourceComp.uniqueId)
      );
      if (existingBetweenPanels.length >= 1) {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Між двома послідовними панелями прокладається лише одна перемичка!'
            : 'Only one jumper wire is allowed between two adjacent series panels!'
        };
      }

      return { valid: true };
    }

    if (normLine === 'series') {
      return {
        valid: false,
        reason: lang === 'ua'
          ? '«Послідовна перемичка (− → +)» використовується виключно між двома сонячними панелями!'
          : '"Series Jumper (− → +)" can only be used between two solar panels!'
      };
    }

    if (
      (srcCat === 'solar' && tgtCat === 'wind') ||
      (srcCat === 'wind' && tgtCat === 'solar')
    ) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Сонячні панелі та вітрогенератор не з’єднуються напряму між собою.'
          : 'Solar panels and wind turbines cannot be connected directly together.'
      };
    }

    if (srcCat === 'wind' && tgtCat === 'wind') {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Вітрогенератори не з’єднуються послідовно між собою.'
          : 'Wind turbines cannot be connected in series.'
      };
    }

    const isDcSide = (cat) => ['solar', 'wind', 'battery', 'controller'].includes(cat);
    const isAcGridSide = (cat) => ['grid', 'transformer'].includes(cat);

    if ((isDcSide(srcCat) && isAcGridSide(tgtCat)) || (isAcGridSide(srcCat) && isDcSide(tgtCat))) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Джерело постійного струму або АКБ не можна підключати напряму до мережі чи трансформатора без інвертора!'
          : 'DC sources or batteries cannot connect directly to the grid or transformer without an inverter!'
      };
    }

    if (
      (['solar', 'wind', 'controller'].includes(srcCat) && tgtCat === 'load') ||
      (srcCat === 'load' && ['solar', 'wind', 'controller'].includes(tgtCat))
    ) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Джерело DC або контролер не може живити навантаження напряму в обхід інвертора!'
          : 'DC sources or controllers cannot feed the load directly bypassing an inverter!'
      };
    }

    if (
      (srcCat === 'meter' && isDcSide(tgtCat)) ||
      (isDcSide(srcCat) && tgtCat === 'meter')
    ) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Лічильник встановлюється лише на боці змінного струму (після інвертора або трансформатора)!'
          : 'The meter must be placed on the AC side (after the inverter or transformer)!'
      };
    }

    if (srcCat === 'ground' || tgtCat === 'ground') {
      if (srcCat === 'ground' && tgtCat === 'ground') {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Неможливо з’єднати два контури заземлення між собою.'
            : 'Cannot connect two grounding nodes together.'
        };
      }

      if (normLine !== 'minus') {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Заземлення підключається виключно лінією «Мінус (DC-) / Нуль (N) / PE»!'
            : 'Grounding must only be connected using the "Negative (DC-) / Neutral (N) / PE" line!'
        };
      }

      const otherCat = srcCat === 'ground' ? tgtCat : srcCat;
      const allowedGroundTargets = [
        'inverter',
        'transformer',
        'controller',
        'battery',
        'solar',
        'wind',
        'generator',
        'switch',
        'panel'
      ];
      if (!allowedGroundTargets.includes(otherCat)) {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Заземлення підключається до корпусу силового обладнання.'
            : 'Grounding connects to power equipment.'
        };
      }

      const existingGroundPair = connections.some(
        (c) =>
          (c.source === sourceComp.uniqueId && c.target === targetComp.uniqueId) ||
          (c.source === targetComp.uniqueId && c.target === sourceComp.uniqueId)
      );
      if (existingGroundPair) {
        return {
          valid: false,
          reason: lang === 'ua'
            ? 'Заземлення до цього елемента вже підключено.'
            : 'Grounding is already connected to this component.'
        };
      }
    }

    const pairLines = connections.filter(
      (c) =>
        (c.source === sourceComp.uniqueId && c.target === targetComp.uniqueId) ||
        (c.source === targetComp.uniqueId && c.target === sourceComp.uniqueId)
    );

    if (pairLines.some((c) => normalizeLineType(c.type) === normLine)) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Така лінія живлення між цими вузлами вже додана!'
          : 'This power line between these nodes already exists!'
      };
    }

    if (pairLines.length >= 2) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Між двома елементами вже прокладено повний комплект ліній (+ та -).'
          : 'A complete pair of lines (+ and -) is already connected between these two components.'
      };
    }

    return { valid: true };
  };

  const handleAddConnection = () => {
    const srcObj = expandedComponents.find((c) => c.uniqueId === firstItem);
    const tgtObj = expandedComponents.find((c) => c.uniqueId === secondItem);
    const connObj = CONNECTION_TYPES.find((c) => c.id === connType);
    const connTypeName = getItemLabel(connObj, lang);

    const validation = validateConnectionRule(srcObj, tgtObj, connType);
    if (!validation.valid) {
      alert(validation.reason);
      return;
    }

    const resolved = resolveEdgeDirectionAndHandles(
      firstItem,
      secondItem,
      srcObj?.category,
      tgtObj?.category,
      generationPlacement,
      solarConnectionMode,
      expandedComponents
    );

    const resolvedSrcObj = expandedComponents.find((c) => c.uniqueId === resolved.source);
    const resolvedTgtObj = expandedComponents.find((c) => c.uniqueId === resolved.target);

    const newConn = {
      id: Date.now(),
      source: resolved.source,
      target: resolved.target,
      sourceName: resolvedSrcObj?.displayName || resolved.source,
      targetName: resolvedTgtObj?.displayName || resolved.target,
      type: normalizeLineType(connType),
      typeName: connTypeName,
      sourceHandle: resolved.sourceHandle,
      targetHandle: resolved.targetHandle,
      seriesRole: resolved.seriesRole
    };

    setConnections([...connections, newConn]);
  };

  const handleAutoConnect = () => {
    const autoPairs = buildAutoConnectionsForComponents(
      expandedComponents,
      solarConnectionMode,
      generationPlacement,
      lang
    );

    if (autoPairs.length === 0) {
      alert(
        lang === 'ua'
          ? 'Недостатньо сумісного обладнання для автоматичного з’єднання.'
          : 'Not enough compatible components for auto-connect.'
      );
      return;
    }

    setConnections(autoPairs);
  };

  const handleRemoveConnection = (id) => {
    setConnections(connections.filter((c) => c.id !== id));
  };

  const validateSchemeCompleteness = () => {
    if (connections.length === 0) {
      return {
        valid: false,
        reason: lang === 'ua'
          ? 'Додайте з’єднання між елементами схеми перед генерацією!'
          : 'Add connections between scheme components before generating!'
      };
    }

    const compById = new Map(expandedComponents.map((c) => [c.uniqueId, c]));
    const nodeLineTypes = new Map();
    expandedComponents.forEach((c) => {
      nodeLineTypes.set(c.uniqueId, new Set());
    });

    const pairMap = new Map();
    const solars = expandedComponents.filter((c) => normalizeCategory(c.category) === 'solar');
    const isSeriesSolar = solarConnectionMode === 'series' && solars.length > 1;

    connections.forEach((conn) => {
      const lt = normalizeLineType(conn.type);
      if (nodeLineTypes.has(conn.source)) nodeLineTypes.get(conn.source).add(lt);
      if (nodeLineTypes.has(conn.target)) nodeLineTypes.get(conn.target).add(lt);

      const pairKey = [conn.source, conn.target].sort().join('__');
      if (!pairMap.has(pairKey)) {
        pairMap.set(pairKey, {
          a: conn.source,
          b: conn.target,
          types: new Set()
        });
      }
      pairMap.get(pairKey).types.add(lt);
    });

    for (const [, info] of pairMap.entries()) {
      const compA = compById.get(info.a);
      const compB = compById.get(info.b);
      if (!compA || !compB) continue;

      const catA = normalizeCategory(compA.category);
      const catB = normalizeCategory(compB.category);

      if (catA === 'ground' || catB === 'ground') continue;
      if (isSeriesSolar && (catA === 'solar' || catB === 'solar')) continue;

      const hasPlus = info.types.has('plus');
      const hasMinus = info.types.has('minus');

      if (!hasPlus || !hasMinus) {
        const missingName = !hasPlus
          ? (lang === 'ua' ? 'Плюс (DC+) / Фаза (L)' : 'Positive (DC+) / Phase (L)')
          : (lang === 'ua' ? 'Мінус (DC-) / Нуль (N)' : 'Negative (DC-) / Neutral (N)');

        return {
          valid: false,
          reason: lang === 'ua'
            ? `Неповний електричний ланцюг між «${compA.displayName}» та «${compB.displayName}»: відсутня лінія ${missingName}!`
            : `Incomplete circuit between "${compA.displayName}" and "${compB.displayName}": missing ${missingName} line!`
        };
      }
    }

    for (const comp of expandedComponents) {
      const cat = normalizeCategory(comp.category);
      const attachedTypes = nodeLineTypes.get(comp.uniqueId) || new Set();

      if (attachedTypes.size === 0) {
        return {
          valid: false,
          reason: lang === 'ua'
            ? `Елемент «${comp.displayName}» не підключений до жодного іншого вузла схеми!`
            : `Component "${comp.displayName}" is not connected to any other node!`
        };
      }

      if (cat === 'ground') {
        if (!attachedTypes.has('minus')) {
          return {
            valid: false,
            reason: lang === 'ua'
              ? `Контур заземлення «${comp.displayName}» повинен бути підключений лінією PE / Мінус!`
              : `Grounding "${comp.displayName}" must be connected with a PE / Negative line!`
          };
        }
        continue;
      }

      if (isSeriesSolar && cat === 'solar') {
        continue;
      }

      if (!attachedTypes.has('plus') || !attachedTypes.has('minus')) {
        const missingPole = !attachedTypes.has('plus')
          ? (lang === 'ua' ? 'Плюс (+) / Фаза (L)' : 'Positive (+) / Phase (L)')
          : (lang === 'ua' ? 'Мінус (-) / Нуль (N)' : 'Negative (-) / Neutral (N)');

        return {
          valid: false,
          reason: lang === 'ua'
            ? `Помилка підключення «${comp.displayName}»: не може бути під’єднаний тільки один полюс! Додайте лінію ${missingPole}.`
            : `Connection error for "${comp.displayName}": cannot be connected with only one pole! Add the ${missingPole} line.`
        };
      }
    }

    return { valid: true };
  };

  const handleGenerate = async () => {
    const check = validateSchemeCompleteness();
    if (!check.valid) {
      alert(check.reason);
      return;
    }

    const componentsForLayout = expandedComponents.map((comp) => ({
      id: comp.uniqueId,
      name: comp.displayName,
      originalKey: comp.originalKey,
      iconName: comp.iconName,
      category: comp.category
    }));

    const layoutPositions = computeStructuredLayout(
      componentsForLayout,
      generationPlacement,
      solarConnectionMode
    );

    const payload = {
      name: schemeName,
      type: schemeType,
      userId: user ? user.id || user.user_id : null,
      generationPlacement,
      solarConnectionMode,
      lang,
      components: expandedComponents.map((comp, index) => {
        const pos = layoutPositions.get(comp.uniqueId) || {
          x: 150 + (index % 4) * 240,
          y: 120 + Math.floor(index / 4) * 220
        };
        return {
          id: comp.uniqueId,
          name: comp.displayName,
          originalKey: comp.originalKey,
          iconName: comp.iconName,
          category: comp.category,
          posX: pos.x,
          posY: pos.y
        };
      }),
      connections: connections.map((c) => ({
        source: c.source,
        target: c.target,
        type: c.type
      }))
    };

    try {
      const res = await fetch('http://localhost:5000/api/schemes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedSchemeId(data.schemeId);
      }
    } catch (err) {
      console.error('Offline mode or backend unreachable:', err);
    }

    const generatedNodes = payload.components.map((c) => {
      const originalObj = expandedComponents.find((e) => e.uniqueId === c.id);
      return {
        id: c.id,
        type: 'customTwinNode',
        data: {
          label: c.name,
          itemKey: c.originalKey,
          iconName: c.iconName,
          iconsRegistry,
          customIcon: originalObj?.customIcon || null,
          theme,
          lang,
          quantityIndex: originalObj?.quantityIndex
        },
        position: { x: c.posX, y: c.posY },
        draggable: true
      };
    });

    const defaultSrcHandle = generationPlacement === 'vertical' ? 'bottom' : 'right';
    const defaultTgtHandle = generationPlacement === 'vertical' ? 'top' : 'left';

    const rawEdges = connections.map((conn) => {
      const srcObj = expandedComponents.find((e) => e.uniqueId === conn.source);
      const tgtObj = expandedComponents.find((e) => e.uniqueId === conn.target);
      const resolved = resolveEdgeDirectionAndHandles(
        conn.source,
        conn.target,
        srcObj?.category,
        tgtObj?.category,
        generationPlacement,
        solarConnectionMode,
        expandedComponents
      );

      return {
        id: String(conn.id),
        source: resolved.source,
        target: resolved.target,
        sourceHandle: resolved.sourceHandle || defaultSrcHandle,
        targetHandle: resolved.targetHandle || defaultTgtHandle,
        animated: false,
        type: 'powerLineEdge',
        data: { lineType: conn.type, seriesRole: resolved.seriesRole },
        style: getEdgeStyle(conn.type, theme, resolved.seriesRole === 'jumper')
      };
    });

    setNodes(generatedNodes);
    setEdges(applyParallelOffsets(rawEdges, theme));
    setSvgSnapshot(null);
    setStep(3);
  };

  const onConnect = useCallback(
    (params) => {
      const srcObj = expandedComponents.find((c) => c.uniqueId === params.source);
      const tgtObj = expandedComponents.find((c) => c.uniqueId === params.target);
      const isSolarToSolar =
        normalizeCategory(srcObj?.category) === 'solar' &&
        normalizeCategory(tgtObj?.category) === 'solar';
      const effectiveLineType = isSolarToSolar ? 'series' : connType;

      const validation = validateConnectionRule(srcObj, tgtObj, effectiveLineType);
      if (!validation.valid) {
        alert(validation.reason);
        return;
      }

      const resolved = resolveEdgeDirectionAndHandles(
        params.source,
        params.target,
        srcObj?.category,
        tgtObj?.category,
        generationPlacement,
        solarConnectionMode,
        expandedComponents
      );

      const resolvedSrcObj = expandedComponents.find((c) => c.uniqueId === resolved.source);
      const resolvedTgtObj = expandedComponents.find((c) => c.uniqueId === resolved.target);

      const activeLineType = normalizeLineType(effectiveLineType);
      const newEdge = {
        id: `edge_${Date.now()}`,
        source: resolved.source,
        target: resolved.target,
        sourceHandle: resolved.sourceHandle,
        targetHandle: resolved.targetHandle,
        animated: false,
        type: 'powerLineEdge',
        data: { lineType: activeLineType, seriesRole: resolved.seriesRole },
        style: getEdgeStyle(activeLineType, theme, resolved.seriesRole === 'jumper')
      };

      setEdges((eds) => applyParallelOffsets(addEdge(newEdge, eds), theme));

      const connObj = CONNECTION_TYPES.find((c) => c.id === activeLineType);
      setConnections((prev) => [
        ...prev,
        {
          id: Date.now(),
          source: resolved.source,
          target: resolved.target,
          sourceName: resolvedSrcObj?.displayName || resolved.source,
          targetName: resolvedTgtObj?.displayName || resolved.target,
          type: activeLineType,
          typeName: getItemLabel(connObj, lang),
          sourceHandle: resolved.sourceHandle,
          targetHandle: resolved.targetHandle,
          seriesRole: resolved.seriesRole
        }
      ]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      setEdges,
      expandedComponents,
      connType,
      theme,
      lang,
      connections,
      solarConnectionMode,
      generationPlacement
    ]
  );

  const onEdgeUpdate = useCallback(
    (oldEdge, newConnection) => {
      setEdges((els) =>
        applyParallelOffsets(
          els.map((el) => (el.id === oldEdge.id ? { ...el, ...newConnection } : el)),
          theme
        )
      );
    },
    [setEdges, theme]
  );

  const handleCancelGeneration = () => {
    setStep(1);
    setSchemeName('');
    setSelectedTemplateId('');
    setSelectedItems([]);
    setConnections([]);
    setNodes([]);
    setEdges([]);
    setGeneratedSchemeId(null);
    setSvgSnapshot(null);
  };

  const handlePrevStep = () => {
    setStep((prev) => (prev > 1 ? prev - 1 : 1));
  };

  const escapeXml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const getPortCoordinates = (nodePos, handleId) => {
    const x = nodePos.x;
    const y = nodePos.y;
    switch (handleId) {
      case 'top':
        return { x: x + NODE_WIDTH / 2, y };
      case 'bottom':
        return { x: x + NODE_WIDTH / 2, y: y + NODE_HEIGHT };
      case 'left':
        return { x, y: y + NODE_HEIGHT / 2 };
      case 'right':
      default:
        return { x: x + NODE_WIDTH, y: y + NODE_HEIGHT / 2 };
    }
  };

  const capturePreviewSvg = () => {
    const isDark = theme === 'dark';
    const bgColor = isDark ? '#111827' : '#ffffff';
    const borderColor = isDark ? '#374151' : '#e5e7eb';
    const primaryText = isDark ? '#f9fafb' : '#111827';
    const secondaryText = isDark ? '#9ca3af' : '#6b7280';

    const marginX = 110;
    const headerHeight = 125;
    const footerHeight = 120;

    const validNodes = nodes.length > 0 ? nodes : [];
    let minX = 0;
    let minY = 0;
    let maxX = 800;
    let maxY = 420;

    if (validNodes.length > 0) {
      minX = Math.min(...validNodes.map((n) => n.position.x));
      minY = Math.min(...validNodes.map((n) => n.position.y));
      maxX = Math.max(...validNodes.map((n) => n.position.x + NODE_WIDTH));
      maxY = Math.max(...validNodes.map((n) => n.position.y + NODE_HEIGHT + 36));
    }

    const contentW = Math.max(760, maxX - minX);
    const contentH = Math.max(360, maxY - minY);
    const totalW = Math.round(contentW + marginX * 2);
    const totalH = Math.round(headerHeight + contentH + footerHeight);

    const offsetX = marginX + (contentW - (maxX - minX)) / 2 - minX;
    const offsetY = headerHeight + (contentH - (maxY - minY)) / 2 - minY;

    const mappedPositions = new Map();
    validNodes.forEach((n) => {
      mappedPositions.set(n.id, {
        x: Math.round(n.position.x + offsetX),
        y: Math.round(n.position.y + offsetY)
      });
    });

    const defaultSrcHandle = generationPlacement === 'vertical' ? 'bottom' : 'right';
    const defaultTgtHandle = generationPlacement === 'vertical' ? 'top' : 'left';

    const edgesMarkup = edges
      .map((edge) => {
        const sPos = mappedPositions.get(edge.source);
        const tPos = mappedPositions.get(edge.target);
        if (!sPos || !tPos) return '';

        const sHandle = edge.sourceHandle || defaultSrcHandle;
        const tHandle = edge.targetHandle || defaultTgtHandle;
        const p1 = getPortCoordinates(sPos, sHandle);
        const p2 = getPortCoordinates(tPos, tHandle);

        const seriesRole = edge.data?.seriesRole || '';
        const d = computeEdgeSvgPath({
          sx: p1.x,
          sy: p1.y,
          sourcePosition: sHandle,
          tx: p2.x,
          ty: p2.y,
          targetPosition: tHandle,
          offset: edge.data?.parallelOffset || 0,
          seriesRole
        });

        const lineType = normalizeLineType(edge.data?.lineType || edge.type);
        const strokeColor =
          seriesRole === 'jumper' || lineType === 'series'
            ? isDark
              ? '#9ca3af'
              : '#4b5563'
            : lineType === 'minus'
            ? isDark
              ? '#e5e7eb'
              : '#111827'
            : '#ef4444';

        return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
      })
      .join('\n');

    const nodesMarkup = validNodes
      .map((node) => {
        const pos = mappedPositions.get(node.id);
        if (!pos) return '';

        const label = escapeXml(node.data?.label || node.id);
        const customIcon = node.data?.customIcon;
        const iconDef =
          customIcon ||
          getIconByName(node.data?.iconName || node.data?.itemKey, iconsRegistry);

        let innerGraphic = '';

        if (iconDef?.type === 'image' && iconDef?.data) {
          innerGraphic = `
            <rect x="0" y="0" width="96" height="96" rx="8" fill="${isDark ? '#1f2937' : '#ffffff'}" stroke="${isDark ? '#4b5563' : '#CBD5E1'}" stroke-width="1" />
            <image href="${escapeXml(iconDef.data)}" x="4" y="4" width="88" height="88" preserveAspectRatio="xMidYMid meet" />
          `;
        } else {
          const vectorData =
            iconDef?.data && typeof iconDef.data === 'object' ? iconDef.data : iconDef;
          const isTransformer = vectorData?.name === 'transformer';

          const pathsSvg = (vectorData?.paths || []).map((p) => {
            if (typeof p === 'string') {
              return `<path d="${escapeXml(p)}" fill="none" stroke="${primaryText}" stroke-width="2" />`;
            }
            let fillAttr = p.fill ? ` fill="${escapeXml(p.fill)}"` : ' fill="none"';
            let strokeAttr =
              p.stroke && p.stroke !== 'none' ? ` stroke="${escapeXml(p.stroke)}"` : '';

            if (isDark) {
              if (p.fill === 'white' || p.fill === '#ffffff' || p.fill === '#FFFFFF') {
                fillAttr = ' fill="#1f2937"';
              }
              if (p.stroke === '#CBD5E1' || p.stroke === '#AAAAAA') {
                strokeAttr = ' stroke="#4b5563"';
              } else if (p.stroke === 'white' || p.stroke === '#ffffff') {
                strokeAttr = ' stroke="#1f2937"';
              }
            }

            const swAttr = p.strokeWidth ? ` stroke-width="${escapeXml(p.strokeWidth)}"` : '';
            const slcAttr = p.strokeLinecap ? ` stroke-linecap="${escapeXml(p.strokeLinecap)}"` : '';
            const sljAttr = p.strokeLinejoin ? ` stroke-linejoin="${escapeXml(p.strokeLinejoin)}"` : '';
            return `<path d="${escapeXml(p.d)}"${fillAttr}${strokeAttr}${swAttr}${slcAttr}${sljAttr} />`;
          });

          const rectsSvg = (vectorData?.rects || []).map((r) => {
            const fillAttr = r.fill ? ` fill="${escapeXml(r.fill)}"` : ' fill="none"';
            const strokeAttr =
              r.stroke && r.stroke !== 'none' ? ` stroke="${escapeXml(r.stroke)}"` : '';
            const swAttr = r.strokeWidth ? ` stroke-width="${escapeXml(r.strokeWidth)}"` : '';
            const rxAttr = r.rx ? ` rx="${escapeXml(r.rx)}"` : '';
            return `<rect x="${escapeXml(r.x)}" y="${escapeXml(r.y)}" width="${escapeXml(r.width)}" height="${escapeXml(r.height)}"${rxAttr}${fillAttr}${strokeAttr}${swAttr} />`;
          });

          const circlesSvg = (vectorData?.circles || []).map((c) => {
            const fillAttr = c.fill ? ` fill="${escapeXml(c.fill)}"` : ' fill="none"';
            const strokeAttr =
              c.stroke && c.stroke !== 'none' ? ` stroke="${escapeXml(c.stroke)}"` : '';
            const swAttr = c.strokeWidth ? ` stroke-width="${escapeXml(c.strokeWidth)}"` : '';
            return `<circle cx="${escapeXml(c.cx)}" cy="${escapeXml(c.cy)}" r="${escapeXml(c.r)}"${fillAttr}${strokeAttr}${swAttr} />`;
          });

          const linesSvg = (vectorData?.lines || []).map((l) => {
            const strokeAttr =
              l.stroke && l.stroke !== 'none' ? ` stroke="${escapeXml(l.stroke)}"` : '';
            const swAttr = l.strokeWidth ? ` stroke-width="${escapeXml(l.strokeWidth)}"` : '';
            return `<line x1="${escapeXml(l.x1)}" y1="${escapeXml(l.y1)}" x2="${escapeXml(l.x2)}" y2="${escapeXml(l.y2)}"${strokeAttr}${swAttr} />`;
          });

          if (isTransformer) {
            innerGraphic = [
              ...pathsSvg.slice(0, 2),
              ...rectsSvg,
              ...pathsSvg.slice(2),
              ...circlesSvg,
              ...linesSvg
            ].join('\n');
          } else {
            innerGraphic = [...pathsSvg, ...rectsSvg, ...circlesSvg, ...linesSvg].join('\n');
          }
        }

        return `
          <g transform="translate(${pos.x}, ${pos.y})">
            ${innerGraphic}
            <text x="48" y="114" text-anchor="middle" font-family="Courier New, monospace" font-size="12" font-weight="700" fill="${primaryText}">
              ${label}
            </text>
          </g>
        `;
      })
      .join('\n');

    const titleText = escapeXml(schemeName || 'Energy Scheme');
    const siteSubtitle =
      lang === 'ua'
        ? 'Генератор графічних схем електростанцій'
        : 'Power Plant Graphical Scheme Generator';
    const typeLabel = lang === 'ua' ? 'Тип станції' : 'Station Type';
    const dateStr = new Date().toLocaleDateString(lang === 'ua' ? 'uk-UA' : 'en-US');

    const legendPlusText =
      lang === 'ua'
        ? 'Червона лінія: Плюс (DC+) / Фаза (L)'
        : 'Red line: Positive (DC+) / Phase (L)';
    const legendMinusText =
      lang === 'ua'
        ? `${isDark ? 'Біла' : 'Чорна'} лінія: Мінус (DC-) / Нуль (N) / Заземлення (PE)`
        : `${isDark ? 'White' : 'Black'} line: Negative (DC-) / Neutral (N) / Ground (PE)`;
    const legendSeriesText =
      lang === 'ua'
        ? 'Сіра лінія: Послідовне з’єднання (перемичка)'
        : 'Gray line: Series connection (jumper)';

    const footerY = totalH - footerHeight + 16;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${totalW} ${totalH}" preserveAspectRatio="xMidYMid meet" style="max-width: 100vw; max-height: 100vh; display: block; margin: auto; background: ${bgColor};">
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${bgColor}" />

  <!-- Header -->
  <g transform="translate(32, 24)">
    <text x="0" y="21" font-family="Courier New, monospace" font-size="20" font-weight="800" fill="${primaryText}">Twins</text>
    <text x="0" y="39" font-family="Courier New, monospace" font-size="11" fill="${secondaryText}">${escapeXml(siteSubtitle)}</text>

    <text x="${totalW - 64}" y="22" text-anchor="end" font-family="Courier New, monospace" font-size="18" font-weight="700" fill="${primaryText}">${titleText}</text>
    <text x="${totalW - 64}" y="40" text-anchor="end" font-family="Courier New, monospace" font-size="12" fill="${secondaryText}">${escapeXml(typeLabel)}: ${escapeXml(schemeType)} | ${escapeXml(dateStr)}</text>
  </g>

  <line x1="32" y1="84" x2="${totalW - 32}" y2="84" stroke="${borderColor}" stroke-width="1.5" />

  <!-- Diagram Edges -->
  <g id="scheme-edges">
    ${edgesMarkup}
  </g>

  <!-- Diagram Nodes -->
  <g id="scheme-nodes">
    ${nodesMarkup}
  </g>

  <!-- Legend Footer -->
  <line x1="32" y1="${footerY}" x2="${totalW - 32}" y2="${footerY}" stroke="${borderColor}" stroke-width="1" />
  <g transform="translate(32, ${footerY + 26})">
    <line x1="0" y1="0" x2="36" y2="0" stroke="#ef4444" stroke-width="3" stroke-linecap="round" />
    <text x="46" y="4" font-family="Courier New, monospace" font-size="12" font-weight="600" fill="${primaryText}">${escapeXml(legendPlusText)}</text>

    <line x1="0" y1="24" x2="36" y2="24" stroke="${isDark ? '#e5e7eb' : '#111827'}" stroke-width="3" stroke-linecap="round" />
    <text x="46" y="28" font-family="Courier New, monospace" font-size="12" font-weight="600" fill="${primaryText}">${escapeXml(legendMinusText)}</text>

    <line x1="0" y1="48" x2="36" y2="48" stroke="${isDark ? '#9ca3af' : '#4b5563'}" stroke-width="3" stroke-linecap="round" />
    <text x="46" y="52" font-family="Courier New, monospace" font-size="12" font-weight="600" fill="${primaryText}">${escapeXml(legendSeriesText)}</text>
  </g>
</svg>`;
  };

  const handleGoToStep4 = () => {
    setIsExportingSvg(true);
    try {
      const svgString = capturePreviewSvg();
      setSvgSnapshot(svgString);
    } catch (err) {
      console.error('Error building SVG snapshot:', err);
    } finally {
      setIsExportingSvg(false);
      setStep(4);
    }
  };

  const handleDownloadJson = () => {
    const exportData = {
      schemeId: generatedSchemeId,
      name: schemeName,
      type: schemeType,
      placement: generationPlacement,
      solarConnectionMode,
      components: nodes.map((n) => ({
        id: n.id,
        label: n.data.label,
        itemKey: n.data.itemKey,
        iconName: n.data.iconName,
        position: n.position
      })),
      connections: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
        lineType: e.data?.lineType || 'plus'
      }))
    };

    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${schemeName.trim() ? schemeName.trim().replace(/\s+/g, '_') : 'scheme'}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDownloadSvg = () => {
    const svgContent = svgSnapshot || capturePreviewSvg();
    if (!svgContent) {
      alert(lang === 'ua' ? 'Не вдалося сформувати SVG!' : 'Failed to generate SVG!');
      return;
    }

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `${
      schemeName.trim() ? schemeName.trim().replace(/\s+/g, '_') : 'scheme'
    }.svg`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="App">
      <header className="header">
        <div className="header-left">
          <button
            type="button"
            className="burger-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Menu"
          >
            ☰
          </button>

          <button type="button" className="logo-btn" onClick={() => handleNavClick('home')}>
            <span>Twins</span>
          </button>

          <nav className="desktop-nav">
            <button
              type="button"
              className={currentPage === 'home' ? 'active' : ''}
              onClick={() => handleNavClick('home')}
            >
              {lang === 'ua' ? 'Головна' : 'Home'}
            </button>
            <button
              type="button"
              className={currentPage === 'create' ? 'active' : ''}
              onClick={() => handleNavClick('create')}
            >
              {lang === 'ua' ? 'Створення' : 'Create'}
            </button>
            <button
              type="button"
              className={currentPage === 'library' ? 'active' : ''}
              onClick={() => handleNavClick('library')}
            >
              {lang === 'ua' ? 'Бібліотека' : 'Library'}
            </button>
            {user && user.role === 'admin' && (
              <button
                type="button"
                className={currentPage === 'admin' ? 'active' : ''}
                onClick={() => handleNavClick('admin')}
              >
                {lang === 'ua' ? 'Адмін-панель' : 'Admin Panel'}
              </button>
            )}
          </nav>
        </div>

        <div className="header-right">
          <div className="lang-switcher">
            <button
              type="button"
              className={lang === 'ua' ? 'active' : ''}
              onClick={() => setLang('ua')}
            >
              UA
            </button>
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>

          <div className="theme-switch-wrapper" title={theme === 'light' ? 'Темна тема' : 'Світла тема'}>
            <label className="theme-switch">
              <input
                type="checkbox"
                checked={theme === 'dark'}
                onChange={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              />
              <span className="slider">
                <span className="slider-icon">☀️</span>
                <span className="slider-icon">🌙</span>
              </span>
            </label>
          </div>

          {user ? (
            <div className="user-info">
              <span className="user-badge"> {user.username}</span>
              <button type="button" onClick={handleLogout} className="logout-btn">
                {lang === 'ua' ? 'Вийти' : 'Logout'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('auth')}
              className="login-btn"
            >
              {lang === 'ua' ? 'Увійти' : 'Login'}
            </button>
          )}
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="side-menu-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="side-menu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={currentPage === 'home' ? 'active' : ''}
              onClick={() => handleNavClick('home')}
            >
              {lang === 'ua' ? 'Головна' : 'Home'}
            </button>
            <button
              type="button"
              className={currentPage === 'create' ? 'active' : ''}
              onClick={() => handleNavClick('create')}
            >
              {lang === 'ua' ? 'Створення' : 'Create'}
            </button>
            <button
              type="button"
              className={currentPage === 'library' ? 'active' : ''}
              onClick={() => handleNavClick('library')}
            >
              {lang === 'ua' ? 'Бібліотека' : 'Library'}
            </button>
            {user && user.role === 'admin' && (
              <button
                type="button"
                className={currentPage === 'admin' ? 'active' : ''}
                onClick={() => handleNavClick('admin')}
              >
                {lang === 'ua' ? 'Адмін-панель' : 'Admin Panel'}
              </button>
            )}
          </div>
        </div>
      )}

      {currentPage === 'home' && (
        <Home lang={lang} onStart={() => handleNavClick('create')} />
      )}

      {currentPage === 'auth' && (
        <Auth
          lang={lang}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {currentPage === 'admin' && (
        <AdminPanel lang={lang} onOpenScheme={handleOpenSavedScheme} />
      )}

      {currentPage === 'library' && (
        <Library
          lang={lang}
          user={user}
          onCreateNew={() => {
            setStep(1);
            setSelectedTemplateId('');
            setSelectedItems([]);
            setConnections([]);
            setSchemeName('');
            handleNavClick('create');
          }}
          onLoadScheme={handleOpenSavedScheme}
        />
      )}

      {currentPage === 'create' && (
        <div className="container">
          <div className="stepper">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`step-circle ${step === num ? 'active' : ''} ${
                  step > num ? 'completed' : ''
                }`}
              >
                {num}
              </div>
            ))}
          </div>

          {step === 1 && (
            <div className="step-container">
              <div className="form-row">
                <label>{lang === 'ua' ? 'Назва схеми:' : 'Scheme Name:'}</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder={lang === 'ua' ? 'Наприклад: СЕС Будинок 15 кВт' : 'e.g. Home Solar 15 kW'}
                  value={schemeName}
                  onChange={(e) => setSchemeName(e.target.value)}
                />
              </div>

              <div className="form-row">
                <label>{lang === 'ua' ? 'Тип станції:' : 'Station Type:'}</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="schemeType"
                      value="Solar"
                      checked={schemeType === 'Solar'}
                      onChange={() => handleSchemeTypeChange('Solar')}
                    />
                    {lang === 'ua' ? 'Сонячна станція (СЕС)' : 'Solar Power Plant'}
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="schemeType"
                      value="Wind"
                      checked={schemeType === 'Wind'}
                      onChange={() => handleSchemeTypeChange('Wind')}
                    />
                    {lang === 'ua' ? 'Вітрова станція (ВЕС)' : 'Wind Power Plant'}
                  </label>
                </div>
              </div>

              <div className="form-row">
                <label>
                  {lang === 'ua'
                    ? 'Типовий шаблон схеми (необов’язково):'
                    : 'Preset Scheme Template (optional):'}
                </label>
                <select
                  className="select-dropdown"
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                >
                  <option value="">
                    {lang === 'ua' ? '-- Ручний вибір обладнання --' : '-- Manual Equipment Selection --'}
                  </option>
                  {PRESET_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {lang === 'ua' ? tpl.titleUa : tpl.titleEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="section-header-row">
                <span className="section-subtitle">
                  {lang === 'ua' ? 'Оберіть елементи:' : 'Select Elements:'}
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={handleOpenCustomModal}
                  title={
                    !user
                      ? lang === 'ua'
                        ? 'Увійдіть в акаунт, щоб додавати власні елементи'
                        : 'Log in to add custom elements'
                      : ''
                  }
                >
                  + {lang === 'ua' ? 'Додати свій елемент' : 'Add Custom Item'}
                </button>
              </div>

              <div className="items-grid">
                {visibleAvailableItems.map((item) => {
                  const selectedItem = selectedItems.find((i) => i.id === item.id);
                  const isChecked = !!selectedItem;
                  return (
                    <div
                      key={item.id}
                      className={`item-card ${isChecked ? 'selected' : ''}`}
                    >
                      <label className="item-checkbox-label">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleCheckboxChange(item)}
                        />
                        {getItemLabel(item, lang)}
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isChecked && (
                          <input
                            type="number"
                            min="1"
                            max="50"
                            className="qty-input"
                            value={selectedItem.quantity}
                            onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                          />
                        )}
                        {item.isCustom && (
                          <button
                            type="button"
                            className="btn-remove"
                            onClick={(e) => handleDeleteCustomItem(item, e)}
                            title={lang === 'ua' ? 'Видалити власний елемент' : 'Delete custom element'}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="step-actions">
                <button type="button" onClick={handleCancelGeneration} className="btn-cancel">
                  {lang === 'ua' ? 'Скасувати' : 'Cancel'}
                </button>
                <button type="button" onClick={handleNextStep1} className="btn-primary">
                  {lang === 'ua' ? 'Далі' : 'Next'}
                </button>
              </div>
            </div>
          )}

          {showCustomModal && user && (
            <div className="modal-overlay" onClick={() => setShowCustomModal(false)}>
              <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <h3 className="modal-title">
                  {lang === 'ua' ? 'Новий елемент обладнання' : 'New Equipment Component'}
                </h3>

                <form onSubmit={handleCreateCustomItem} className="modal-form">
                  <div className="select-box">
                    <label>{lang === 'ua' ? 'Назва (українською):' : 'Name (Ukrainian):'}</label>
                    <input
                      type="text"
                      required
                      className="input-field"
                      placeholder="Наприклад: Дизель-генератор"
                      value={customItemNameUa}
                      onChange={(e) => setCustomItemNameUa(e.target.value)}
                    />
                  </div>

                  <div className="select-box">
                    <label>{lang === 'ua' ? 'Назва (англійською):' : 'Name (English):'}</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Diesel Generator"
                      value={customItemNameEn}
                      onChange={(e) => setCustomItemNameEn(e.target.value)}
                    />
                  </div>

                  <div className="select-box">
                    <label>{lang === 'ua' ? 'Роль у схемі (для топології):' : 'Topology Role:'}</label>
                    <select
                      className="select-dropdown"
                      value={customItemCategory}
                      onChange={(e) => setCustomItemCategory(e.target.value)}
                    >
                      <option value="solar">{lang === 'ua' ? 'Джерело генерації (СЕС)' : 'Solar Generator'}</option>
                      <option value="wind">{lang === 'ua' ? 'Джерело генерації (ВЕС)' : 'Wind Generator'}</option>
                      <option value="generator">{lang === 'ua' ? 'Резервний генератор' : 'Backup Generator'}</option>
                      <option value="controller">{lang === 'ua' ? 'Контролер' : 'Controller'}</option>
                      <option value="battery">{lang === 'ua' ? 'Накопичувач (АКБ)' : 'Battery Storage'}</option>
                      <option value="inverter">{lang === 'ua' ? 'Перетворювач / Інвертор' : 'Inverter / Converter'}</option>
                      <option value="switch">{lang === 'ua' ? 'Вимикач / АВР' : 'Switch / Breaker'}</option>
                      <option value="panel">{lang === 'ua' ? 'Розподільчий щит' : 'Distribution Panel'}</option>
                      <option value="transformer">{lang === 'ua' ? 'Трансформатор' : 'Transformer'}</option>
                      <option value="meter">{lang === 'ua' ? 'Вимірювання / Лічильник' : 'Metering'}</option>
                      <option value="ground">{lang === 'ua' ? 'Заземлення / Захист' : 'Grounding / Protection'}</option>
                      <option value="load">{lang === 'ua' ? 'Навантаження / Споживач' : 'Load / Consumer'}</option>
                      <option value="grid">{lang === 'ua' ? 'Мережа' : 'Grid'}</option>
                    </select>
                  </div>

                  <div className="select-box">
                    <label>{lang === 'ua' ? 'Іконка компонента:' : 'Component Icon:'}</label>
                    <div className="radio-group" style={{ marginBottom: '6px' }}>
                      <label className="radio-label">
                        <input
                          type="radio"
                          checked={customIconMode === 'preset'}
                          onChange={() => setCustomIconMode('preset')}
                        />
                        {lang === 'ua' ? 'З бібліотеки' : 'From Library'}
                      </label>
                      <label className="radio-label">
                        <input
                          type="radio"
                          checked={customIconMode === 'upload'}
                          onChange={() => setCustomIconMode('upload')}
                        />
                        {lang === 'ua' ? 'Завантажити SVG/PNG' : 'Upload SVG/PNG'}
                      </label>
                    </div>

                    {customIconMode === 'preset' ? (
                      <select
                        className="select-dropdown"
                        value={customPresetIcon}
                        onChange={(e) => setCustomPresetIcon(e.target.value)}
                      >
                        <option value="solar">Solar Panel</option>
                        <option value="wind">Wind Turbine</option>
                        <option value="generator">Generator</option>
                        <option value="controller">Charge Controller</option>
                        <option value="battery">Battery</option>
                        <option value="inverter">Inverter</option>
                        <option value="switch">Switch / Breaker</option>
                        <option value="panel">Distribution Panel</option>
                        <option value="transformer">Transformer</option>
                        <option value="meter">Smart Meter</option>
                        <option value="ground">Grounding</option>
                        <option value="load">Load</option>
                        <option value="grid">Grid</option>
                      </select>
                    ) : (
                      <div className="custom-file-upload">
                        <label className="file-upload-btn">
                          <span>{lang === 'ua' ? 'Обрати файл...' : 'Choose file...'}</span>
                          <input
                            type="file"
                            className="hidden-file-input"
                            accept=".svg,.png,.jpg,.jpeg,image/svg+xml,image/png"
                            onChange={handleCustomSvgUpload}
                          />
                        </label>
                        {customFileName && (
                          <span className="file-upload-name">{customFileName}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="step-actions" style={{ marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => setShowCustomModal(false)}
                      disabled={isSavingCustom}
                    >
                      {lang === 'ua' ? 'Скасувати' : 'Cancel'}
                    </button>
                    <button type="submit" className="btn-primary" disabled={isSavingCustom}>
                      {isSavingCustom
                        ? lang === 'ua'
                          ? 'Збереження...'
                          : 'Saving...'
                        : lang === 'ua'
                        ? 'Зберегти елемент'
                        : 'Save Component'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-container">
              <div className="form-row">
                <label>
                  {lang === 'ua' ? 'Орієнтація схеми при генерації:' : 'Scheme Orientation:'}
                </label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="generationPlacement"
                      value="horizontal"
                      checked={generationPlacement === 'horizontal'}
                      onChange={() => handlePlacementChange('horizontal')}
                    />
                    {lang === 'ua' ? 'Горизонтальна (Зліва направо)' : 'Horizontal (Left to Right)'}
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="generationPlacement"
                      value="vertical"
                      checked={generationPlacement === 'vertical'}
                      onChange={() => handlePlacementChange('vertical')}
                    />
                    {lang === 'ua' ? 'Вертикальна (Зверху вниз)' : 'Vertical (Top to Bottom)'}
                  </label>
                </div>
              </div>

              {solarCountInExpanded > 1 && (
                <div className="form-row">
                  <label>
                    {lang === 'ua'
                      ? 'Схема з’єднання сонячних панелей:'
                      : 'Solar Panels Connection Mode:'}
                  </label>
                  <div className="radio-group">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="solarConnectionMode"
                        value="parallel"
                        checked={solarConnectionMode === 'parallel'}
                        onChange={() => handleSolarModeChange('parallel')}
                      />
                      {lang === 'ua'
                        ? 'Паралельне з’єднання'
                        : 'Parallel connection'}
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="solarConnectionMode"
                        value="series"
                        checked={solarConnectionMode === 'series'}
                        onChange={() => handleSolarModeChange('series')}
                      />
                      {lang === 'ua'
                        ? 'Послідовне з’єднання панелей'
                        : 'Series panel connection'}
                    </label>
                  </div>
                </div>
              )}

              <div className="connection-builder">
                <select
                  className="select-dropdown"
                  value={firstItem}
                  onChange={(e) => setFirstItem(e.target.value)}
                >
                  {expandedComponents.map((comp) => (
                    <option key={comp.uniqueId} value={comp.uniqueId}>
                      {comp.displayName}
                    </option>
                  ))}
                </select>

                <select
                  className="select-dropdown"
                  value={connType}
                  onChange={(e) => setConnType(e.target.value)}
                >
                  {availableConnectionTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {getItemLabel(type, lang)}
                    </option>
                  ))}
                </select>

                <select
                  className="select-dropdown"
                  value={secondItem}
                  onChange={(e) => setSecondItem(e.target.value)}
                >
                  {expandedComponents.map((comp) => (
                    <option key={comp.uniqueId} value={comp.uniqueId}>
                      {comp.displayName}
                    </option>
                  ))}
                </select>

                <button type="button" onClick={handleAddConnection} className="btn-primary">
                  {lang === 'ua' ? 'Додати з’єднання' : 'Add Connection'}
                </button>

                <button type="button" onClick={handleAutoConnect} className="btn-secondary">
                  {lang === 'ua' ? 'Авто-з’єднання' : 'Auto-Connect'}
                </button>
              </div>

              <ul className="connections-list">
                {connections.length === 0 ? (
                  <li style={{ opacity: 0.75, fontSize: '14px' }}>
                    {lang === 'ua'
                      ? 'З’єднання ще не додані. Оберіть елементи вище або натисніть «Авто-з’єднання».'
                      : 'No connections yet. Select elements above or click "Auto-Connect".'}
                  </li>
                ) : (
                  connections.map((conn) => {
                    const normType = normalizeLineType(conn.type);
                    const pillColor =
                      normType === 'series'
                        ? '#4b5563'
                        : normType === 'minus'
                        ? '#1f2937'
                        : '#ef4444';
                    return (
                      <li key={conn.id} className="connection-item">
                        <span>
                          <strong>{conn.sourceName}</strong> ➔{' '}
                          <span
                            className="line-type-pill"
                            style={{ backgroundColor: pillColor }}
                          >
                            {conn.typeName}
                          </span>{' '}
                          ➔ <strong>{conn.targetName}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveConnection(conn.id)}
                          className="btn-remove"
                        >
                          ✕
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>

              <div className="step-actions">
                <button type="button" onClick={handlePrevStep} className="btn-secondary">
                  {lang === 'ua' ? 'Назад' : 'Back'}
                </button>
                <button type="button" onClick={handleCancelGeneration} className="btn-cancel">
                  {lang === 'ua' ? 'Скасувати' : 'Cancel'}
                </button>
                <button type="button" onClick={handleGenerate} className="btn-primary">
                  {lang === 'ua' ? 'Згенерувати схему' : 'Generate Scheme'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-container">
              <div className="legend-bar">
                <strong>{lang === 'ua' ? 'Умовні позначення ліній:' : 'Line Legend:'}</strong>
                <div className="legend-items">
                  <span className="legend-item">
                    <span className="legend-swatch" style={{ backgroundColor: '#ef4444' }} />
                    {lang === 'ua'
                      ? 'Червона — Плюс (DC+) / Фаза (L)'
                      : 'Red — Positive (DC+) / Phase (L)'}
                  </span>
                  <span className="legend-item">
                    <span
                      className="legend-swatch"
                      style={{ backgroundColor: theme === 'dark' ? '#e5e7eb' : '#111827' }}
                    />
                    {lang === 'ua'
                      ? `${theme === 'dark' ? 'Біла' : 'Чорна'} — Мінус (DC-) / Нуль (N) / Заземлення (PE)`
                      : `${theme === 'dark' ? 'White' : 'Black'} — Negative (DC-) / Neutral (N) / Ground (PE)`}
                  </span>
                  <span className="legend-item">
                    <span
                      className="legend-swatch"
                      style={{ backgroundColor: theme === 'dark' ? '#9ca3af' : '#4b5563' }}
                    />
                    {lang === 'ua'
                      ? 'Сіра — Послідовна перемичка (− → +)'
                      : 'Gray — Series Jumper (− → +)'}
                  </span>
                </div>
              </div>

              <div className="flow-wrapper">
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={onConnect}
                  onEdgeUpdate={onEdgeUpdate}
                  nodeTypes={nodeTypes}
                  edgeTypes={edgeTypes}
                  fitView
                >
                  <Background color={theme === 'dark' ? '#374151' : '#e5e7eb'} gap={20} />
                  <Controls />
                </ReactFlow>
              </div>

              <div className="step-actions">
                <button type="button" onClick={handlePrevStep} className="btn-secondary">
                  {lang === 'ua' ? 'Назад' : 'Back'}
                </button>
                <button type="button" onClick={handleCancelGeneration} className="btn-cancel">
                  {lang === 'ua' ? 'Скасувати' : 'Cancel'}
                </button>
                <button type="button" onClick={handleGoToStep4} className="btn-primary">
                  {lang === 'ua' ? 'Експорт' : 'Export'}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="step-container export-container">
              <h2>
                {lang === 'ua'
                  ? `Схема «${schemeName}» готова!`
                  : `Scheme "${schemeName}" is ready!`}
              </h2>

              {(svgSnapshot || capturePreviewSvg()) && (
                <div
                  className="svg-preview-box"
                  style={{ marginBottom: '28px' }}
                  dangerouslySetInnerHTML={{
                    __html: (svgSnapshot || capturePreviewSvg()).replace(
                      '<svg ',
                      '<svg style="max-width: 100%; height: auto; display: block;" '
                    )
                  }}
                />
              )}

              <div className="export-cards-grid">
                <div className="export-card">
                  <h3>JSON</h3>
                  <p>
                    {lang === 'ua'
                      ? 'Структурований файл даних схеми з координатами та зв’язками'
                      : 'Structured scheme data file with coordinates and connections'}
                  </p>
                  <button type="button" onClick={handleDownloadJson} className="btn-primary">
                    {lang === 'ua' ? 'Завантажити JSON' : 'Download JSON'}
                  </button>
                </div>

                <div className="export-card">
                  <h3>SVG</h3>
                  <p>
                    {lang === 'ua'
                      ? 'Векторне креслення високої якості з умовними позначеннями'
                      : 'High-quality vector diagram with legend'}
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="btn-primary"
                    disabled={isExportingSvg}
                  >
                    {lang === 'ua' ? 'Завантажити SVG' : 'Download SVG'}
                  </button>
                </div>
              </div>

              <div className="step-actions" style={{ justifyContent: 'center' }}>
                <button type="button" onClick={handlePrevStep} className="btn-secondary">
                  {lang === 'ua' ? 'Повернутися до перегляду' : 'Back to Preview'}
                </button>
                <button type="button" onClick={handleCancelGeneration} className="btn-primary">
                  {lang === 'ua' ? 'Створити нову схему' : 'Create New Scheme'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;