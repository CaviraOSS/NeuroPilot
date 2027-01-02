// NetworkGraph — clean-room PageLM graph renderer inspired by the public Bencho
// Network Graph block (https://bencho.dev/blocks/network-graph). No upstream
// source was copied. Behaviour matched: radial node/edge graph where focusing a
// node springs it forward, lights every incident edge (path-draw) and quiets
// unrelated nodes; wheel zoom and drag pan over the real coordinate system.
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import './network-graph.css';

export type NetworkNode = {
  id: string;
  label: string;
  detail?: string;
  kind: 'root' | 'branch' | 'leaf';
};

export type NetworkEdge = {
  id: string;
  from: string;
  to: string;
};

type Vec = { x: number; y: number };
type Placed = NetworkNode & Vec & { lines: string[]; w: number; h: number };

const NODE_FONT = 12;
const MAX_LINE_CHARS = 20;

function wrapLabel(label: string): string[] {
  const words = String(label || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ['Untitled'];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= MAX_LINE_CHARS || !line) {
      line = next;
    } else {
      lines.push(line.length > MAX_LINE_CHARS ? `${line.slice(0, MAX_LINE_CHARS - 1)}…` : line);
      line = word;
      if (lines.length === 1) break;
    }
  }
  if (line && lines.length < 2) lines.push(line.length > MAX_LINE_CHARS ? `${line.slice(0, MAX_LINE_CHARS - 1)}…` : line);
  return lines;
}

export type NetworkGraphProps = {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  focusId: string | null;
  onFocus: (id: string) => void;
  reducedMotion?: boolean;
  ariaLabel?: string;
};

