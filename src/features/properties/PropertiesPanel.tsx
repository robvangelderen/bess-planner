import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import { useAppStore } from '@/store/store'
import type { HexColor, PlacedObject, Transform, Vec3 } from '@/types/domain'
import { RAD2DEG, DEG2RAD } from '@/domain/math'
import { SURFACE_FILL_PRESETS } from '@/domain/surfacePresets'
import { computeSolarPanelCentersInFootprint } from '@/domain/solarFootprintFill'
import { SURFACE_SCATTER_MAX_INSTANCES } from '@/domain/surfaceScatter'

export function PropertiesPanel() {
  const objects = useAppStore((s) => s.project.objects)
  const selectedIds = useAppStore((s) => s.project.selection.selectedIds)

  const selected = selectedIds.length === 1 ? objects[selectedIds[0]] : null

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 p-3">
        <div className="text-sm font-semibold">Properties</div>
        <div className="mt-1 text-xs text-neutral-400">{selected ? selected.kind : selectedIds.length ? `${selectedIds.length} selected` : 'Nothing selected'}</div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {!selected ? <EmptyState multi={selectedIds.length > 1} /> : <ObjectProperties obj={selected} />}
      </div>
    </div>
  )
}

function EmptyState({ multi }: { multi: boolean }) {
  return (
    <div className="text-xs text-neutral-400">
      {multi
        ? 'Several objects are selected. Use the gizmo in the viewport to move or rotate them together. Pick one object to edit numeric properties here.'
        : 'Select an object to edit its properties.'}
    </div>
  )
}

