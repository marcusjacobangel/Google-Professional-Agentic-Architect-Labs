import { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../data/catalog';
import { calculateQuantityForProduct } from '../lib/agentEngine';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  defaultGuests: number;
  onClose: () => void;
  onAddToBag: (productId: string, qty: number) => void;
  onAddToPlan: (productId: string, qty: number) => void;
}

export function ProductDetailModal({
  product,
  defaultGuests,
  onClose,
  onAddToBag,
  onAddToPlan,
}: ProductDetailModalProps) {
  const [guestCalc, setGuestCalc] = useState(defaultGuests);
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      const calc = calculateQuantityForProduct(product, defaultGuests);
      setGuestCalc(defaultGuests);
      setQty(calc.quantity);
      setAddedFeedback(false);
    }
  }, [product, defaultGuests]);

  useEffect(() => {
    if (!product) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const recommended = calculateQuantityForProduct(product, guestCalc);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#171715]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="w-full max-w-4xl bg-[#FAF9F7] rounded-lg overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left image */}
        <div className="md:col-span-6 bg-[#EFECE6] relative min-h-[260px]">
          <SafeImage
            src={product.image}
            alt={product.name}
            objectPosition={product.imagePosition}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Right contiguous purchase module */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <p className="text-xs text-[#615F59]">
              {product.categoryLabel} · {product.sku} · {product.inStock ? 'In stock' : 'Out of stock'}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="p-1 -m-1 text-[#615F59] hover:text-[#171715] cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <h2
            id="product-modal-title"
            className="font-display text-2xl sm:text-3xl text-[#171715] leading-tight mb-2"
          >
            {product.name}
          </h2>

          <div className="flex items-baseline gap-3 mb-5">
            <span className="font-mono text-xl font-medium text-[#171715] tabular-nums">
              ${product.price.toFixed(2)}
            </span>
            <span className="text-xs text-[#615F59]">{product.packLabel}</span>
          </div>

          <p className="text-sm leading-relaxed text-[#615F59] mb-6">{product.description}</p>

          {/* Specs */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-y border-[#E6E4DF] text-xs mb-6">
            <div>
              <dt className="text-[#615F59] mb-0.5">Colorway</dt>
              <dd className="text-[#171715] font-medium flex items-center gap-1.5">
                <span className="flex gap-1">
                  {product.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-2.5 h-2.5 rounded-full border border-[#171715]/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
                <span>{product.colorName}</span>
              </dd>
            </div>
            <div>
              <dt className="text-[#615F59] mb-0.5">Format</dt>
              <dd className="text-[#171715] font-medium">
                {product.reusable ? 'Reusable' : 'Single-use'}
                {product.ecoFriendly ? ' · Eco-friendly' : ''}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#615F59] mb-0.5">Material</dt>
              <dd className="text-[#171715]">{product.material}</dd>
            </div>
          </dl>

          {/* Interactive guest quantity calculator */}
          <div className="p-4 rounded-md bg-white border border-[#E6E4DF] mb-6">
            <div className="flex items-center justify-between gap-4 mb-2">
              <label htmlFor="pdp-guest-calc" className="text-xs font-medium text-[#171715]">
                How many packs for my party?
              </label>
              <input
                id="pdp-guest-calc"
                type="number"
                min={2}
                max={200}
                value={guestCalc}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val) && val >= 2 && val <= 200) {
                    setGuestCalc(val);
                    setQty(calculateQuantityForProduct(product, val).quantity);
                  }
                }}
                className="w-20 h-8 rounded border border-[#D8D5CE] px-2 text-center font-mono text-xs tabular-nums"
              />
            </div>
            <p className="text-xs font-mono text-[#615F59] tabular-nums">
              {recommended.formula}
            </p>
          </div>

          {/* Quantity + CTAs */}
          <div className="mt-auto flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#D8D5CE] bg-white rounded-md h-11">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="w-9 text-center font-mono text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToBag(product.id, qty);
                  setAddedFeedback(true);
                  setTimeout(() => setAddedFeedback(false), 1600);
                }}
                className="flex-1 h-11 inline-flex items-center justify-center gap-2 px-5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md transition-colors cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span className="tabular-nums">
                      Add to Bag · ${(product.price * qty).toFixed(2)}
                    </span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToPlan(product.id, qty);
                onClose();
              }}
              className="w-full h-10 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md transition-colors cursor-pointer"
            >
              Add to active party plan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