export function NetworkGraph({
  nodes,
  edges,
  focusId,
  onFocus,
  reducedMotion = false,
  ariaLabel = 'Network graph',
}: NetworkGraphProps) {
  const osReduced = useReducedMotion();
  const still = Boolean(reducedMotion || osReduced);
  const hostRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const placed = useMemo<Placed[]>(() => {
    const root = nodes.find(node => node.kind === 'root');
    const branches = nodes.filter(node => node.kind === 'branch');
    const leavesByBranch = new Map<string, NetworkNode[]>();
    for (const edge of edges) {
      const from = nodes.find(node => node.id === edge.from);
      const to = nodes.find(node => node.id === edge.to);
      if (from && to && to.kind === 'leaf') {
        const list = leavesByBranch.get(from.id) ?? [];
        list.push(to);
        leavesByBranch.set(from.id, list);
      }
    }
    const branchRadius = 158;
    const leafRadius = 322;
    const positions = new Map<string, Vec>();
    if (root) positions.set(root.id, { x: 0, y: 0 });
    branches.forEach((branch, index) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(1, branches.length);
      const point = { x: Math.cos(angle) * branchRadius, y: Math.sin(angle) * branchRadius };
      positions.set(branch.id, point);
      const leaves = leavesByBranch.get(branch.id) ?? [];
      leaves.forEach((leaf, leafIndex) => {
        const spread = (leafIndex - (leaves.length - 1) / 2) * 0.24;
        positions.set(leaf.id, {
          x: Math.cos(angle + spread) * leafRadius,
          y: Math.sin(angle + spread) * leafRadius * 0.7,
        });
      });
    });
    return nodes.map(node => {
      const pos = positions.get(node.id) ?? { x: 0, y: 0 };
      const lines = wrapLabel(node.label);
      const w = node.kind === 'root' ? 168 : node.kind === 'branch' ? 150 : 156;
      const h = node.kind === 'root' ? 54 : lines.length > 1 ? 48 : 34;
      return { ...node, ...pos, lines, w, h };
    });
  }, [nodes, edges]);

  const focusSet = useMemo(() => {
    if (!focusId) return null;
    const nodeIds = new Set<string>([focusId]);
    const edgeIds = new Set<string>();
    for (const edge of edges) {
      if (edge.from === focusId || edge.to === focusId) {
        edgeIds.add(edge.id);
        nodeIds.add(edge.from);
        nodeIds.add(edge.to);
      }
    }
    return { nodeIds, edgeIds };
  }, [edges, focusId]);

  const byId = useMemo(() => new Map(placed.map(node => [node.id, node])), [placed]);

  const zoomTo = useCallback((next: (k: number) => number) => {
    setView(prev => ({ ...prev, k: Math.max(0.5, Math.min(2.6, Math.round(next(prev.k) * 100) / 100)) }));
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setView(prev => ({
        ...prev,
        k: Math.max(0.5, Math.min(2.6, Math.round(prev.k * (event.deltaY < 0 ? 1.09 : 0.92) * 100) / 100)),
      }));
    };
    host.addEventListener('wheel', onWheel, { passive: false });
    return () => host.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
    setDragging(true);
  };
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setView(prev => ({ ...prev, x: drag.vx + (event.clientX - drag.x), y: drag.vy + (event.clientY - drag.y) }));
  };
  const endDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  if (!placed.length) return null;

  const edgeSpring = still ? { duration: 0.1 } : { type: 'spring' as const, stiffness: 260, damping: 26, mass: 0.7 };
  const nodeSpring = still ? { duration: 0.1 } : { type: 'spring' as const, stiffness: 420, damping: 26, mass: 0.6 };

  return (
    <div className="pg-ng" ref={hostRef}>
      <div className="pg-ng__bar">
        <span className="pg-ng__hint">Click a node to focus · drag to pan · scroll to zoom</span>
        <div className="pg-ng__zoom">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => zoomTo(k => k - 0.15)}
            disabled={view.k <= 0.5}
          >
            <Minus size={14} />
          </button>
          <span>{Math.round(view.k * 100)}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => zoomTo(k => k + 0.15)}
            disabled={view.k >= 2.6}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            aria-label="Fit graph"
            onClick={() => setView({ x: 0, y: 0, k: 1 })}
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      <div className="pg-ng__stage" data-dragging={dragging}>
        <svg
          className="pg-ng__svg"
          role="img"
          aria-label={ariaLabel}
          viewBox="-440 -260 880 520"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {edges.map(edge => {
              const from = byId.get(edge.from);
              const to = byId.get(edge.to);
              if (!from || !to) return null;
              const active = focusSet ? focusSet.edgeIds.has(edge.id) : false;
              const dim = Boolean(focusSet && !active);
              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2;
              const curve = from.kind === 'root' ? 12 : 20;
              const d = `M ${from.x} ${from.y} Q ${midX + (to.y - from.y) * 0.04 * curve / 12} ${midY - (to.x - from.x) * 0.04 * curve / 12} ${to.x} ${to.y}`;
              return (
                <motion.path
                  key={edge.id}
                  d={d}
                  className="pg-ng__edge"
                  fill="none"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ opacity: dim ? 0.16 : active ? 1 : 0.5, strokeWidth: active ? 2 : 1.2 }}
                  transition={edgeSpring}
                />
              );
            })}

            {placed.map(node => {
              const focused = focusId === node.id;
              const connected = focusSet ? focusSet.nodeIds.has(node.id) : true;
              const dim = Boolean(focusSet && !connected);
              return (
                <g key={node.id} transform={`translate(${node.x - node.w / 2} ${node.y - node.h / 2})`}>
                  <motion.g
                    className={`pg-ng__node pg-ng__node--${node.kind}`}
                    role="button"
                    tabIndex={0}
                    aria-label={node.label}
                    aria-pressed={focused}
                    initial={false}
                    animate={{ opacity: dim ? 0.28 : 1, scale: focused ? 1.07 : 1 }}
                    transition={nodeSpring}
                    style={{ transformOrigin: `${node.w / 2}px ${node.h / 2}px`, cursor: 'pointer' }}
                    onPointerDown={event => event.stopPropagation()}
                    onClick={() => onFocus(node.id)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onFocus(node.id);
                      }
                    }}
                  >
                    <rect
                      className="pg-ng__plate"
                      width={node.w}
                      height={node.h}
                      rx={node.kind === 'root' ? 14 : 11}
                      data-focused={focused || undefined}
                      data-kind={node.kind}
                    />
                    {node.lines.map((line, index) => (
                      <text
                        key={index}
                        className="pg-ng__label"
                        x={node.w / 2}
                        y={node.lines.length > 1 ? 20 + index * 15 : node.h / 2 + 4}
                        textAnchor="middle"
                        fontSize={NODE_FONT}
                        data-root={node.kind === 'root' || undefined}
                      >
                        {line}
                      </text>
                    ))}
                  </motion.g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}

export default NetworkGraph;
