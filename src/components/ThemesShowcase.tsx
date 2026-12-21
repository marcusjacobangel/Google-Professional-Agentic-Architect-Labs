import { ArrowRight } from 'lucide-react';
import { CATALOG, THEMES, type PartyTheme } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface ThemesShowcaseProps {
  onSelectTheme: (theme: PartyTheme) => void;
}

export function ThemesShowcase({ onSelectTheme }: ThemesShowcaseProps) {
  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6E4DF]">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#615F59] mb-2">
            Curated edits
          </p>
          <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em] text-[#171715] text-balance">
            Start from a coordinated theme.
          </h2>
        </div>
        <p className="text-sm text-[#615F59] max-w-[40ch]">
          Selecting any theme loads its palette, recommended guest count, and starter budget
          directly into the shopping agent.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
        {THEMES.map((theme) => {
          const itemCount = CATALOG.filter((p) => p.themes.includes(theme.id)).length;
          return (
            <article key={theme.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => onSelectTheme(theme)}
                className="block w-full aspect-[4/3] overflow-hidden rounded-lg bg-[#EFECE6] mb-4 text-left cursor-pointer"
              >
                <SafeImage
                  src={theme.heroImage}
                  alt={`${theme.name} party theme styling`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>

              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-1.5" aria-label="Color palette">
                  {theme.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-4 h-4 rounded-full border border-[#171715]/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <span className="text-xs text-[#615F59] tabular-nums">
                  {itemCount} matching items
                </span>
              </div>

              <h3 className="font-display text-2xl text-[#171715] mb-1">{theme.name}</h3>
              <p className="text-xs text-[#615F59] mb-2">{theme.mood}</p>
              <p className="text-sm leading-relaxed text-[#615F59] mb-5 flex-1">
                {theme.shortDesc}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-[#E6E4DF]">
                <span className="text-xs font-mono text-[#171715] tabular-nums">
                  Est. ${theme.estPerGuest}/guest · {theme.recommendedGuests} guests
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTheme(theme)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F4337] hover:text-[#17332A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Plan theme</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