function ObjectProperties({ obj }: { obj: PlacedObject }) {
  const updateObject = useAppStore((s) => s.updateObject)
  const updateObjectTransform = useAppStore((s) => s.updateObjectTransform)
  const pushUndoSnapshot = useAppStore((s) => s.pushUndoSnapshot)
  const scatterFoliageForSurface = useAppStore((s) => s.scatterFoliageForSurface)
  const panelRef = useRef<HTMLDivElement>(null)
  const undoChunkRef = useRef(false)

  useEffect(() => {
    const el = panelRef.current
    if (!el) return
    const editableTag = (tag: string) =>
      tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON'
    const beginChunkIfNeeded = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return
      if (!el.contains(target)) return
      if (!editableTag(target.tagName)) return
      if (undoChunkRef.current) return
      undoChunkRef.current = true
      pushUndoSnapshot()
    }
    const onPointerDownCapture = (e: PointerEvent) => beginChunkIfNeeded(e.target)
    const onFocusInCapture = (e: FocusEvent) => beginChunkIfNeeded(e.target)
    const onFocusOutCapture = (e: FocusEvent) => {
      if (!(e.target instanceof HTMLElement)) return
      if (!el.contains(e.target)) return
      if (!editableTag(e.target.tagName)) return
      undoChunkRef.current = false
    }
    const releasePointer = () => {
      undoChunkRef.current = false
    }
    el.addEventListener('focusin', onFocusInCapture, true)
    el.addEventListener('focusout', onFocusOutCapture, true)
    window.addEventListener('pointerdown', onPointerDownCapture, true)
    window.addEventListener('pointerup', releasePointer, true)
    window.addEventListener('pointercancel', releasePointer, true)
    return () => {
      el.removeEventListener('focusin', onFocusInCapture, true)
      el.removeEventListener('focusout', onFocusOutCapture, true)
      window.removeEventListener('pointerdown', onPointerDownCapture, true)
      window.removeEventListener('pointerup', releasePointer, true)
      window.removeEventListener('pointercancel', releasePointer, true)
    }
  }, [pushUndoSnapshot])

  const uo = (updater: (o: PlacedObject) => PlacedObject) => updateObject(obj.id, updater, { commit: false })
  const uot = (partial: Partial<Transform>) => updateObjectTransform(obj.id, partial, { commit: false })

  const solarFootprintPanelCount = useMemo(() => {
    if (obj.kind !== 'solarArray') return null
    const fp = obj.solar.footprint
    if (fp?.closed && fp.points.length >= 3) {
      const yawR = (obj.solar.panelLayoutRotationYDeg ?? 0) * DEG2RAD
      return computeSolarPanelCentersInFootprint(
        fp,
        obj.solar.panelWidthM,
        obj.solar.panelDepthM,
        obj.solar.gapM,
        yawR,
      ).length
    }
    return null
  }, [obj])

  const t = obj.transform
  const pos = t.position
  const rotDeg = useMemo(() => (t.rotation[1] * RAD2DEG + 360) % 360, [t.rotation])

  return (
    <div ref={panelRef} className="space-y-4">
      <Section title="Identity">
        <LabeledInput
          label="Name"
          value={obj.name}
          onChange={(v) => uo( (o) => ({ ...o, name: v }))}
        />
        <LabeledInput label="Kind" value={obj.kind} readOnly />
      </Section>

      <Section title="Transform">
        <Vec3Editor
          label="Position (m)"
          value={pos}
          step={0.25}
          onChange={(v) => uot( { position: v })}
        />
        <LabeledNumber
          label="Rotation Y (deg)"
          value={Number(rotDeg.toFixed(2))}
          step={5}
          onChange={(v) => uot( { rotation: [0, v * DEG2RAD, 0] })}
        />
        <Vec3Editor
          label="Scale"
          value={t.scale}
          step={0.05}
          onChange={(v) => uot( { scale: v })}
        />
      </Section>

      {obj.kind === 'container' ? (
        <Section title="Container">
          <LabeledInput label="Preset" value={obj.container.preset} readOnly />
          <LabeledNumber
            label="Width (m)"
            value={obj.container.widthM}
            step={0.1}
            onChange={(v) =>
              uo( (o) =>
                o.kind === 'container' ? { ...o, container: { ...o.container, widthM: v, preset: 'custom' } } : o,
              )
            }
          />
          <LabeledNumber
            label="Depth (m)"
            value={obj.container.depthM}
            step={0.1}
            onChange={(v) =>
              uo( (o) =>
                o.kind === 'container' ? { ...o, container: { ...o.container, depthM: v, preset: 'custom' } } : o,
              )
            }
          />
          <LabeledNumber
            label="Height (m)"
            value={obj.container.heightM}
            step={0.1}
            onChange={(v) =>
              uo( (o) =>
                o.kind === 'container' ? { ...o, container: { ...o.container, heightM: v, preset: 'custom' } } : o,
              )
            }
          />
          <AppearanceColorRow
            label="Color"
            value={obj.container.color}
            fallback="#60a5fa"
            onChange={(v) => uo( (o) => (o.kind === 'container' ? { ...o, container: { ...o.container, color: v } } : o))}
          />
        </Section>
      ) : null}

      {obj.kind === 'fence' ? (
        <Section title="Fence">
          <LabeledNumber
            label="Height (m)"
            value={obj.fence.heightM}
            step={0.1}
            onChange={(v) => uo( (o) => (o.kind === 'fence' ? { ...o, fence: { ...o.fence, heightM: v } } : o))}
          />
          <LabeledNumber
            label="Thickness (m)"
            value={obj.fence.thicknessM}
            step={0.01}
            onChange={(v) =>
              uo( (o) => (o.kind === 'fence' ? { ...o, fence: { ...o.fence, thicknessM: v } } : o))
            }
          />
          <LabeledInput label="Closed path" value={String(obj.fence.path.closed)} readOnly />
          <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-300">
            <input
              type="checkbox"
              checked={obj.fence.showTexture !== false}
              onChange={(e) =>
                uo((o) =>
                  o.kind === 'fence'
                    ? { ...o, fence: { ...o.fence, showTexture: e.target.checked ? true : false } }
                    : o,
                )
              }
            />
            Show texture
          </label>
          <AppearanceColorRow
            label="Color"
            value={obj.fence.color}
            fallback="#9ca3af"
            onChange={(v) => uo( (o) => (o.kind === 'fence' ? { ...o, fence: { ...o.fence, color: v } } : o))}
          />
          <div className="text-[11px] text-neutral-400">V1 fence editing stores control points; point editing UI comes next.</div>
        </Section>
      ) : null}

      {obj.kind === 'surface' ? (
        <>
          <Section title="Surface fill">
            <div className="text-[11px] text-neutral-400">Preset terrain colors for filled surfaces.</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SURFACE_FILL_PRESETS.map((p) => {
                const current = normalizeSurfaceHex(obj.surface.color)
                const active = current === p.color.toLowerCase()
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      uo( (o) =>
                        o.kind === 'surface' ? { ...o, surface: { ...o.surface, color: p.color } } : o,
                      )
                    }
                    className={[
                      'flex items-center gap-2 rounded-md border px-2 py-2 text-left text-xs text-neutral-100',
                      active ? 'border-amber-400 bg-amber-500/10' : 'border-neutral-800 bg-neutral-950 hover:bg-neutral-900',
                    ].join(' ')}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded border border-neutral-700 shadow-inner"
                      style={{ backgroundColor: p.color }}
                      title={p.color}
                    />
                    {p.label}
                  </button>
                )
              })}
            </div>
            <label className="grid grid-cols-[120px_1fr] items-center gap-2 text-xs">
              <span className="text-neutral-400">Custom hex</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  className="h-8 w-10 cursor-pointer rounded border border-neutral-800 bg-neutral-950 p-0"
                  value={normalizeSurfaceHex(obj.surface.color)}
                  onChange={(e) => {
                    const v = e.target.value as HexColor
                    uo( (o) => (o.kind === 'surface' ? { ...o, surface: { ...o.surface, color: v } } : o))
                  }}
                  title="Pick fill color"
                />
                <input
                  className="min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-neutral-100"
                  value={obj.surface.color ?? '#4ade80'}
                  onChange={(e) => {
                    const raw = e.target.value.trim()
                    if (!/^#[0-9a-fA-F]{6}$/.test(raw)) return
                    uo( (o) =>
                      o.kind === 'surface' ? { ...o, surface: { ...o.surface, color: raw as HexColor } } : o,
                    )
                  }}
                  spellCheck={false}
                />
              </div>
            </label>
            <LabeledNumber
              label="Fill opacity"
              value={obj.surface.opacity ?? 0.38}
              step={0.05}
              min={0.05}
              max={1}
              onChange={(v) =>
                uo( (o) => (o.kind === 'surface' ? { ...o, surface: { ...o.surface, opacity: v } } : o))
              }
            />
            <LabeledNumber
              label="Extrude (m)"
              value={obj.surface.extrudeDepthM ?? 0}
              step={0.1}
              min={0}
              max={80}
              onChange={(v) =>
                uo( (o) =>
                  o.kind === 'surface' ? { ...o, surface: { ...o.surface, extrudeDepthM: Math.max(0, v) } } : o,
                )
              }
            />
            <div className="text-[11px] text-neutral-400">
              0 = flat fill on the ground. Larger values build a solid extrusion upward.
            </div>
          </Section>
          <Section title="Foliage scatter">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-200">
              <input
                type="checkbox"
                className="rounded border-neutral-600 bg-neutral-950"
                checked={obj.surface.showScatterFoliage !== false}
                onChange={(e) =>
                  uo( (o) =>
                    o.kind === 'surface' ? { ...o, surface: { ...o.surface, showScatterFoliage: e.target.checked } } : o,
                  )
                }
              />
              Show scattered trees and bushes on this surface
            </label>
            <LabeledNumber
              label="Spacing (m)"
              value={obj.surface.scatter.spacingM}
              step={0.1}
              min={0.15}
              onChange={(v) =>
                uo( (o) =>
                  o.kind === 'surface' ? { ...o, surface: { ...o.surface, scatter: { ...o.surface.scatter, spacingM: v } } } : o,
                )
              }
            />
            <LabeledNumber
              label="Position jitter (m)"
              value={obj.surface.scatter.positionJitterM}
              step={0.05}
              min={0}
              onChange={(v) =>
                uo( (o) =>
                  o.kind === 'surface' ? { ...o, surface: { ...o.surface, scatter: { ...o.surface.scatter, positionJitterM: v } } } : o,
                )
              }
            />
            <LabeledNumber
              label="Tree vs bush mix"
              value={obj.surface.scatter.foliageMix}
              step={0.05}
              min={0}
              max={1}
              onChange={(v) =>
                uo( (o) =>
                  o.kind === 'surface' ? { ...o, surface: { ...o.surface, scatter: { ...o.surface.scatter, foliageMix: v } } } : o,
                )
              }
            />
            <div className="text-[11px] text-neutral-400">0 = only bushes, 1 = only trees, between = random mix.</div>
            <button
              type="button"
              className="mt-2 w-full rounded-md border border-emerald-800 bg-emerald-950/40 px-2 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900/50"
              onClick={() => scatterFoliageForSurface(obj.id)}
            >
              Scatter / refresh foliage
            </button>
            <div className="text-[11px] text-neutral-400">
              Replaces foliage for this surface in one undo step. Turn off &quot;Show scattered trees&quot; above to hide instances without
              removing them. Very large surfaces cap at {SURFACE_SCATTER_MAX_INSTANCES.toLocaleString()} plants per surface — increase spacing if
              the edge looks thin or unfinished.
            </div>
          </Section>
        </>
      ) : null}

      {obj.kind === 'solarArray' ? (
        <Section title="Solar Array">
          {solarFootprintPanelCount != null ? (
            <div className="text-[11px] text-neutral-400">
              Drawn-area layout: <span className="font-mono text-neutral-200">{solarFootprintPanelCount}</span> panels (grid inside polygon).
              Change panel size or gap to reflow.
            </div>
          ) : (
            <>
              <LabeledNumber
                label="Rows"
                value={obj.solar.rows}
                step={1}
                integer
                onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, rows: Math.max(0, Math.round(v)) } } : o))}
              />
              <LabeledNumber
                label="Cols"
                value={obj.solar.cols}
                step={1}
                integer
                onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, cols: Math.max(0, Math.round(v)) } } : o))}
              />
            </>
          )}
          <LabeledNumber
            label="Panel width (m)"
            value={obj.solar.panelWidthM}
            step={0.05}
            min={0.2}
            onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, panelWidthM: v } } : o))}
          />
          <LabeledNumber
            label="Panel depth (m)"
            value={obj.solar.panelDepthM}
            step={0.05}
            min={0.2}
            onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, panelDepthM: v } } : o))}
          />
          <LabeledNumber
            label="Gap (m)"
            value={obj.solar.gapM}
            step={0.05}
            min={0}
            onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, gapM: v } } : o))}
          />
          <LabeledNumber
            label="Panel layout rotation Y (deg)"
            value={obj.solar.panelLayoutRotationYDeg ?? 0}
            step={5}
            onChange={(v) =>
              uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, panelLayoutRotationYDeg: v } } : o))
            }
          />
          <div className="text-[11px] text-neutral-400">
            Rotates the field layout: panel depth follows the row direction (like a spline), width stays perpendicular. The
            drawn footprint line does not use this angle. Use the gizmo to move or rotate the whole array (outline + panels).
          </div>
          <LabeledNumber label="Tilt (deg)" value={obj.solar.tiltDeg} step={1} onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, tiltDeg: v } } : o))} />
          <AppearanceColorRow
            label="Panel color"
            value={obj.solar.color}
            fallback="#22c55e"
            onChange={(v) => uo((o) => (o.kind === 'solarArray' ? { ...o, solar: { ...o.solar, color: v } } : o))}
          />
        </Section>
      ) : null}

      {obj.kind === 'utilityBlock' ? (
        <Section title="Utility">
          <LabeledInput label="Subtype" value={obj.utility.subtype ?? 'generic'} readOnly />
          <LabeledNumber label="Width (m)" value={obj.utility.widthM} step={0.1} onChange={(v) => uo( (o) => (o.kind === 'utilityBlock' ? { ...o, utility: { ...o.utility, widthM: v } } : o))} />
          <LabeledNumber label="Depth (m)" value={obj.utility.depthM} step={0.1} onChange={(v) => uo( (o) => (o.kind === 'utilityBlock' ? { ...o, utility: { ...o.utility, depthM: v } } : o))} />
          <LabeledNumber label="Height (m)" value={obj.utility.heightM} step={0.1} onChange={(v) => uo( (o) => (o.kind === 'utilityBlock' ? { ...o, utility: { ...o.utility, heightM: v } } : o))} />
          <AppearanceColorRow
            label="Color"
            value={obj.utility.color}
            fallback={
              (obj.utility.subtype === 'transformer'
                ? '#f97316'
                : obj.utility.subtype === 'energyHouse'
                  ? '#a78bfa'
                  : '#94a3b8') as HexColor
            }
            onChange={(v) => uo( (o) => (o.kind === 'utilityBlock' ? { ...o, utility: { ...o.utility, color: v } } : o))}
          />
        </Section>
      ) : null}

      {obj.kind === 'tree' || obj.kind === 'bush' ? (
        <Section title={obj.kind === 'tree' ? 'Tree' : 'Bush'}>
          <AppearanceColorRow
            label={obj.kind === 'tree' ? 'Foliage color' : 'Color'}
            value={obj.vegetation.color}
            fallback={obj.kind === 'tree' ? '#22c55e' : '#16a34a'}
            onChange={(v) =>
              uo( (o) =>
                o.kind === 'tree' || o.kind === 'bush' ? { ...o, vegetation: { ...o.vegetation, color: v } } : o,
              )
            }
          />
        </Section>
      ) : null}

      {obj.kind === 'customModel' ? (
        <Section title="Imported model">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-200">
            <input
              type="checkbox"
              className="rounded border-neutral-600 bg-neutral-950"
              checked={obj.model.showTexture !== false}
              onChange={(e) =>
                uo((o) =>
                  o.kind === 'customModel' ? { ...o, model: { ...o.model, showTexture: e.target.checked } } : o,
                )
              }
            />
            Show textures (maps from file)
          </label>
          <AppearanceColorRow
            label="Solid / override color"
            value={obj.model.displayColor}
            fallback="#94a3b8"
            onChange={(v) =>
              uo((o) => (o.kind === 'customModel' ? { ...o, model: { ...o.model, displayColor: v } } : o))
            }
          />
          <div className="text-[11px] text-neutral-400">
            Turn off &quot;Show textures&quot; to render the mesh as a single solid color (textures hidden). The color above is used for that
            mode.
          </div>
        </Section>
      ) : null}

      <Section title="Semantic (future AI)">
        <LabeledInput label="Class" value={obj.semantic.classType} readOnly />
        <LabeledInput label="Category ID" value={obj.semantic.categoryId ?? ''} onChange={(v) => uo( (o) => ({ ...o, semantic: { ...o.semantic, categoryId: v || undefined } }))} />
        <LabeledInput label="Material hint" value={obj.semantic.materialHint ?? ''} onChange={(v) => uo( (o) => ({ ...o, semantic: { ...o.semantic, materialHint: v || undefined } }))} />
        <LabeledInput label="Realism prompt hint" value={obj.semantic.realismPromptHint ?? ''} onChange={(v) => uo( (o) => ({ ...o, semantic: { ...o.semantic, realismPromptHint: v || undefined } }))} />
      </Section>
    </div>
  )
}

