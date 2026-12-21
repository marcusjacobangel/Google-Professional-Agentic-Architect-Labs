import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import { getProductById } from '../data/catalog';
import type { CartItem } from '../lib/storage';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearBag: () => void;
}

const FREE_SHIPPING_THRESHOLD = 150;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);

  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        if (step === 'confirmed') setStep('bag');
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const product = getProductById(item.productId);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 12;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const total = subtotal + shipping;

  function handlePlaceDemoOrder(e: React.FormEvent) {
    e.preventDefault();
    const ref = `CM-${Math.floor(1000 + Math.random() * 8999)}`;
    setOrderRef(ref);
    setConfirmedTotal(total);
    setConfirmedCount(totalUnits);
    onClearBag();
    setStep('confirmed');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#171715]/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="CymbalMart shopping bag"
    >
      <div
        className="w-full max-w-md bg-[#FAF9F7] h-full flex flex-col shadow-2xl border-l border-[#E6E4DF]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E6E4DF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-[#171715]">
              {step === 'bag'
                ? `CymbalMart Bag (${totalUnits})`
                : step === 'checkout'
                  ? 'Sample Checkout'
                  : 'Order Summary'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-1.5 text-[#615F59] hover:text-[#171715] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {step === 'confirmed' ? (
          <div className="flex-1 p-8 flex flex-col justify-center items-center text-center">
            <div className="w-12 h-12 rounded-full bg-[#1F4337] text-[#FAF9F7] flex items-center justify-center mb-5">
              <Check className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-mono text-xs text-[#615F59] mb-2">
              CymbalMart Order #{orderRef} Confirmed
            </p>
            <h3 className="font-display text-2xl text-[#171715] mb-3">
              Your party list is set.
            </h3>
            <p className="text-sm text-[#615F59] leading-relaxed mb-6">
              This is a local preview checkout — no payment was charged and no external order
              was sent. {confirmedCount} pack{confirmedCount === 1 ? '' : 's'} totaling{' '}
              <span className="font-mono text-[#171715] tabular-nums">
                ${confirmedTotal.toFixed(2)}
              </span>{' '}
              for {name || 'your event'}.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
            >
              Continue planning
            </button>
          </div>
        ) : step === 'checkout' ? (
          <form onSubmit={handlePlaceDemoOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <p className="text-xs text-[#615F59] leading-relaxed pb-4 border-b border-[#E6E4DF]">
                Local sample checkout only — no real card information or external APIs are used.
              </p>
              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium text-[#171715] mb-1.5">
                  Host name
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-10 rounded-md border border-[#D8D5CE] bg-white px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium text-[#171715] mb-1.5">
                  Email for receipt preview
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="host@example.com"
                  className="w-full h-10 rounded-md border border-[#D8D5CE] bg-white px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-date" className="block text-xs font-medium text-[#171715] mb-1.5">
                  Event date
                </label>
                <input
                  id="chk-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full h-10 rounded-md border border-[#D8D5CE] bg-white px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#E6E4DF] space-y-2 text-sm">
                <div className="flex justify-between text-[#615F59]">
                  <span>Items ({totalUnits})</span>
                  <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#615F59]">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between font-medium text-[#171715] pt-2 border-t border-[#E6E4DF]">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-[#E6E4DF] flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="px-4 py-2.5 text-sm font-medium text-[#171715] border border-[#D8D5CE] rounded-md cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
              >
                Confirm Sample Order
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Free shipping note */}
            {items.length > 0 && (
              <div className="px-6 py-3 bg-[#F2F0EC] border-b border-[#E6E4DF] text-xs text-[#615F59]">
                {remainingForFreeShipping > 0 ? (
                  <span className="tabular-nums">
                    Add ${remainingForFreeShipping.toFixed(2)} more for free shipping.
                  </span>
                ) : (
                  <span className="text-[#1F4337] font-medium">
                    Your bag qualifies for free standard shipping.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 divide-y divide-[#E6E4DF]">
              {items.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="font-display text-xl text-[#171715] mb-2">
                    Your bag is empty.
                  </p>
                  <p className="text-sm text-[#615F59]">
                    Apply a shopping agent bundle or add individual items from the catalog.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const product = getProductById(item.productId);
                  if (!product) return null;
                  return (
                    <div key={item.productId} className="py-4 flex gap-4">
                      <div className="w-16 h-16 rounded-md overflow-hidden bg-[#EFECE6] shrink-0">
                        <SafeImage
                          src={product.image}
                          alt={product.name}
                          objectPosition={product.imagePosition}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-[#171715] leading-snug">
                            {product.name}
                          </p>
                          <span className="font-mono text-sm text-[#171715] tabular-nums shrink-0">
                            ${(product.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-[#615F59] mt-0.5">
                          {product.packLabel} · ${product.price} each
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#D8D5CE] bg-white rounded h-7">
                            <button
                              type="button"
                              aria-label={`Decrease ${product.name}`}
                              onClick={() => onUpdateQty(product.id, item.quantity - 1)}
                              className="w-7 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${product.name}`}
                              onClick={() => onUpdateQty(product.id, item.quantity + 1)}
                              className="w-7 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="text-xs text-[#615F59] hover:text-[#8B3A2B] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#E6E4DF] bg-white space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#615F59]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#615F59]">
                    <span>Estimated shipping</span>
                    <span className="font-mono tabular-nums">
                      {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#171715] pt-2 border-t border-[#E6E4DF]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">${total.toFixed(2)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-3 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md transition-colors cursor-pointer"
                >
                  Proceed to Sample Checkout
                </button>
                <button
                  type="button"
                  onClick={onClearBag}
                  className="w-full text-xs text-[#615F59] hover:text-[#171715] cursor-pointer"
                >
                  Clear bag
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
