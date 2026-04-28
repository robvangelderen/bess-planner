import { AssetLibraryPanel } from '@/features/library/AssetLibraryPanel'
import { SceneInventoryPanel } from '@/features/inventory/SceneInventoryPanel'
import { PropertiesPanel } from '@/features/properties/PropertiesPanel'
import { AiRenderPanel } from '@/features/aiRender/AiRenderPanel'
import { TopBar } from '@/features/topbar/TopBar'
import { BottomControls } from '@/features/controls/BottomControls'
import { PlannerViewport } from '@/features/planner/PlannerViewport'
import { WelcomeScreen } from '@/features/intro/WelcomeScreen'
import { useState } from 'react'

export function PlannerLayout() {
  const [leftTab, setLeftTab] = useState<'library' | 'inventory'>('library')
  const [rightTab, setRightTab] = useState<'properties' | 'aiRender'>('properties')
  const [rightFolded, setRightFolded] = useState(false)
  return (
    <div className="h-full w-full bg-neutral-950 text-neutral-100">
      <WelcomeScreen />
      <div className="flex h-full flex-col">
        <TopBar />
        <div className="flex min-h-0 flex-1">
          <div className="w-[320px] shrink-0 border-r border-neutral-800 bg-neutral-950">
            <div className="border-b border-neutral-800 p-2">
              <div className="grid grid-cols-2 gap-2">
                <TabButton active={leftTab === 'library'} onClick={() => setLeftTab('library')}>
                  Library
                </TabButton>
                <TabButton active={leftTab === 'inventory'} onClick={() => setLeftTab('inventory')}>
                  Inventory
                </TabButton>
              </div>
            </div>
            {leftTab === 'library' ? <AssetLibraryPanel /> : <SceneInventoryPanel />}
          </div>
          <div className="min-w-0 flex-1">
            <PlannerViewport />
          </div>
          {rightFolded ? (
            <div className="flex w-10 shrink-0 flex-col border-l border-neutral-800 bg-neutral-950">
              <button
                type="button"
                onClick={() => setRightFolded(false)}
                title="Show properties panel"
                className="flex flex-1 flex-col items-center gap-2 border-b border-neutral-800 py-3 text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100"
              >
                <ChevronLeftIcon className="h-4 w-4 shrink-0" aria-hidden />
                <span
                  className="select-none text-[10px] font-medium uppercase tracking-widest text-neutral-500"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  Properties
                </span>
              </button>
            </div>
          ) : (
            <div className="flex w-[360px] shrink-0 flex-col border-l border-neutral-800 bg-neutral-950">
              <div className="flex shrink-0 items-stretch gap-1 border-b border-neutral-800 p-2">
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                  <TabButton active={rightTab === 'properties'} onClick={() => setRightTab('properties')}>
                    Properties
                  </TabButton>
                  <TabButton active={rightTab === 'aiRender'} onClick={() => setRightTab('aiRender')}>
                    AI render
                  </TabButton>
                </div>
                <button
                  type="button"
                  onClick={() => setRightFolded(true)}
                  title="Hide side panel (more viewport space)"
                  className="shrink-0 rounded-md border border-neutral-800 bg-neutral-900 px-1.5 py-1 text-neutral-400 hover:border-neutral-700 hover:bg-neutral-800 hover:text-neutral-100"
                >
                  <ChevronRightIcon className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {rightTab === 'properties' ? <PropertiesPanel /> : <AiRenderPanel />}
              </div>
            </div>
          )}
        </div>
        <BottomControls />
      </div>
    </div>
  )
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'rounded-md border px-3 py-1.5 text-xs',
        active ? 'border-amber-400 bg-amber-500/10 text-amber-200' : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