function AppearanceColorRow({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string
  value: HexColor | undefined
  fallback: HexColor
  onChange: (v: HexColor) => void
}) {
  const shown = normalizeObjectHex(value, fallback)
  return (
    <label className="grid grid-cols-[120px_1fr] items-center gap-2 text-xs">
      <span className="text-neutral-400">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="h-8 w-10 cursor-pointer rounded border border-neutral-800 bg-neutral-950 p-0"
          value={shown}
          onChange={(e) => onChange(e.target.value as HexColor)}
        />
        <input
          className="min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-neutral-100"
          value={value ?? fallback}
          onChange={(e) => {
            const raw = e.target.value.trim()
            if (!/^#[0-9a-fA-F]{6}$/.test(raw)) return
            onChange(raw as HexColor)
          }}
          spellCheck={false}
        />
      </div>
    </label>
  )
}

function normalizeObjectHex(color: HexColor | undefined, fallback: HexColor): string {
  const raw = (color ?? fallback).trim()
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase()
  return fallback.toLowerCase()
}

const DEFAULT_SURFACE_HEX = '#4ade80' as HexColor

function normalizeSurfaceHex(color: HexColor | undefined): string {
  const raw = (color ?? DEFAULT_SURFACE_HEX).trim()
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase()
  return DEFAULT_SURFACE_HEX.toLowerCase()
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{title}</div>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  )
}

