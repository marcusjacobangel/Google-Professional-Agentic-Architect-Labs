import type { NavView } from './Header';

interface FooterProps {
  onNavigate: (view: NavView) => void;
  onResetWorkspace: () => void;
}

export function Footer({ onNavigate, onResetWorkspace }: FooterProps) {
  return (
    <footer className="border-t border-[#E6E4DF] bg-[#F2F0EC]/60 mt-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="font-display text-xl text-[#171715]">CymbalMart</p>
          <p className="text-xs text-[#615F59] mt-1">
            Party Planner Shopping Agent · Built-in sample catalog, saved locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#615F59]">
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="hover:text-[#171715] cursor-pointer"
          >
            Planner
          </button>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="hover:text-[#171715] cursor-pointer"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => onNavigate('themes')}
            className="hover:text-[#171715] cursor-pointer"
          >
            Themes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('saved')}
            className="hover:text-[#171715] cursor-pointer"
          >
            Saved Plans
          </button>
          <button
            type="button"
            onClick={onResetWorkspace}
            className="hover:text-[#171715] underline underline-offset-4 cursor-pointer"
          >
            Reset sample data
          </button>
        </div>
      </div>
    </footer>
  );
}
