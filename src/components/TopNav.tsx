import React from 'react';
import { AppUser, TabId } from '../types';
import { CalendarDays, Columns2, FileText, FolderKanban, LogOut, TableProperties } from 'lucide-react';

interface TopNavProps {
  leftTab: TabId;
  rightTab: TabId | null;
  isSplit: boolean;
  user: AppUser;
  projectCount: number;
  onSelectTab: (tab: TabId) => void;
  onOpenInSplit: (tab: TabId) => void;
  onOpenProjectMaster: () => void;
  onSignOut: () => void;
  onTabDragStart: (tab: TabId) => void;
  onTabDragEnd: () => void;
}

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'monthly', label: '월별 달력', icon: CalendarDays },
  { id: 'weekly', label: '주별 달력', icon: TableProperties },
  { id: 'daily', label: '일별 업무일지', icon: FileText },
];

export const TopNav: React.FC<TopNavProps> = ({
  leftTab,
  rightTab,
  isSplit,
  user,
  projectCount,
  onSelectTab,
  onOpenInSplit,
  onOpenProjectMaster,
  onSignOut,
  onTabDragStart,
  onTabDragEnd,
}) => {
  return (
    <header className="h-16 shrink-0 border-b border-cb-hairline bg-cb-canvas px-4 sm:px-6 flex items-center justify-between gap-4 z-20">
      {/* Left: Brand Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-cb-primary inline-block" />
          <span className="text-base font-semibold tracking-tight text-cb-ink">WorkLog</span>
        </div>
        {user.isDemo && (
          <span className="hidden sm:inline-flex items-center rounded-pill bg-cb-surface-strong px-2.5 py-0.5 text-[11px] font-semibold text-cb-body">
            DEMO MODE
          </span>
        )}
      </div>

      {/* Center: Chrome-style Main Tabs with Split Icon & Drag-to-Split */}
      <nav
        aria-label="메인 뷰 탭"
        className="flex items-center gap-1.5 bg-cb-surface-soft p-1 rounded-pill border border-cb-hairline overflow-x-auto"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isLeftActive = leftTab === tab.id;
          const isRightActive = isSplit && rightTab === tab.id;
          const isActive = isLeftActive || isRightActive;

          return (
            <div
              key={tab.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', tab.id);
                e.dataTransfer.effectAllowed = 'copyMove';
                onTabDragStart(tab.id);
              }}
              onDragEnd={onTabDragEnd}
              className={`group flex items-center rounded-pill transition-all select-none ${
                isActive
                  ? 'bg-cb-canvas text-cb-ink shadow-cb-soft border border-cb-hairline'
                  : 'text-cb-body hover:text-cb-ink border border-transparent'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className="flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 text-sm font-medium whitespace-nowrap cursor-grab active:cursor-grabbing"
                title="클릭하여 열기 · 우측으로 드래그하여 분할 보기"
              >
                <Icon
                  className={`w-4 h-4 ${
                    isLeftActive
                      ? 'text-cb-primary'
                      : isRightActive
                      ? 'text-cb-up'
                      : 'text-cb-muted'
                  }`}
                />
                <span>{tab.label}</span>
                {isSplit && isLeftActive && (
                  <span className="ml-0.5 text-[10px] font-semibold text-cb-primary bg-cb-primary/10 px-1.5 py-0.5 rounded-pill">
                    좌
                  </span>
                )}
                {isSplit && isRightActive && (
                  <span className="ml-0.5 text-[10px] font-semibold text-cb-up bg-cb-up/10 px-1.5 py-0.5 rounded-pill">
                    우
                  </span>
                )}
              </button>

              {/* Split View Icon Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenInSplit(tab.id);
                }}
                title={`우측 분할 화면으로 '${tab.label}' 열기`}
                className={`mr-1.5 p-1 rounded-full transition-colors ${
                  isRightActive
                    ? 'bg-cb-primary/10 text-cb-primary'
                    : 'text-cb-muted hover:bg-cb-surface-strong hover:text-cb-primary opacity-75 group-hover:opacity-100'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </nav>

      {/* Right: Project Master & User */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenProjectMaster}
          className="inline-flex h-9 items-center gap-2 rounded-pill bg-cb-surface-strong px-3.5 text-xs sm:text-sm font-semibold text-cb-ink transition-colors hover:bg-cb-hairline"
        >
          <FolderKanban className="w-4 h-4 text-cb-primary" />
          <span className="hidden md:inline">프로젝트 관리</span>
          <span className="cb-mono-num rounded-pill bg-cb-canvas px-1.5 py-0.5 text-[11px] font-semibold text-cb-ink border border-cb-hairline">
            {projectCount}
          </span>
        </button>

        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-cb-hairline">
          <div className="h-8 w-8 rounded-full bg-cb-surface-strong flex items-center justify-center text-xs font-semibold text-cb-ink">
            {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
          </div>
          <span className="hidden xl:inline text-xs font-medium text-cb-body max-w-[140px] truncate">
            {user.displayName || user.email}
          </span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          title="로그아웃"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-cb-muted hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
