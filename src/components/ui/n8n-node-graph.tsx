'use client'

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import {
  Binary,
  Bot,
  Box,
  Braces,
  Clock,
  Code2,
  Database,
  FileSearch,
  FileText,
  Globe,
  HardDrive,
  Hash,
  History,
  Hourglass,
  Layers,
  Mail,
  Merge,
  MessageCircle,
  PenLine,
  Scissors,
  Sheet,
  Sigma,
  Sparkles,
  Split,
  Webhook,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { N8nTemplateConnection, N8nTemplateNode } from '@/types'

type GraphMode = 'thumbnail' | 'full'

interface N8nNodeGraphProps {
  nodes: N8nTemplateNode[]
  connections: N8nTemplateConnection[]
  mode?: GraphMode
  className?: string
}

type NodeKind = 'trigger' | 'ai' | 'store' | 'app' | 'utility'

type LaidOutNode = N8nTemplateNode & {
  cx: number
  cy: number
  isSubNode: boolean
  r: number
  kind: NodeKind
  Icon: LucideIcon
}

// Sizes are in n8n canvas units, where nodes sit on a ~20px grid and are usually 140px+ apart.
const NODE_SIZE = 72
const SUB_NODE_SIZE = 56
// Thumbnails have no labels, so nodes get the room instead.
const THUMBNAIL_NODE_SCALE = 1.35
const LABEL_SPACE = 34
const PADDING = 36
// The modal never shrinks a workflow below this, so labels stay readable; it pans instead.
const MIN_FULL_SCALE = 0.72

const KIND_COLOR: Record<NodeKind, string> = {
  trigger: 'var(--success)',
  ai: 'var(--info)',
  store: 'var(--warning)',
  app: 'var(--primary)',
  utility: 'var(--muted-foreground)',
}

const ICON_RULES: Array<[token: string, icon: LucideIcon, kind: NodeKind]> = [
  ['chattrigger', MessageCircle, 'trigger'],
  ['scheduletrigger', Clock, 'trigger'],
  ['webhook', Webhook, 'trigger'],
  ['trigger', Zap, 'trigger'],
  ['agent', Bot, 'ai'],
  ['embeddings', Binary, 'ai'],
  ['memory', History, 'ai'],
  ['tool', Wrench, 'ai'],
  ['textsplitter', Scissors, 'ai'],
  ['documentdefaultdataloader', FileText, 'ai'],
  ['outputparser', Braces, 'ai'],
  ['lmchat', Sparkles, 'ai'],
  ['chainllm', Sparkles, 'ai'],
  ['openai', Sparkles, 'ai'],
  ['vectorstore', Database, 'store'],
  ['postgres', Database, 'store'],
  ['mysql', Database, 'store'],
  ['redis', Database, 'store'],
  ['googlesheets', Sheet, 'app'],
  ['googledrive', HardDrive, 'app'],
  ['slack', Hash, 'app'],
  ['gmail', Mail, 'app'],
  ['email', Mail, 'app'],
  ['httprequest', Globe, 'app'],
  ['extractfromfile', FileSearch, 'utility'],
  ['code', Code2, 'utility'],
  ['set', PenLine, 'utility'],
  ['splitout', Split, 'utility'],
  ['splitinbatches', Layers, 'utility'],
  ['merge', Merge, 'utility'],
  ['aggregate', Sigma, 'utility'],
  ['wait', Hourglass, 'utility'],
]

function classifyNode(type: string): { Icon: LucideIcon; kind: NodeKind } {
  const segment = (type.split('.').pop() || type).toLowerCase()
  for (const [token, Icon, kind] of ICON_RULES) {
    if (segment.includes(token)) return { Icon, kind }
  }
  return { Icon: Box, kind: type.includes('langchain') ? 'ai' : 'app' }
}

function truncateLabel(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1)}…`
}

function layoutGraph(nodes: N8nTemplateNode[], connections: N8nTemplateConnection[], withLabels: boolean) {
  const nodeScale = withLabels ? 1 : THUMBNAIL_NODE_SCALE
  // Sub-nodes (models, memory, tools…) only feed other nodes through ai_* ports; n8n draws them as circles.
  const outgoingTypes = new Map<string, string[]>()
  connections.forEach((connection) => {
    outgoingTypes.set(connection.from, [...(outgoingTypes.get(connection.from) ?? []), connection.type])
  })

  const laidOut: LaidOutNode[] = nodes.map((node) => {
    const types = outgoingTypes.get(node.name) ?? []
    const isSubNode = types.length > 0 && types.every((type) => type.startsWith('ai_'))
    return {
      ...node,
      // n8n positions are the top-left of a 100x100 node.
      cx: (node.position?.[0] ?? 0) + 50,
      cy: (node.position?.[1] ?? 0) + 50,
      isSubNode,
      r: ((isSubNode ? SUB_NODE_SIZE : NODE_SIZE) * nodeScale) / 2,
      ...classifyNode(node.type),
    }
  })

  const half = (NODE_SIZE * nodeScale) / 2
  const xs = laidOut.map((node) => node.cx)
  const ys = laidOut.map((node) => node.cy)
  const minX = Math.min(...xs) - half - PADDING
  const minY = Math.min(...ys) - half - PADDING
  const maxX = Math.max(...xs) + half + PADDING
  const maxY = Math.max(...ys) + half + PADDING + (withLabels ? LABEL_SPACE : 0)

  return { nodes: laidOut, box: { x: minX, y: minY, width: maxX - minX, height: maxY - minY } }
}

function makeConnectionPath(source: LaidOutNode, target: LaidOutNode, type: string): string {
  const sourceR = source.r
  const targetR = target.r
  const dy = target.cy - source.cy

  // Sub-node links run vertically between the sub-node and the node it plugs into, unless they share a row.
  if (type.startsWith('ai_') && Math.abs(dy) > 60) {
    const direction = dy > 0 ? 1 : -1
    const sy = source.cy + sourceR * direction
    const ty = target.cy - targetR * direction
    const bend = Math.max(30, Math.abs(ty - sy) * 0.5)
    return `M ${source.cx} ${sy} C ${source.cx} ${sy + bend * direction}, ${target.cx} ${ty - bend * direction}, ${target.cx} ${ty}`
  }

  const sx = source.cx + sourceR
  const tx = target.cx - targetR
  const bend = Math.max(40, Math.abs(tx - sx) * 0.5)
  return `M ${sx} ${source.cy} C ${sx + bend} ${source.cy}, ${tx - bend} ${target.cy}, ${tx} ${target.cy}`
}

function nodeShapePath(node: LaidOutNode): string {
  const half = node.r
  const left = node.cx - half
  const right = node.cx + half
  const top = node.cy - half
  const bottom = node.cy + half
  const r = node.r * 0.4
  // Triggers get n8n's rounded "D" left edge.
  const leftR = node.kind === 'trigger' ? half : r

  return [
    `M ${left + leftR} ${top}`,
    `H ${right - r}`,
    `Q ${right} ${top} ${right} ${top + r}`,
    `V ${bottom - r}`,
    `Q ${right} ${bottom} ${right - r} ${bottom}`,
    `H ${left + leftR}`,
    `A ${leftR} ${leftR} 0 0 1 ${left} ${bottom - leftR}`,
    `V ${top + leftR}`,
    `A ${leftR} ${leftR} 0 0 1 ${left + leftR} ${top}`,
    'Z',
  ].join(' ')
}

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  return prefersReducedMotion
}

function useInViewport(ref: React.RefObject<Element>, enabled: boolean) {
  const [isInViewport, setIsInViewport] = useState(!enabled)

  useEffect(() => {
    if (!enabled) {
      setIsInViewport(true)
      return
    }
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      setIsInViewport(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => setIsInViewport(entries[0]?.isIntersecting ?? false),
      { rootMargin: '120px 0px' }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, enabled])

  return isInViewport
}

function useElementSize(ref: React.RefObject<HTMLElement>, enabled: boolean) {
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = ref.current
    if (!enabled || !element) return

    const update = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, enabled])

  return size
}

export function N8nNodeGraph({
  nodes,
  connections,
  mode = 'thumbnail',
  className,
}: N8nNodeGraphProps) {
  const isFull = mode === 'full'
  const { nodes: laidOut, box } = useMemo(() => layoutGraph(nodes, connections, isFull), [nodes, connections, isFull])
  const nodeByName = useMemo(() => new Map(laidOut.map((node) => [node.name, node])), [laidOut])

  const containerRef = useRef<HTMLDivElement>(null)
  const containerSize = useElementSize(containerRef, isFull)
  const isInViewport = useInViewport(containerRef, !isFull)
  const prefersReducedMotion = usePrefersReducedMotion()
  const shouldAnimate = !prefersReducedMotion && isInViewport
  const idBase = useId().replace(/:/g, '')

  const dragRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  // In the modal, fit the workflow when it can stay readable; otherwise render it larger and let it pan.
  const fitScale = containerSize.width
    ? Math.min(containerSize.width / box.width, containerSize.height / box.height)
    : 1
  const scale = Math.min(1, Math.max(fitScale, MIN_FULL_SCALE))
  const canPan = isFull && scale > fitScale + 0.001

  // Start panned to the trigger side so the flow reads left to right.
  useLayoutEffect(() => {
    const element = containerRef.current
    if (!canPan || !element) return
    element.scrollLeft = 0
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2
  }, [canPan, box])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!canPan || event.pointerType !== 'mouse') return
    const element = event.currentTarget
    dragRef.current = { x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop }
    element.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return
    event.currentTarget.scrollLeft = drag.left - (event.clientX - drag.x)
    event.currentTarget.scrollTop = drag.top - (event.clientY - drag.y)
  }

  function endDrag() {
    dragRef.current = null
    setIsDragging(false)
  }

  if (laidOut.length === 0) {
    return (
      <div
        className={cn(
          'flex h-full min-h-[120px] w-full items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground',
          className
        )}
      >
        No graph data
      </div>
    )
  }

  const gridId = `${idBase}-grid`
  const arrowId = `${idBase}-arrow`

  const svg = (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="n8n workflow node graph"
      className={isFull ? 'block shrink-0' : 'h-full w-full'}
      width={isFull && containerSize.width ? box.width * scale : undefined}
      height={isFull && containerSize.width ? box.height * scale : undefined}
      style={isFull ? { margin: 'auto' } : undefined}
    >
      <defs>
        <pattern id={gridId} width={20} height={20} patternUnits="userSpaceOnUse">
          <circle cx={1} cy={1} r={1.1} fill="hsl(var(--muted-foreground))" fillOpacity={0.22} />
        </pattern>
        <marker id={arrowId} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M 0 0 L 6 3 L 0 6 z" fill="hsl(var(--muted-foreground))" />
        </marker>
      </defs>

      <rect x={box.x} y={box.y} width={box.width} height={box.height} fill={`url(#${gridId})`} />

      {connections.map((connection, index) => {
        const source = nodeByName.get(connection.from)
        const target = nodeByName.get(connection.to)
        if (!source || !target) return null

        const path = makeConnectionPath(source, target, connection.type)
        const isAiLink = connection.type.startsWith('ai_')

        return (
          <g key={`${connection.from}-${connection.to}-${index}`}>
            <path
              d={path}
              fill="none"
              stroke={isAiLink ? 'hsl(var(--info))' : 'hsl(var(--muted-foreground))'}
              strokeOpacity={isAiLink ? 0.55 : 0.6}
              strokeWidth={isFull ? 2 : 3}
              strokeDasharray={isAiLink ? '6 6' : undefined}
              markerEnd={isFull && !isAiLink ? `url(#${arrowId})` : undefined}
            />
            {shouldAnimate && !isAiLink && (
              <path
                d={path}
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth={isFull ? 3 : 4.5}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="6 94"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  values="0;-100"
                  dur="1.8s"
                  begin={`${(index % 5) * 0.3}s`}
                  repeatCount="indefinite"
                />
              </path>
            )}
          </g>
        )
      })}

      {laidOut.map((node) => {
        const color = KIND_COLOR[node.kind]
        const iconSize = node.r * 0.85
        const radius = node.r

        return (
          <g key={node.id}>
            <title>{node.name}</title>
            {node.isSubNode ? (
              <circle cx={node.cx} cy={node.cy} r={radius} fill="hsl(var(--card))" stroke={`hsl(${color})`} strokeWidth={2} />
            ) : (
              <path d={nodeShapePath(node)} fill="hsl(var(--card))" stroke={`hsl(${color})`} strokeWidth={2} />
            )}
            {/* Tint layered over the solid card fill so links don't show through the node. */}
            {node.isSubNode ? (
              <circle cx={node.cx} cy={node.cy} r={radius} fill={`hsl(${color})`} fillOpacity={0.12} />
            ) : (
              <path d={nodeShapePath(node)} fill={`hsl(${color})`} fillOpacity={0.12} />
            )}
            <node.Icon
              x={node.cx - iconSize / 2}
              y={node.cy - iconSize / 2}
              size={iconSize}
              color={`hsl(${color})`}
              strokeWidth={1.8}
            />
            {isFull && (
              <text
                x={node.cx}
                y={node.cy + radius + 20}
                textAnchor="middle"
                fontSize={14}
                fontWeight={500}
                className="fill-foreground"
              >
                {truncateLabel(node.name, 17)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )

  if (!isFull) {
    return (
      <div ref={containerRef} className={cn('h-full w-full', className)}>
        {svg}
      </div>
    )
  }

  return (
    <div className={cn('relative h-full w-full', className)}>
      <div
        ref={containerRef}
        className={cn(
          'flex h-full w-full overflow-auto',
          canPan && (isDragging ? 'cursor-grabbing select-none' : 'cursor-grab')
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {svg}
      </div>
      {canPan && (
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-background/85 px-2 py-1 text-[11px] text-muted-foreground backdrop-blur-sm">
          Drag to explore
        </span>
      )}
    </div>
  )
}
