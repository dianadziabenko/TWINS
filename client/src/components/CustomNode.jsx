import React from 'react';
import { Handle, Position } from 'reactflow';
import { getIconByName } from '../iconsRegistry';

function CustomNode({ data }) {
  const { label, itemKey, iconName, customIcon, theme } = data;
  const isDark = theme === 'dark';

  const resolvedIcon =
    customIcon || getIconByName(iconName || itemKey, data.iconsRegistry || {});

  const renderVectorIcon = (def) => {
    const vectorData = def?.data && typeof def.data === 'object' ? def.data : def;
    const viewBox = vectorData?.viewBox || '0 0 96 96';
    const isTransformer = vectorData?.name === 'transformer';

    const pathElements = (vectorData?.paths || []).map((p, idx) => {
      if (typeof p === 'string') {
        return <path key={`p_${idx}`} d={p} fill="none" stroke="currentColor" strokeWidth="2" />;
      }

      let fill = p.fill ?? 'none';
      let stroke = p.stroke && p.stroke !== 'none' ? p.stroke : undefined;

      if (isDark) {
        if (fill === 'white' || fill === '#ffffff' || fill === '#FFFFFF') {
          fill = '#1f2937';
        }
        if (stroke === '#CBD5E1' || stroke === '#AAAAAA') {
          stroke = '#4b5563';
        } else if (stroke === 'white' || stroke === '#ffffff') {
          stroke = '#1f2937';
        }
      }

      return (
        <path
          key={`p_${idx}`}
          d={p.d}
          fill={fill}
          stroke={stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap={p.strokeLinecap}
          strokeLinejoin={p.strokeLinejoin}
        />
      );
    });

    const rectElements = (vectorData?.rects || []).map((r, idx) => (
      <rect
        key={`r_${idx}`}
        x={r.x}
        y={r.y}
        width={r.width}
        height={r.height}
        rx={r.rx || 0}
        fill={r.fill ?? 'none'}
        stroke={r.stroke && r.stroke !== 'none' ? r.stroke : undefined}
        strokeWidth={r.strokeWidth}
      />
    ));

    const circleElements = (vectorData?.circles || []).map((c, idx) => (
      <circle
        key={`c_${idx}`}
        cx={c.cx}
        cy={c.cy}
        r={c.r}
        fill={c.fill ?? 'none'}
        stroke={c.stroke && c.stroke !== 'none' ? c.stroke : undefined}
        strokeWidth={c.strokeWidth}
      />
    ));

    const lineElements = (vectorData?.lines || []).map((l, idx) => (
      <line
        key={`l_${idx}`}
        x1={l.x1}
        y1={l.y1}
        x2={l.x2}
        y2={l.y2}
        stroke={l.stroke && l.stroke !== 'none' ? l.stroke : undefined}
        strokeWidth={l.strokeWidth}
      />
    ));

    return (
      <svg
        width="96"
        height="96"
        viewBox={viewBox}
        fill="none"
        style={{ display: 'block', width: '96px', height: '96px', flexShrink: 0 }}
      >
        {isTransformer ? (
          <>
            {pathElements.slice(0, 2)}
            {rectElements}
            {pathElements.slice(2)}
            {circleElements}
            {lineElements}
          </>
        ) : (
          <>
            {pathElements}
            {rectElements}
            {circleElements}
            {lineElements}
          </>
        )}
      </svg>
    );
  };

  return (
    <div
      className={`twin-clean-node ${isDark ? 'dark' : 'light'}`}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: 'transparent',
        border: 'none',
        padding: 0,
        margin: 0
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        style={{ background: '#2563EB', width: 8, height: 8, border: '1.5px solid #fff' }}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        style={{ top: '48px', background: '#2563EB', width: 8, height: 8, border: '1.5px solid #fff' }}
      />

      {resolvedIcon?.type === 'image' && resolvedIcon?.data ? (
        <img
          src={resolvedIcon.data}
          alt={label}
          style={{
            display: 'block',
            width: '96px',
            height: '96px',
            objectFit: 'contain',
            borderRadius: '8px',
            background: isDark ? '#1f2937' : '#ffffff',
            border: `1px solid ${isDark ? '#4b5563' : '#CBD5E1'}`
          }}
        />
      ) : (
        renderVectorIcon(resolvedIcon)
      )}

      <div
        style={{
          marginTop: '6px',
          fontSize: '12px',
          fontWeight: 600,
          lineHeight: 1.2,
          color: isDark ? '#f3f4f6' : '#1f2937',
          background: isDark ? 'rgba(17, 24, 39, 0.85)' : 'rgba(255, 255, 255, 0.9)',
          padding: '2px 6px',
          borderRadius: '4px',
          whiteSpace: 'nowrap',
          textAlign: 'center',
          pointerEvents: 'none'
        }}
      >
        {label}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="right"
        style={{ top: '48px', background: '#2563EB', width: 8, height: 8, border: '1.5px solid #fff' }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        style={{ top: '96px', background: '#2563EB', width: 8, height: 8, border: '1.5px solid #fff' }}
      />
    </div>
  );
}

export default CustomNode;