import { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import {
  CATALOG,
  CATEGORIES,
  THEMES,
  type CategoryId,
  type Product,
  type ThemeId,
} from '../data/catalog';
import { SafeImage } from './SafeImage';

interface CatalogSectionProps {
  onAddToBag: (productId: string, qty: number) => void;
  onOpenProduct: (productId: string) => void;
  recentlyAddedId: string | null;
}

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'eco';

export function CatalogSection({
  onAddToBag,
  onOpenProduct,
  recentlyAddedId,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [selectedTheme, setSelectedTheme] = useState<'all' | ThemeId>('all');
  const [ecoOnly, setEcoOnly] = useState(false);
  const [reusableOnly, setReusableOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('featured');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CATALOG.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedTheme !== 'all' && !p.themes.includes(selectedTheme)) return false;
      if (ecoOnly && !p.ecoFriendly) return false;
      if (reusableOnly && !p.reusable) return false;
      if (q) {
        const haystack = `${p.name} ${p.categoryLabel} ${p.material} ${p.colorName} ${p.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'eco') {
      return [...list].sort(
        (a, b) => Number(b.ecoFriendly) - Number(a.ecoFriendly) || Number(b.reusable) - Number(a.reusable),
      );
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [selectedCategory, selectedTheme, ecoOnly, reusableOnly, searchQuery, sortBy]);

  function clearFilters() {
    setSelectedCategory('all');
    setSelectedTheme('all');
    setEcoOnly(false);
    setReusableOnly(false);
    setSearchQuery('');
    setSortBy('featured');
  }

  return (
    <section
      id="catalog-section"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 lg:py-16 border-t border-[#E6E4DF]"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#615F59] mb-2">
            Sample catalog
          </p>
          <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em] text-[#171715]">
            Shop individual goods.
          </h2>
        </div>
        <p className="text-xs font-mono text-[#615F59] tabular-nums">
          Showing {filtered.length} of {CATALOG.length} items
        </p>
      </div>

      {/* Interactive Category Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F2F0EC] rounded-lg overflow-x-auto mb-6">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#171715] shadow-sm'
                  : 'text-[#615F59] hover:text-[#171715]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Search, Theme, Sort, Toggles */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#E6E4DF]">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="w-4 h-4 text-[#8E8B83] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plates, linen, coupes…"
              className="w-full h-10 pl-9 pr-8 rounded-md border border-[#D8D5CE] bg-white text-sm text-[#171715] placeholder:text-[#8E8B83] focus:border-[#1F4337] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#615F59] hover:text-[#171715] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by theme"
            value={selectedTheme}
            onChange={(e) => setSelectedTheme(e.target.value as 'all' | ThemeId)}
            className="h-10 rounded-md border border-[#D8D5CE] bg-white px-3 text-xs font-medium text-[#171715] focus:border-[#1F4337] focus:outline-none"
          >
            <option value="all">All themes</option>
            {THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="h-10 rounded-md border border-[#D8D5CE] bg-white px-3 text-xs font-medium text-[#171715] focus:border-[#1F4337] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="eco">Eco & Reusable First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#171715]">
          <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={ecoOnly}
              onChange={(e) => setEcoOnly(e.target.checked)}
              className="w-4 h-4 accent-[#1F4337] cursor-pointer"
            />
            <span>Eco-friendly</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={reusableOnly}
              onChange={(e) => setReusableOnly(e.target.checked)}
              className="w-4 h-4 accent-[#1F4337] cursor-pointer"
            />
            <span>Reusable</span>
          </label>
          {(selectedCategory !== 'all' ||
            selectedTheme !== 'all' ||
            ecoOnly ||
            reusableOnly ||
            searchQuery) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#615F59] hover:text-[#171715] underline underline-offset-4 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-base text-[#171715] font-medium mb-2">
            No items match those filters.
          </p>
          <p className="text-sm text-[#615F59] mb-5">
            Try clearing your search or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] rounded-md cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11">
          {filtered.map((product: Product) => {
            const added = recentlyAddedId === product.id;
            return (
              <article key={product.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onOpenProduct(product.id)}
                  className="block w-full aspect-[4/3] overflow-hidden rounded-lg bg-[#EFECE6] mb-3.5 text-left cursor-pointer"
                >
                  <SafeImage
                    src={product.image}
                    alt={product.name}
                    objectPosition={product.imagePosition}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                {/* Unboxed metadata row */}
                <div className="flex items-center justify-between gap-2 text-xs text-[#615F59] mb-1">
                  <span>
                    {product.categoryLabel} · {product.packLabel}
                    {product.note ? ` · ${product.note}` : ''}
                  </span>
                  <div className="flex items-center gap-1 shrink-0" aria-label={product.colorName}>
                    {product.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-2.5 h-2.5 rounded-full border border-[#171715]/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Title */}
                <button
                  type="button"
                  onClick={() => onOpenProduct(product.id)}
                  className="text-left text-[15px] font-semibold text-[#171715] hover:text-[#1F4337] transition-colors leading-snug mb-3 cursor-pointer"
                >
                  {product.name}
                </button>

                {/* Baseline price + Add button */}
                <div className="mt-auto pt-3 border-t border-[#E6E4DF] flex items-center justify-between gap-3">
                  <span className="font-mono text-[15px] font-medium text-[#171715] tabular-nums">
                    ${product.price.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToBag(product.id, 1)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      added
                        ? 'bg-[#1F4337] text-[#FAF9F7]'
                        : 'bg-[#F2F0EC] text-[#171715] hover:bg-[#1F4337] hover:text-[#FAF9F7]'
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