function LabeledInput({
  label,
  value,
  onChange,
  readOnly,
}: {
  label: string
  value: string
  onChange?: (v: string) => void
  readOnly?: boolean
}) {
  return (
    <label className="grid grid-cols-[120px_1fr] items-center gap-2 text-xs">
      <span className="text-neutral-400">{label}</span>
      <input
        className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
      />
    </label>
  )
}

function LabeledNumber({
  label,
  value,
  step,
  min,
  max,
  integer,
  onChange,
}: {
  label: string
  value: number
  step: number
  min?: number
  max?: number
  /** Round arrow-key nudges to whole numbers (e.g. rows/cols). */
  integer?: boolean
  onChange: (v: number) => void
}) {
  const bumpFromKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    e.stopPropagation()
    const dir = e.key === 'ArrowUp' ? 1 : -1
    const bump = (e.shiftKey ? step * 10 : step) * dir
    let next = value + bump
    if (integer) next = Math.round(next)
    if (min != null) next = Math.max(min, next)
    if (max != null) next = Math.min(max, next)
    onChange(next)
  }

  return (
    <label className="grid grid-cols-[120px_1fr] items-center gap-2 text-xs">
      <span className="text-neutral-400">{label}</span>
      <input
        className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
        type="number"
        step={step}
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
        onKeyDown={bumpFromKey}
      />
    </label>
  )
}

function Vec3Editor({ label, value, step, onChange }: { label: string; value: Vec3; step: number; onChange: (v: Vec3) => void }) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-start gap-2 text-xs">
      <div className="pt-1 text-neutral-400">{label}</div>
      <div className="grid grid-cols-3 gap-2">
        {(['x', 'y', 'z'] as const).map((axis, idx) => (
          <input
            key={axis}
            className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
            type="number"
            step={step}
            value={Number.isFinite(value[idx]) ? value[idx] : 0}
            onChange={(e) => {
              const next = [...value] as Vec3
              next[idx] = Number(e.target.value)
              onChange(next)
            }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              e.stopPropagation()
              const dir = e.key === 'ArrowUp' ? 1 : -1
              const bump = (e.shiftKey ? step * 10 : step) * dir
              const next = [...value] as Vec3
              next[idx] = next[idx] + bump
              onChange(next)
            }}
          />
        ))}
      </div>
    </div>
  )
}

