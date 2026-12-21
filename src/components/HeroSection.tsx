import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onStartPlanning: () => void;
  onBrowseCatalog: () => void;
  catalogCount: number;
  themeCount: number;
}

export function HeroSection({
  onStartPlanning,
  onBrowseCatalog,
  catalogCount,
  themeCount,
}: HeroSectionProps) {
  return (
    <section className="border-b border-[#E6E4DF]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left editorial lead */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#615F59] mb-4">
              CymbalMart · Offline event planner
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.1vw,3.65rem)] leading-[1.08] tracking-[-0.02em] text-[#171715] text-balance mb-5">
              Turn event intent into a ready-to-buy list.
            </h1>
            <p className="text-[15px] sm:text-base leading-[1.65] text-[#615F59] max-w-[46ch] mb-8">
              Built for busy hosts. Define your party type, theme, budget, guest count, and
              special requests—then review budget alignment, refine constraints, and finalize
              your CymbalMart order in one smooth flow.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartPlanning}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start Event Plan</span>
                <ArrowRight className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="px-4 py-3 text-sm font-medium text-[#171715] hover:text-[#1F4337] underline underline-offset-4 decoration-[#C9C6BF] hover:decoration-[#1F4337] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          </div>

          {/* Right campaign image */}
          <div className="lg:col-span-7">
            <div className="relative w-full aspect-[16/10] lg:h-full lg:min-h-[380px] overflow-hidden rounded-lg bg-[#EFECE6]">
              <SafeImage
                src={HERO_IMAGE}
                alt="Sunlit garden dinner table dressed with stoneware plates, sage linen napkins, fluted coupes, and beeswax taper candles"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column unboxed proof strip */}
        <div className="mt-10 pt-8 border-t border-[#E6E4DF] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="font-mono text-lg font-medium text-[#171715] tabular-nums">
              {catalogCount} items
            </p>
            <p className="text-xs text-[#615F59] mt-1">
              Built-in sample catalog ready immediately
            </p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#171715] tabular-nums">
              {themeCount} themes
            </p>
            <p className="text-xs text-[#615F59] mt-1">
              Coordinated linen, brass, glass, and paper edits
            </p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#171715] tabular-nums">
              +15% buffer
            </p>
            <p className="text-xs text-[#615F59] mt-1">
              Automatic pack rounding per guest and table
            </p>
          </div>
          <div>
            <p className="font-mono text-lg font-medium text-[#171715] tabular-nums">
              Zero API keys
            </p>
            <p className="text-xs text-[#615F59] mt-1">
              Rule-based agent runs locally in your browser
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
