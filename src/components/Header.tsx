import { ShoppingBag } from 'lucide-react';

export type NavView = 'planner' | 'catalog' | 'themes' | 'saved';

interface HeaderProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  bagCount: number;
  savedCount: number;
  onOpenBag: () => void;
}

export function Header({ activeView, onNavigate, bagCount, savedCount, onOpenBag }: HeaderProps) {
  const navItems: { id: NavView; label: string }[] = [
    { id: 'planner', label: 'Planner' },
    { id: 'catalog', label: 'Catalog' },
    { id: 'themes', label: 'Themes' },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved Plans' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E6E4DF]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('planner')}
          className="font-display text-2xl font-medium tracking-tight text-[#171715] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          CymbalMart
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#615F59]"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b ${
                  isActive
                    ? 'text-[#171715] border-[#1F4337]'
                    : 'border-transparent hover:text-[#171715] hover:border-[#C9C6BF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onOpenBag}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
        >
          <ShoppingBag className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
          <span>Bag ({bagCount})</span>
        </button>
      </div>

      {/* Compact single-row mobile navigation (keeps sticky total well under 15% viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-5 px-5 py-2 border-t border-[#E6E4DF]/70 overflow-x-auto text-xs font-medium text-[#615F59]"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors cursor-pointer ${
                isActive ? 'text-[#171715] border-[#1F4337]' : 'border-transparent hover:text-[#171715]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
