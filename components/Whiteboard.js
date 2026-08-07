import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useIdentity } from '../lib/useIdentity';
import { initials } from '../lib/identity';
import { useIsMobile } from '../lib/useIsMobile';
import { IconPen, IconEraser, IconLine, IconRect, IconCircle, IconTriangle, IconArrowTool, IconText, IconUndo, IconRedo, IconTrash, IconPalette } from './icons';

const COLORS = [
  '#17102b', '#7c3aed', '#ec4899', '#06b6d4',
  '#f59e0b', '#ef4444', '#22c55e', '#6366f1',
  '#f97316', '#d946ef', '#14b8a6', '#0ea5e9',
];
const TOOLS = [
  { id: 'pen', label: 'Pen (P)', Icon: IconPen },
  { id: 'eraser', label: 'Eraser (E)', Icon: IconEraser },
  { id: 'line', label: 'Line (L)', Icon: IconLine },
  { id: 'rect', label: 'Rectangle (R)', Icon: IconRect },
  { id: 'ellipse', label: 'Ellipse (O)', Icon: IconCircle },
  { id: 'triangle', label: 'Triangle', Icon: IconTriangle },
  { id: 'arrow', label: 'Arrow (A)', Icon: IconArrowTool },
  { id: 'text', label: 'Text (T)', Icon: IconText },
];
// Shape tools share one bounding-box interaction (drag from start to end)
// and one row.type value each — the tool id doubles as the stored row type.
const SHAPE_TOOLS = ['line', 'rect', 'ellipse', 'triangle', 'arrow'];
const SHORTCUT_MAP = { p: 'pen', e: 'eraser', l: 'line', r: 'rect', o: 'ellipse', a: 'arrow', t: 'text' };
const CURSOR_THROTTLE_MS = 40;

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Whiteboard({ roomId }) {
  const [identity] = useIdentity();
  const mainCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const mainCtxRef = useRef(null);
  const overlayCtxRef = useRef(null);

  const drawingRef = useRef(false);
  const shapeStartRef = useRef(null);
  const currentStrokeRef = useRef(null);
  const lastPointRef = useRef(null);
  const rowsRef = useRef([]); // every persisted row currently on the board, for redraws
  const channelRef = useRef(null);
  const userIdRef = useRef(genId());
  const identityRef = useRef(identity);
  const lastCursorSentRef = useRef(0);
  const presenceRef = useRef(null);
  const activePointerIdRef = useRef(null); // ignores extra fingers/palm touches on Android

  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(COLORS[0]);
  const [lineWidth, setLineWidth] = useState(3);
  const [eraserWidth, setEraserWidth] = useState(20);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const styleRef = useRef(null);
  const isMobile = useIsMobile();
  const [cursors, setCursors] = useState({}); // { [userId]: { x, y, name, color } }
  const [textEditor, setTextEditor] = useState(null); // { x, y }
  const [textValue, setTextValue] = useState('');

  const toolRef = useRef(tool);
  const colorRef = useRef(color);
  const widthRef = useRef(lineWidth);
  const eraserWidthRef = useRef(eraserWidth);
  const redoStackRef = useRef([]); // rows undone locally, most-recently-undone last
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { widthRef.current = lineWidth; }, [lineWidth]);
  useEffect(() => { eraserWidthRef.current = eraserWidth; }, [eraserWidth]);
  useEffect(() => { identityRef.current = identity; }, [identity]);

  // keep this browser's presence entry current if the person renames or recolors mid-session
  useEffect(() => {
    const channel = channelRef.current;
    if (channel && channel.state === 'joined') {
      channel.track({ name: identity.name, color: identity.color, online_at: new Date().toISOString() });
    }
  }, [identity.name, identity.color]);

  useEffect(() => {
    if (!presenceOpen) return;
    const onClick = (e) => {
      if (presenceRef.current && !presenceRef.current.contains(e.target)) setPresenceOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [presenceOpen]);

  useEffect(() => {
    if (!styleOpen) return;
    const onClick = (e) => {
      if (styleRef.current && !styleRef.current.contains(e.target)) setStyleOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [styleOpen]);

  const drawSegment = useCallback((ctx, x0, y0, x1, y1, strokeColor, strokeWidth) => {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }, []);

  // Renders any bounding-box shape (line/rect/ellipse/triangle/arrow) from
  // start point a to end point b. Shared by the committed render and the
  // live drag preview so both always look identical.
  const drawShape = useCallback((ctx, type, a, b, strokeColor, strokeWidth) => {
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'line') {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      return;
    }
    if (type === 'rect') {
      ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      return;
    }
    if (type === 'ellipse') {
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const rx = Math.max(Math.abs(b.x - a.x) / 2, 0.01);
      const ry = Math.max(Math.abs(b.y - a.y) / 2, 0.01);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (type === 'triangle') {
      const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
      const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
      ctx.beginPath();
      ctx.moveTo((minX + maxX) / 2, minY);
      ctx.lineTo(minX, maxY);
      ctx.lineTo(maxX, maxY);
      ctx.closePath();
      ctx.stroke();
      return;
    }
    if (type === 'arrow') {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const headLen = Math.max(10, strokeWidth * 3.2);
      const spread = 0.45;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - headLen * Math.cos(angle - spread), b.y - headLen * Math.sin(angle - spread));
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - headLen * Math.cos(angle + spread), b.y - headLen * Math.sin(angle + spread));
      ctx.stroke();
      return;
    }
  }, []);

  const renderRow = useCallback((ctx, row) => {
    if (row.type === 'text') {
      ctx.fillStyle = row.color;
      ctx.font = `${row.width * 4}px Inter, sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(row.content || '', row.points[0].x, row.points[0].y);
      return;
    }
    if (SHAPE_TOOLS.includes(row.type)) {
      const [a, b] = row.points;
      drawShape(ctx, row.type, a, b, row.color, row.width);
      return;
    }
    // default: freehand stroke (also covers eraser, which is just a white stroke)
    const pts = row.points;
    for (let i = 1; i < pts.length; i++) {
      drawSegment(ctx, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, row.color, row.width);
    }
  }, [drawSegment, drawShape]);

  const redrawAll = useCallback(() => {
    const canvas = mainCanvasRef.current;
    const ctx = mainCtxRef.current;
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    rowsRef.current.forEach((row) => renderRow(ctx, row));
  }, [renderRow]);

  // canvas setup + resize handling (preserves content by replaying all rows)
  useEffect(() => {
    const mainCanvas = mainCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;

    const resize = () => {
      const rect = mainCanvas.parentElement.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      // Android fires 'resize' often (address bar collapsing, keyboard open/close);
      // skip the clear+redraw when the size hasn't actually changed so an
      // in-progress stroke doesn't get wiped mid-gesture.
      if (mainCanvas.width === w && mainCanvas.height === h) return;
      [mainCanvas, overlayCanvas].forEach((c) => {
        c.width = w;
        c.height = h;
      });
      mainCtxRef.current = mainCanvas.getContext('2d');
      overlayCtxRef.current = overlayCanvas.getContext('2d');
      redrawAll();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [redrawAll]);

  // load history + subscribe to realtime channel
  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      const { data, error } = await supabase
        .from('strokes')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (!error && data && isMounted) {
        rowsRef.current = data;
        redrawAll();
        setCanUndo(data.length > 0);
      }
    }
    loadHistory();

    const channel = supabase.channel(`room:${roomId}`, {
      config: { presence: { key: userIdRef.current }, broadcast: { self: false } },
    });

    channel.on('broadcast', { event: 'draw' }, ({ payload }) => {
      drawSegment(mainCtxRef.current, payload.x0, payload.y0, payload.x1, payload.y1, payload.color, payload.width);
    });

    channel.on('broadcast', { event: 'shape' }, ({ payload }) => {
      renderRow(mainCtxRef.current, payload.row);
    });

    channel.on('broadcast', { event: 'reload' }, async () => {
      const { data } = await supabase
        .from('strokes')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });
      rowsRef.current = data || [];
      redrawAll();
      setCanUndo(rowsRef.current.length > 0);
    });

    channel.on('broadcast', { event: 'cursor' }, ({ payload }) => {
      setCursors((prev) => {
        if (payload.left) {
          if (!(payload.id in prev)) return prev;
          const next = { ...prev };
          delete next[payload.id];
          return next;
        }
        return { ...prev, [payload.id]: payload };
      });
    });

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const list = Object.entries(state).map(([key, metas]) => {
        const meta = metas[0] || {};
        return { key, name: meta.name || 'Guest', color: meta.color || '#7c3aed' };
      });
      setOnlineUsers(list);
    });

    channel.on('presence', { event: 'leave' }, ({ key }) => {
      setCursors((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        const id = identityRef.current;
        await channel.track({ name: id.name, color: id.color, online_at: new Date().toISOString() });
      }
    });

    channelRef.current = channel;

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [roomId, drawSegment, renderRow, redrawAll]);

  const getPos = (e) => {
    const rect = mainCanvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const broadcastCursor = (pos) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastCursorSentRef.current < CURSOR_THROTTLE_MS) return;
    lastCursorSentRef.current = now;
    channelRef.current?.send({
      type: 'broadcast',
      event: 'cursor',
      payload: { id: userIdRef.current, name: identity.name, color: identity.color, x: pos.x, y: pos.y },
    });
  };

  const handleContainerMove = (e) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
    broadcastCursor(getPos(e));
    handlePointerMove(e);
  };

  // Fires when the pointer genuinely leaves the canvas while NOT drawing
  // (pointer capture keeps move/up events targeting the canvas during an
  // active stroke, so this only matters for idle hover — just hide the
  // remote cursor for everyone else in that case).
  const handleContainerLeave = () => {
    if (activePointerIdRef.current !== null) return;
    channelRef.current?.send({ type: 'broadcast', event: 'cursor', payload: { id: userIdRef.current, left: true } });
  };

  // The OS/browser can cancel a gesture mid-stroke (edge-swipe navigation,
  // a notification pull-down, etc.) — far more common on Android than iOS.
  // Abort cleanly instead of leaving drawingRef stuck true.
  const handlePointerCancel = (e) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    activePointerIdRef.current = null;
    drawingRef.current = false;
    currentStrokeRef.current = null;
    shapeStartRef.current = null;
    const overlayCanvas = overlayCanvasRef.current;
    const octx = overlayCtxRef.current;
    if (octx && overlayCanvas) octx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    channelRef.current?.send({ type: 'broadcast', event: 'cursor', payload: { id: userIdRef.current, left: true } });
  };

  const handlePointerDown = (e) => {
    if (textEditor) return; // ignore canvas clicks while typing
    if (activePointerIdRef.current !== null) return; // a finger/pen is already drawing — ignore a second one
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    try { mainCanvasRef.current.setPointerCapture(e.pointerId); } catch { /* not critical if unsupported */ }

    const pos = getPos(e);
    const currentTool = toolRef.current;

    if (currentTool === 'text') {
      setTextEditor({ x: pos.x, y: pos.y });
      setTextValue('');
      return;
    }

    if (SHAPE_TOOLS.includes(currentTool)) {
      drawingRef.current = true;
      shapeStartRef.current = pos;
      return;
    }

    // pen or eraser
    drawingRef.current = true;
    lastPointRef.current = pos;
    currentStrokeRef.current = {
      color: currentTool === 'eraser' ? '#ffffff' : colorRef.current,
      width: currentTool === 'eraser' ? eraserWidthRef.current : widthRef.current,
      points: [pos],
    };
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    if (e.pointerId !== activePointerIdRef.current) return;
    e.preventDefault();
    const pos = getPos(e);
    const currentTool = toolRef.current;

    if (SHAPE_TOOLS.includes(currentTool)) {
      const overlayCanvas = overlayCanvasRef.current;
      const octx = overlayCtxRef.current;
      octx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      const start = shapeStartRef.current;
      drawShape(octx, currentTool, start, pos, colorRef.current, widthRef.current);
      return;
    }

    // pen or eraser: draw locally + stream to others
    const last = lastPointRef.current;
    const stroke = currentStrokeRef.current;
    drawSegment(mainCtxRef.current, last.x, last.y, pos.x, pos.y, stroke.color, stroke.width);
    channelRef.current?.send({
      type: 'broadcast',
      event: 'draw',
      payload: { x0: last.x, y0: last.y, x1: pos.x, y1: pos.y, color: stroke.color, width: stroke.width },
    });
    stroke.points.push(pos);
    lastPointRef.current = pos;
  };

  const handlePointerUp = async (e) => {
    if (!drawingRef.current) return;
    if (e.pointerId !== activePointerIdRef.current) return;
    activePointerIdRef.current = null;
    drawingRef.current = false;
    const currentTool = toolRef.current;

    if (SHAPE_TOOLS.includes(currentTool)) {
      const overlayCanvas = overlayCanvasRef.current;
      const octx = overlayCtxRef.current;
      octx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      const start = shapeStartRef.current;
      const end = getPos(e);
      shapeStartRef.current = null;
      if (Math.hypot(end.x - start.x, end.y - start.y) < 2) return; // ignore accidental clicks

      const row = { room_id: roomId, type: currentTool, points: [start, end], color: colorRef.current, width: widthRef.current };
      renderRow(mainCtxRef.current, row);
      channelRef.current?.send({ type: 'broadcast', event: 'shape', payload: { row } });

      const { data } = await supabase.from('strokes').insert(row).select().single();
      if (data) rowsRef.current.push(data);
      redoStackRef.current = [];
      setCanRedo(false);
      setCanUndo(true);
      return;
    }

    // pen or eraser
    const stroke = currentStrokeRef.current;
    currentStrokeRef.current = null;
    if (!stroke || stroke.points.length < 2) return;

    const row = { room_id: roomId, type: 'stroke', points: stroke.points, color: stroke.color, width: stroke.width };
    const { data } = await supabase.from('strokes').insert(row).select().single();
    if (data) rowsRef.current.push(data);
    redoStackRef.current = [];
    setCanRedo(false);
    setCanUndo(true);
  };

  const commitText = async () => {
    const value = textValue.trim();
    const pos = textEditor;
    setTextEditor(null);
    setTextValue('');
    if (!value || !pos) return;

    const row = { room_id: roomId, type: 'text', content: value, points: [pos], color: colorRef.current, width: widthRef.current };
    renderRow(mainCtxRef.current, row);
    channelRef.current?.send({ type: 'broadcast', event: 'shape', payload: { row } });

    const { data } = await supabase.from('strokes').insert(row).select().single();
    if (data) rowsRef.current.push(data);
    redoStackRef.current = [];
    setCanRedo(false);
    setCanUndo(true);
  };

  const handleUndo = async () => {
    const { data: last } = await supabase
      .from('strokes')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!last) return;
    await supabase.from('strokes').delete().eq('id', last.id);
    channelRef.current?.send({ type: 'broadcast', event: 'reload', payload: {} });
    rowsRef.current = rowsRef.current.filter((r) => r.id !== last.id);
    redoStackRef.current.push(last);
    setCanRedo(true);
    setCanUndo(rowsRef.current.length > 0);
    redrawAll();
  };

  const handleRedo = async () => {
    const row = redoStackRef.current.pop();
    if (!row) return;
    setCanRedo(redoStackRef.current.length > 0);
    const insertRow = { room_id: roomId, type: row.type, points: row.points, color: row.color, width: row.width, content: row.content };
    const { data } = await supabase.from('strokes').insert(insertRow).select().single();
    if (data) rowsRef.current.push(data);
    channelRef.current?.send({ type: 'broadcast', event: 'reload', payload: {} });
    setCanUndo(true);
    redrawAll();
  };

  const handleClear = async () => {
    rowsRef.current = [];
    redrawAll();
    channelRef.current?.send({ type: 'broadcast', event: 'reload', payload: {} });
    await supabase.from('strokes').delete().eq('room_id', roomId);
  };

  // keyboard shortcuts: tool letters (see SHORTCUT_MAP), Ctrl/Cmd+Z undo,
  // Ctrl/Cmd+Shift+Z redo. Disabled while typing in any text field so
  // chat and the on-canvas text tool aren't hijacked.
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isTyping) return;

      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (meta || e.altKey) return;

      const mapped = SHORTCUT_MAP[e.key.toLowerCase()];
      if (mapped) {
        e.preventDefault();
        setTool(mapped);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <div style={{ position: 'relative', height: '100%', width: '100%' }}>
        <div className="glass" style={isMobile ? styles.dockMobile : styles.dock}>
          <div style={isMobile ? styles.toolGroupMobile : styles.toolGroup}>
            {TOOLS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setTool(id)}
                aria-label={label}
                title={label}
                style={{
                  ...(isMobile ? styles.toolBtnMobile : styles.toolBtn),
                  ...(tool === id ? styles.toolBtnActive : {}),
                }}
              >
                <Icon />
              </button>
            ))}
          </div>

          <div style={isMobile ? styles.sepMobile : styles.sep} />

          <div ref={styleRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setStyleOpen((v) => !v)}
              aria-label="Color and size"
              title="Color and size"
              style={{
                ...(isMobile ? styles.toolBtnMobile : styles.toolBtn),
                ...(styleOpen ? styles.toolBtnActive : {}),
              }}
            >
              <span style={{ ...styles.styleSwatch, background: color }} />
            </button>

            {styleOpen && (
              <div
                className="glass"
                style={isMobile ? styles.stylePopoverMobile : styles.stylePopoverDesktop}
              >
                <label style={styles.popoverLabel}>Color</label>
                <div style={styles.swatchGrid}>
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      aria-label={`color ${c}`}
                      style={{
                        ...styles.swatch,
                        background: c,
                        boxShadow: color === c ? '0 0 0 2px #fff, 0 0 0 4px var(--accent)' : '0 0 0 1px rgba(0,0,0,0.08)',
                      }}
                    />
                  ))}
                </div>

                <label style={{ ...styles.popoverLabel, marginTop: 12 }}>
                  {tool === 'eraser' ? 'Eraser size' : 'Brush width'}
                </label>
                <div style={styles.widthRowPopover}>
                  <span style={styles.widthDot(tool === 'eraser' ? eraserWidth : lineWidth)} />
                  <input
                    type="range"
                    min={tool === 'eraser' ? 8 : 1}
                    max={tool === 'eraser' ? 60 : 20}
                    value={tool === 'eraser' ? eraserWidth : lineWidth}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (tool === 'eraser') setEraserWidth(v);
                      else setLineWidth(v);
                    }}
                    style={{ flex: 1, accentColor: 'var(--accent)' }}
                    aria-label={tool === 'eraser' ? 'eraser size' : 'brush width'}
                  />
                </div>
              </div>
            )}
          </div>

          <div style={isMobile ? styles.sepMobile : styles.sep} />

          <button
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo last (Ctrl+Z)"
            style={{ ...(isMobile ? styles.toolBtnMobile : styles.toolBtn), ...(!canUndo ? styles.toolBtnDisabled : {}) }}
          >
            <IconUndo />
          </button>
          <button
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            style={{ ...(isMobile ? styles.toolBtnMobile : styles.toolBtn), ...(!canRedo ? styles.toolBtnDisabled : {}) }}
          >
            <IconRedo />
          </button>
          <button
            onClick={handleClear}
            title="Clear board"
            style={{ ...(isMobile ? styles.toolBtnMobile : styles.toolBtn), color: 'var(--danger)' }}
          >
            <IconTrash />
          </button>
        </div>

        <canvas
          ref={mainCanvasRef}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: tool === 'text' ? 'text' : 'crosshair' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handleContainerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handleContainerLeave}
          onPointerCancel={handlePointerCancel}
        />
        <canvas
          ref={overlayCanvasRef}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />

        {/* live named cursors from everyone else in the room */}
        {Object.entries(cursors).map(([id, c]) => (
          <div key={id} style={{ ...styles.remoteCursor, transform: `translate(${c.x}px, ${c.y}px)` }}>
            <svg width="18" height="18" viewBox="0 0 16 16" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.28))' }}>
              <path d="M1 1L1 12.5L4.3 9.4L6.4 14.4L8.5 13.5L6.4 8.6L11 8.6Z" fill={c.color} stroke="#fff" strokeWidth="0.8" />
            </svg>
            <span style={{ ...styles.cursorLabel, background: c.color }}>{c.name}</span>
          </div>
        ))}

        {textEditor && (
          <input
            autoFocus
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => { if (e.key === 'Enter') commitText(); if (e.key === 'Escape') setTextEditor(null); }}
            style={{
              position: 'absolute',
              left: textEditor.x,
              top: textEditor.y,
              font: `${lineWidth * 4}px Inter, sans-serif`,
              color,
              background: 'transparent',
              border: '1px dashed var(--accent)',
              outline: 'none',
              padding: 0,
              minWidth: 40,
            }}
          />
        )}

        <div ref={presenceRef} style={styles.presenceWrap}>
          <button
            className="glass"
            onClick={() => setPresenceOpen((v) => !v)}
            style={styles.presence}
            aria-label="Show who's online"
          >
            <span style={styles.avatarStack}>
              {onlineUsers.slice(0, 4).map((u, i) => (
                <span key={u.key} style={{ ...styles.miniAvatar, background: u.color, marginLeft: i === 0 ? 0 : -8 }}>
                  {initials(u.name)}
                </span>
              ))}
            </span>
            {onlineUsers.length || 1} online
          </button>

          {presenceOpen && (
            <div className="glass" style={styles.presenceList}>
              {(onlineUsers.length ? onlineUsers : [{ key: 'me', name: identity.name, color: identity.color }]).map((u) => (
                <div key={u.key} style={styles.presenceRow}>
                  <span style={{ ...styles.presenceRowDot, background: u.color }} />
                  {u.name}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  dock: {
    position: 'absolute',
    left: 18,
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '12px 8px',
    borderRadius: 'var(--r-pill)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
  },
  dockMobile: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 12,
    zIndex: 10,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: '8px 10px',
    borderRadius: 'var(--r-lg)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
  },
  toolGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  toolGroupMobile: {
    display: 'flex',
    flexDirection: 'row',
    gap: 2,
    flexShrink: 0,
  },
  toolBtn: {
    width: 38,
    height: 38,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    borderRadius: '50%',
    color: 'var(--ink-soft)',
    cursor: 'pointer',
    transition: 'background 0.15s ease, color 0.15s ease',
  },
  toolBtnMobile: {
    width: 44,
    height: 44,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: 'none',
    borderRadius: '50%',
    color: 'var(--ink-soft)',
    cursor: 'pointer',
  },
  toolBtnActive: {
    background: 'var(--accent)',
    color: '#fff',
  },
  toolBtnDisabled: {
    color: 'var(--border)',
    cursor: 'default',
  },
  sep: {
    width: 26,
    height: 1,
    background: 'var(--border-soft)',
    margin: '2px 0',
  },
  sepMobile: {
    width: 1,
    height: 26,
    background: 'var(--border-soft)',
    margin: '0 2px',
    flexShrink: 0,
  },
  styleSwatch: {
    width: 18,
    height: 18,
    borderRadius: '50%',
    boxShadow: '0 0 0 1px rgba(0,0,0,0.12)',
  },
  stylePopoverDesktop: {
    position: 'absolute',
    left: '100%',
    top: '50%',
    transform: 'translateY(-50%)',
    marginLeft: 12,
    width: 168,
    padding: '14px',
    borderRadius: 'var(--r-md)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
    zIndex: 25,
  },
  stylePopoverMobile: {
    position: 'absolute',
    bottom: '100%',
    left: '50%',
    transform: 'translateX(-50%)',
    marginBottom: 12,
    width: 210,
    padding: '14px',
    borderRadius: 'var(--r-md)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
    zIndex: 25,
  },
  popoverLabel: {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--ink-faint)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: 8,
  },
  swatchGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8,
  },
  swatch: {
    width: 20,
    height: 20,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
  },
  widthRowPopover: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  widthDot: (w) => ({
    width: Math.max(4, Math.min(w, 18)),
    height: Math.max(4, Math.min(w, 18)),
    flexShrink: 0,
    borderRadius: '50%',
    background: 'var(--ink)',
  }),
  remoteCursor: {
    position: 'absolute',
    left: 0,
    top: 0,
    pointerEvents: 'none',
    zIndex: 15,
    transition: 'transform 0.08s linear',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  cursorLabel: {
    marginLeft: 14,
    marginTop: -4,
    padding: '2px 8px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 600,
    color: '#fff',
    whiteSpace: 'nowrap',
    boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
  },
  presenceWrap: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  presence: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--ink-soft)',
    border: '1px solid var(--glass-border)',
    borderRadius: 999,
    padding: '6px 14px 6px 6px',
    boxShadow: 'var(--shadow-sm)',
    cursor: 'pointer',
  },
  avatarStack: {
    display: 'flex',
  },
  miniAvatar: {
    width: 22,
    height: 22,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 9.5,
    fontWeight: 700,
    boxShadow: '0 0 0 2px var(--card)',
  },
  presenceList: {
    position: 'absolute',
    top: 44,
    right: 0,
    minWidth: 160,
    padding: '10px 14px',
    borderRadius: 'var(--r-md)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
    display: 'flex',
    flexDirection: 'column',
    gap: 9,
    zIndex: 20,
  },
  presenceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--ink)',
  },
  presenceRowDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
};
