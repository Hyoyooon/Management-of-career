import React, { useRef, useState, useEffect } from 'react';
import { TabId } from '../types';
import { Columns2, GripVertical, X } from 'lucide-react';

interface SplitViewWorkspaceProps {
  leftTab: TabId;
  rightTab: TabId | null;
  draggingTab: TabId | null;
  onChangeLeftTab: (tab: TabId) => void;
  onChangeRightTab: (tab: TabId) => void;
  onDropRightSplit: (tab: TabId) => void;
  onCloseSplit: () => void;
  renderView: (tab: TabId, pane: 'left' | 'right') => React.ReactNode;
}

const TAB_LABELS: Record<TabId, string> = {
  monthly: '월별 달력',
  weekly: '주별 달력',
  daily: '일별 업무일지',
};

export const SplitViewWorkspace: React.FC<SplitViewWorkspaceProps> = ({
  leftTab,
  rightTab,
  draggingTab,
  onChangeLeftTab,
  onChangeRightTab,
  onDropRightSplit,
  onCloseSplit,
  renderView,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftRatio, setLeftRatio] = useState<number>(55);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragOverRight, setIsDragOverRight] = useState(false);

  const isSplit = rightTab !== null;

  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(75, Math.max(25, rawPct));
      setLeftRatio(clamped);
    };

    const handlePointerUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isResizing]);

  const handleDragOverRightZone = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverRight) setIsDragOverRight(true);
  };

  const handleDropOnRightZone = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverRight(false);
    const dropped = (e.dataTransfer.getData('text/plain') as TabId) || draggingTab;
    if (dropped && (dropped === 'monthly' || dropped === 'weekly' || dropped === 'daily')) {
      onDropRightSplit(dropped);
    }
  };

  return (
    <div ref={containerRef} className="relative flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden bg-cb-surface-soft">
      {/* Left (or Full) Pane */}
      <section
        className={`flex flex-col min-w-0 min-h-0 bg-cb-canvas overflow-hidden ${
          isSplit ? 'w-full h-1/2 md:h-auto md:w-[var(--split-left-width)] md:shrink-0' : 'w-full flex-1'
        }`}
        style={isSplit ? ({ '--split-left-width': `${leftRatio}%` } as React.CSSProperties) : undefined}
      >
        {isSplit && (
          <div className="h-10 shrink-0 px-4 border-b border-cb-hairline-soft bg-cb-surface-soft flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cb-primary" />
              <span className="text-xs font-semibold text-cb-ink">좌측 패널</span>
              <select
                value={leftTab}
                onChange={(e) => onChangeLeftTab(e.target.value as TabId)}
                className="text-xs font-medium bg-cb-canvas border border-cb-hairline rounded-pill px-2.5 py-0.5 text-cb-ink focus:outline-none focus:border-cb-primary"
              >
                <option value="monthly">월별 달력</option>
                <option value="weekly">주별 달력</option>
                <option value="daily">일별 업무일지</option>
              </select>
            </div>
            <span className="cb-mono-num text-[11px] text-cb-muted">{Math.round(leftRatio)}%</span>
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-auto">{renderView(leftTab, 'left')}</div>
      </section>

      {/* Drag-to-Split Drop Overlay on Right Half when dragging a tab */}
      {draggingTab && (
        <div
          onDragOver={handleDragOverRightZone}
          onDragLeave={() => setIsDragOverRight(false)}
          onDrop={handleDropOnRightZone}
          className={`absolute inset-y-0 right-0 w-1/2 z-30 flex items-center justify-center p-6 transition-all ${
            isDragOverRight
              ? 'bg-cb-primary/10 border-l-2 border-dashed border-cb-primary backdrop-blur-[1px]'
              : 'bg-cb-ink/5 border-l border-dashed border-cb-hairline'
          }`}
        >
          <div className="rounded-xl bg-cb-canvas border border-cb-hairline px-6 py-5 shadow-cb-soft text-center pointer-events-none">
            <Columns2 className="w-6 h-6 text-cb-primary mx-auto mb-2" />
            <p className="text-sm font-semibold text-cb-ink">
              여기에 놓아 &lsquo;{TAB_LABELS[draggingTab]}&rsquo; 분할 열기
            </p>
            <p className="text-xs text-cb-muted mt-1">좌우 화면을 동시에 보며 작업할 수 있습니다</p>
          </div>
        </div>
      )}

      {/* Draggable Resizer Bar + Right Pane */}
      {isSplit && rightTab && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="분할 화면 너비 조절"
            onPointerDown={() => setIsResizing(true)}
            className={`hidden md:flex w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-cb-hairline transition-colors select-none ${
              isResizing ? 'bg-cb-primary/15 border-cb-primary' : 'bg-cb-surface-soft hover:bg-cb-surface-strong'
            }`}
            title="드래그하여 좌우 너비 조절"
          >
            <GripVertical className="w-3.5 h-3.5 text-cb-muted" />
          </div>

          <section
            className="flex-1 flex flex-col min-w-0 min-h-0 bg-cb-canvas overflow-hidden border-t md:border-t-0 border-cb-hairline"
          >
            <div className="h-10 shrink-0 px-4 border-b border-cb-hairline-soft bg-cb-surface-soft flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cb-up" />
                <span className="text-xs font-semibold text-cb-ink">우측 패널</span>
                <select
                  value={rightTab}
                  onChange={(e) => onChangeRightTab(e.target.value as TabId)}
                  className="text-xs font-medium bg-cb-canvas border border-cb-hairline rounded-pill px-2.5 py-0.5 text-cb-ink focus:outline-none focus:border-cb-primary"
                >
                  <option value="monthly">월별 달력</option>
                  <option value="weekly">주별 달력</option>
                  <option value="daily">일별 업무일지</option>
                </select>
              </div>
              <button
                type="button"
                onClick={onCloseSplit}
                className="inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-semibold text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
                title="분할 화면 닫기"
              >
                <X className="w-3.5 h-3.5" />
                <span>분할 해제</span>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto">{renderView(rightTab, 'right')}</div>
          </section>
        </>
      )}
    </div>
  );
};
