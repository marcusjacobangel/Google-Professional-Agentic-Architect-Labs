import { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  Check,
  Download,
  Mic,
  MicOff,
  Minus,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  CATALOG,
  OCCASIONS,
  THEMES,
  getAlternativesForRole,
  getProductById,
  type OccasionId,
  type ThemeId,
} from '../data/catalog';
import {
  REFINEMENT_SUGGESTIONS,
  STARTER_BRIEFS,
  calculatePlanSubtotal,
  calculateQuantityForProduct,
  getPlanItemMeta,
  type PartyBrief,
  type PartyPlan,
  type StarterBrief,
} from '../lib/agentEngine';
import { useVoiceControl } from '../hooks/useVoiceControl';
import { SafeImage } from './SafeImage';

export type PlannerStep = 'define' | 'review' | 'checkout';

interface FinalizedOrder {
  orderRef: string;
  fulfillment: 'pickup' | 'delivery';
  hostName: string;
  email: string;
  eventDate: string;
  notes: string;
  subtotal: number;
  shipping: number;
  total: number;
  itemCount: number;
}

interface ShoppingAgentSectionProps {
  plan: PartyPlan;
  activeStep: PlannerStep;
  onChangeStep: (step: PlannerStep) => void;
  onApplyStarter: (starter: StarterBrief) => void;
  onGenerateFromBrief: (brief: PartyBrief) => void;
  onRefinePlan: (instruction: string) => void;
  onAutoFitBudget: () => void;
  onUpdateItemQty: (productId: string, newQty: number) => void;
  onUpdateBudget: (newBudget: number) => void;
  onRecalculateGuests: (newGuests: number) => void;
  onSwapItem: (oldProductId: string, newProductId: string) => void;
  onRemoveItem: (productId: string) => void;
  onAddMissingProduct: (productId: string) => void;
  onAddCustomItem: (item: {
    name: string;
    categoryLabel: string;
    unitPrice: number;
    quantity: number;
  }) => void;
  onAddPlanToBag: () => void;
  onSavePlan: () => void;
  onExportPlan: () => void;
  onOpenProduct: (productId: string) => void;
  onResetPlan: () => void;
  onOrderConfirmed: (orderRef: string) => void;
  lastChangeNote?: string | null;
  justAddedPlan: boolean;
  justSavedPlan: boolean;
}

const BUDGET_PRESETS = [120, 180, 260, 350, 500];
const FREE_DELIVERY_THRESHOLD = 150;

export function ShoppingAgentSection({
  plan,
  activeStep,
  onChangeStep,
  onApplyStarter,
  onGenerateFromBrief,
  onRefinePlan,
  onAutoFitBudget,
  onUpdateItemQty,
  onUpdateBudget,
  onRecalculateGuests,
  onSwapItem,
  onRemoveItem,
  onAddMissingProduct,
  onAddCustomItem,
  onAddPlanToBag,
  onSavePlan,
  onExportPlan,
  onOpenProduct,
  onResetPlan,
  onOrderConfirmed,
  lastChangeNote,
  justAddedPlan,
  justSavedPlan,
}: ShoppingAgentSectionProps) {
  // Step 1 draft brief kept synced when starter/theme changes
  const [draftOccasion, setDraftOccasion] = useState<OccasionId>(plan.brief.occasion);
  const [draftTheme, setDraftTheme] = useState<ThemeId>(plan.brief.theme);
  const [draftGuests, setDraftGuests] = useState<number>(plan.brief.guestCount);
  const [draftBudget, setDraftBudget] = useState<number>(plan.brief.budget);
  const [draftEco, setDraftEco] = useState<boolean>(plan.brief.ecoOnly);
  const [draftReusable, setDraftReusable] = useState<boolean>(plan.brief.reusablePreferred);
  const [draftNoBalloons, setDraftNoBalloons] = useState<boolean>(plan.brief.noBalloons);
  const [draftKidSafe, setDraftKidSafe] = useState<boolean>(plan.brief.kidSafe);
  const [draftServingware, setDraftServingware] = useState<boolean>(plan.brief.includeServingware);
  const [draftRequests, setDraftRequests] = useState<string>(plan.brief.specialRequests);
  const [syncedPlanId, setSyncedPlanId] = useState<string>(plan.id);

  // Step 2 UI state
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [addMode, setAddMode] = useState<'closed' | 'catalog' | 'custom'>('closed');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Food & Florals');
  const [customPrice, setCustomPrice] = useState('25');
  const [customQty, setCustomQty] = useState('1');

  // Step 3 refinement & checkout state
  const [refinementInput, setRefinementInput] = useState('');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [hostName, setHostName] = useState('');
  const [hostEmail, setHostEmail] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [hostNotes, setHostNotes] = useState('');
  const [finalizedOrder, setFinalizedOrder] = useState<FinalizedOrder | null>(null);
  const voice = useVoiceControl();

  // Sync draft form whenever a completely new plan is loaded (starter, saved plan, theme)
  if (plan.id !== syncedPlanId) {
    setSyncedPlanId(plan.id);
    setDraftOccasion(plan.brief.occasion);
    setDraftTheme(plan.brief.theme);
    setDraftGuests(plan.brief.guestCount);
    setDraftBudget(plan.brief.budget);
    setDraftEco(plan.brief.ecoOnly);
    setDraftReusable(plan.brief.reusablePreferred);
    setDraftNoBalloons(plan.brief.noBalloons);
    setDraftKidSafe(plan.brief.kidSafe);
    setDraftServingware(plan.brief.includeServingware);
    setDraftRequests(plan.brief.specialRequests);
    setFinalizedOrder(null);
  }

  const subtotal = calculatePlanSubtotal(plan.items);
  const budgetDiff = plan.brief.budget - subtotal;
  const pctUsed = Math.min(100, Math.round((subtotal / Math.max(1, plan.brief.budget)) * 100));
  const perGuest = subtotal / Math.max(1, plan.brief.guestCount);
  const totalPacks = plan.items.reduce((acc, i) => acc + i.quantity, 0);
  const tablesEstimate = Math.max(1, Math.ceil(draftGuests / 8));

  const shippingFee =
    fulfillment === 'pickup' || subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 12;
  const finalTotal = subtotal + shippingFee;
  const finalDiff = plan.brief.budget - finalTotal;

  const categorySpend = new Map<string, number>();
  for (const item of plan.items) {
    const meta = getPlanItemMeta(item);
    if (!meta) continue;
    categorySpend.set(
      meta.categoryLabel,
      (categorySpend.get(meta.categoryLabel) ?? 0) + meta.unitPrice * item.quantity,
    );
  }

  const missingProducts = CATALOG.filter((p) => {
    if (plan.items.some((i) => i.productId === p.id)) return false;
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.categoryLabel} ${p.colorName}`.toLowerCase().includes(q);
  });

  function handleCustomItemSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = customName.trim();
    const unitPrice = parseFloat(customPrice);
    const quantity = Math.max(1, parseInt(customQty, 10) || 1);
    if (!name || Number.isNaN(unitPrice) || unitPrice < 0) return;
    onAddCustomItem({
      name,
      categoryLabel: customCategory,
      unitPrice,
      quantity,
    });
    setCustomName('');
    setCustomPrice('25');
    setCustomQty('1');
  }

  const activeConstraints: string[] = [];
  if (plan.brief.ecoOnly) activeConstraints.push('Eco-friendly');
  if (plan.brief.reusablePreferred) activeConstraints.push('Reusable preferred');
  if (plan.brief.kidSafe) activeConstraints.push('Shatterproof');
  if (plan.brief.noBalloons) activeConstraints.push('No balloons');
  if (!plan.brief.includeServingware) activeConstraints.push('No servingware');

  function handleBuildList(e: React.FormEvent) {
    e.preventDefault();
    const nextBrief: PartyBrief = {
      occasion: draftOccasion,
      theme: draftTheme,
      guestCount: Math.max(2, Math.min(200, draftGuests)),
      budget: Math.max(40, draftBudget),
      ecoOnly: draftEco,
      reusablePreferred: draftReusable,
      noBalloons: draftNoBalloons,
      kidSafe: draftKidSafe,
      includeServingware: draftServingware,
      specialRequests: draftRequests.trim(),
      promptSummary: draftRequests.trim(),
    };
    setFinalizedOrder(null);
    onGenerateFromBrief(nextBrief);
    onChangeStep('review');
  }

  function handleRefinementSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = refinementInput.trim();
    if (!cleaned) return;
    onRefinePlan(cleaned);
    setRefinementInput('');
  }

  function handleFinalizeOrder(e: React.FormEvent) {
    e.preventDefault();
    const ref = `CM-${Math.floor(1000 + Math.random() * 8999)}`;
    setFinalizedOrder({
      orderRef: ref,
      fulfillment,
      hostName: hostName.trim() || 'Event Host',
      email: hostEmail.trim(),
      eventDate,
      notes: hostNotes.trim(),
      subtotal,
      shipping: shippingFee,
      total: finalTotal,
      itemCount: totalPacks,
    });
    onSavePlan();
    onOrderConfirmed(ref);
  }

  const steps: { id: PlannerStep; num: string; title: string; desc: string }[] = [
    { id: 'define', num: '01', title: 'Define event', desc: 'Type, theme, budget & requests' },
    { id: 'review', num: '02', title: 'Review list', desc: 'Align items with total budget' },
    { id: 'checkout', num: '03', title: 'Refine & checkout', desc: 'Adjust constraints & finalize' },
  ];

  return (
    <section
      id="planner-workspace"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 py-10 lg:py-14"
    >
      {/* Top Planner Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#615F59] mb-2">
            CymbalMart Shopping Agent
          </p>
          <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em] text-[#171715] text-balance">
            {plan.name}
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#615F59]">
          <span className="tabular-nums">{plan.brief.guestCount} guests</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">${plan.brief.budget} budget</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setFinalizedOrder(null);
              onResetPlan();
            }}
            className="inline-flex items-center gap-1 font-medium text-[#171715] hover:text-[#1F4337] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive 3-Step CUJ Stepper */}
      <div
        role="tablist"
        aria-label="Event planning steps"
        className="grid grid-cols-1 sm:grid-cols-3 border-y border-[#E6E4DF] mb-10"
      >
        {steps.map((s) => {
          const isCurrent = activeStep === s.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => {
                setFinalizedOrder(null);
                onChangeStep(s.id);
              }}
              className={`py-4 px-4 text-left transition-colors border-b-2 cursor-pointer flex items-baseline gap-3 ${
                isCurrent
                  ? 'border-[#1F4337] bg-white text-[#171715]'
                  : 'border-transparent text-[#615F59] hover:text-[#171715] hover:bg-[#F2F0EC]/60'
              }`}
            >
              <span className="font-mono text-xs tabular-nums shrink-0">{s.num}</span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{s.title}</span>
                <span className="block text-xs text-[#615F59] truncate">{s.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* STEP 1: DEFINE EVENT                                                */}
      {/* =================================================================== */}
      {activeStep === 'define' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Quick-start presets sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              <h3 className="font-display text-2xl text-[#171715] mb-2">
                Short on time?
              </h3>
              <p className="text-sm text-[#615F59] leading-relaxed">
                Pick a sample event template below to pre-fill party type, theme, budget,
                and special requests—or customize every detail yourself.
              </p>
            </div>

            <div className="divide-y divide-[#E6E4DF] border-y border-[#E6E4DF]">
              {STARTER_BRIEFS.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => {
                    onApplyStarter(starter);
                    setDraftOccasion(starter.occasion);
                    setDraftTheme(starter.theme);
                    setDraftGuests(starter.guestCount);
                    setDraftBudget(starter.budget);
                    setDraftEco(starter.ecoOnly);
                    setDraftReusable(starter.reusablePreferred);
                    setDraftNoBalloons(starter.noBalloons);
                    setDraftKidSafe(starter.kidSafe);
                    setDraftServingware(starter.includeServingware);
                    setDraftRequests(starter.specialRequests);
                  }}
                  className="w-full py-4 text-left group cursor-pointer flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#171715] group-hover:text-[#1F4337] transition-colors">
                      {starter.label}
                    </p>
                    <p className="text-xs text-[#615F59] mt-1 leading-relaxed">
                      ${starter.budget} budget · {starter.specialRequests}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[#8E8B83] group-hover:text-[#1F4337] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Structured Define Event Form */}
          <form
            onSubmit={handleBuildList}
            className="lg:col-span-8 bg-white border border-[#E6E4DF] rounded-lg p-6 sm:p-8 space-y-8"
          >
            {/* 1. Party Type */}
            <div>
              <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-3">
                Party type
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {OCCASIONS.map((occ) => {
                  const selected = draftOccasion === occ.id;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setDraftOccasion(occ.id)}
                      className={`px-3.5 py-2.5 text-sm font-medium rounded-md border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1F4337] bg-[#1F4337] text-[#FAF9F7]'
                          : 'border-[#E6E4DF] bg-[#FAF9F7] text-[#171715] hover:border-[#8E8B83]'
                      }`}
                    >
                      {occ.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Theme */}
            <div>
              <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-3">
                Theme palette
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {THEMES.map((theme) => {
                  const selected = draftTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setDraftTheme(theme.id)}
                      className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1F4337] bg-[#FAF9F7]'
                          : 'border-[#E6E4DF] bg-white hover:border-[#8E8B83]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1">
                          {theme.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-3.5 h-3.5 rounded-full border border-[#171715]/10"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        {selected && <Check className="w-4 h-4 text-[#1F4337]" aria-hidden="true" />}
                      </div>
                      <p className="text-sm font-semibold text-[#171715]">{theme.name}</p>
                      <p className="text-xs text-[#615F59] mt-0.5 tabular-nums">
                        Est. ${theme.estPerGuest}/guest
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Guests & Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-[#E6E4DF]">
              <div>
                <label htmlFor="define-guests" className="block text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-2">
                  Guest count
                </label>
                <div className="flex items-center h-11 rounded-md border border-[#D8D5CE] bg-white">
                  <button
                    type="button"
                    aria-label="Decrease guests"
                    onClick={() => setDraftGuests((g) => Math.max(2, g - 2))}
                    className="w-11 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    id="define-guests"
                    type="number"
                    min={2}
                    max={200}
                    value={draftGuests}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val) && val >= 2 && val <= 200) setDraftGuests(val);
                    }}
                    className="flex-1 text-center font-mono text-base text-[#171715] tabular-nums focus:outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    aria-label="Increase guests"
                    onClick={() => setDraftGuests((g) => Math.min(200, g + 2))}
                    className="w-11 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-xs text-[#615F59] mt-2 tabular-nums">
                  Estimated {tablesEstimate} table{tablesEstimate > 1 ? 's' : ''} (8 guests/table) · +15% plate buffer included
                </p>
              </div>

              <div>
                <label htmlFor="define-budget" className="block text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-2">
                  Total budget (USD)
                </label>
                <input
                  id="define-budget"
                  type="number"
                  min={40}
                  max={5000}
                  step={10}
                  value={draftBudget}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val) && val >= 40) setDraftBudget(val);
                  }}
                  className="w-full h-11 rounded-md border border-[#D8D5CE] bg-white px-4 font-mono text-base text-[#171715] tabular-nums focus:border-[#1F4337] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {BUDGET_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDraftBudget(amt)}
                      className={`px-2.5 py-1 text-xs font-mono rounded transition-colors tabular-nums cursor-pointer ${
                        draftBudget === amt
                          ? 'bg-[#1F4337] text-[#FAF9F7]'
                          : 'bg-[#F2F0EC] text-[#171715] hover:bg-[#E6E3DC]'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Special requests & constraints */}
            <div className="pt-2 border-t border-[#E6E4DF] space-y-4">
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <label htmlFor="define-requests" className="block text-xs font-medium tracking-[0.06em] uppercase text-[#615F59]">
                    Special requests
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (voice.isListening) {
                        voice.stopListening();
                      } else {
                        voice.startListening({
                          onFinalTranscript: (transcript) => {
                            setDraftRequests((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
                          },
                        });
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                      voice.isListening ? 'text-[#8B3A2B]' : 'text-[#1F4337] hover:text-[#17332A]'
                    }`}
                  >
                    {voice.isListening ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop dictating</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dictate</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="define-requests"
                  rows={2}
                  value={draftRequests}
                  onChange={(e) => setDraftRequests(e.target.value)}
                  placeholder='e.g. "Allergy/menu place cards, shatterproof cups, string lights, no balloons, and a cake stand"'
                  className="w-full rounded-md border border-[#D8D5CE] bg-[#FAF9F7] px-4 py-2.5 text-sm text-[#171715] placeholder:text-[#8E8B83] focus:border-[#1F4337] focus:bg-white focus:outline-none resize-none"
                />
                {voice.isListening && (
                  <p className="text-xs text-[#1F4337] mt-1.5">
                    Listening… {voice.interimTranscript ? `"${voice.interimTranscript}"` : 'speak your special requests'}
                  </p>
                )}
                {voice.voiceError && !voice.isListening && (
                  <p className="text-xs text-[#8B3A2B] mt-1.5">{voice.voiceError}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#171715]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftEco}
                    onChange={(e) => setDraftEco(e.target.checked)}
                    className="w-4 h-4 accent-[#1F4337] cursor-pointer"
                  />
                  <span>Eco-friendly materials</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftReusable}
                    onChange={(e) => setDraftReusable(e.target.checked)}
                    className="w-4 h-4 accent-[#1F4337] cursor-pointer"
                  />
                  <span>Prefer reusable pieces</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftKidSafe}
                    onChange={(e) => setDraftKidSafe(e.target.checked)}
                    className="w-4 h-4 accent-[#1F4337] cursor-pointer"
                  />
                  <span>Kid-safe / shatterproof only</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftNoBalloons}
                    onChange={(e) => setDraftNoBalloons(e.target.checked)}
                    className="w-4 h-4 accent-[#1F4337] cursor-pointer"
                  />
                  <span>Skip balloons</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftServingware}
                    onChange={(e) => setDraftServingware(e.target.checked)}
                    className="w-4 h-4 accent-[#1F4337] cursor-pointer"
                  />
                  <span>Include cake & servingware</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E6E4DF] flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#615F59] tabular-nums">
                Target allowance: ${(draftBudget / Math.max(1, draftGuests)).toFixed(2)} per guest
              </p>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Generate Shopping List</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 2: REVIEW LIST & ALIGN BUDGET                                  */}
      {/* =================================================================== */}
      {activeStep === 'review' && (
        <div className="space-y-8">
          {/* Budget Alignment Strip */}
          <div className="bg-white border border-[#E6E4DF] rounded-lg p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E6E4DF]">
              <div>
                <p className="text-xs text-[#615F59] mb-1">
                  {plan.items.length} CymbalMart products · {totalPacks} packs total
                  {activeConstraints.length > 0 ? ` · ${activeConstraints.join(' · ')}` : ''}
                </p>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-3xl font-medium text-[#171715] tabular-nums">
                    ${subtotal.toFixed(2)}
                  </span>
                  <span className="font-mono text-xs text-[#615F59] tabular-nums">
                    (${perGuest.toFixed(2)} / guest)
                  </span>
                  <span
                    className={`text-sm font-medium tabular-nums ${
                      budgetDiff >= 0 ? 'text-[#1F4337]' : 'text-[#8B3A2B]'
                    }`}
                  >
                    {budgetDiff >= 0
                      ? `$${budgetDiff.toFixed(2)} under your $${plan.brief.budget} budget`
                      : `$${Math.abs(budgetDiff).toFixed(2)} over your $${plan.brief.budget} budget`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {voice.supportsSynthesis && (
                  <button
                    type="button"
                    onClick={() => {
                      if (voice.isSpeaking && voice.speakingId === 'review-summary') {
                        voice.stopSpeaking();
                      } else {
                        const budgetStatus =
                          budgetDiff >= 0
                            ? `${budgetDiff.toFixed(0)} dollars under your ${plan.brief.budget} dollar budget`
                            : `${Math.abs(budgetDiff).toFixed(0)} dollars over your ${plan.brief.budget} dollar budget`;
                        voice.speak(
                          `Your ${plan.name} list has ${plan.items.length} products and ${totalPacks} packs totaling ${subtotal.toFixed(2)} dollars, or ${perGuest.toFixed(2)} dollars per guest. That is ${budgetStatus}.`,
                          'review-summary',
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#1F4337] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {voice.isSpeaking && voice.speakingId === 'review-summary' ? (
                      <>
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Stop audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Read summary</span>
                      </>
                    )}
                  </button>
                )}
                {budgetDiff < 0 && (
                  <button
                    type="button"
                    onClick={onAutoFitBudget}
                    className="px-4 py-2 text-xs font-medium text-[#FAF9F7] bg-[#8B3A2B] hover:bg-[#702E22] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Auto-Fit to Budget
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChangeStep('define')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Event</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStep('checkout')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <span>Refine & Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="h-1.5 w-full bg-[#EFECE6] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    budgetDiff >= 0 ? 'bg-[#1F4337]' : 'bg-[#8B3A2B]'
                  }`}
                  style={{ width: `${Math.min(100, pctUsed)}%` }}
                />
              </div>
              <div className="mt-4 pt-4 border-t border-[#E6E4DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#615F59]">
                    <span>Budget ceiling</span>
                    <span className="inline-flex items-center border border-[#D8D5CE] rounded bg-[#FAF9F7] px-2 h-8">
                      <span className="text-[#615F59] mr-0.5">$</span>
                      <input
                        type="number"
                        min={40}
                        max={10000}
                        step={10}
                        aria-label="Edit budget ceiling"
                        value={plan.brief.budget}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!Number.isNaN(val) && val >= 40) onUpdateBudget(val);
                        }}
                        className="w-16 font-mono text-xs text-[#171715] tabular-nums bg-transparent focus:outline-none"
                      />
                    </span>
                  </label>

                  <div className="inline-flex items-center gap-2 text-[#615F59]">
                    <span>Guests</span>
                    <div className="inline-flex items-center border border-[#D8D5CE] rounded bg-[#FAF9F7] h-8">
                      <button
                        type="button"
                        aria-label="Decrease guests and recalculate packs"
                        onClick={() => onRecalculateGuests(Math.max(2, plan.brief.guestCount - 2))}
                        className="w-7 h-full flex items-center justify-center hover:text-[#171715] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs text-[#171715] tabular-nums">
                        {plan.brief.guestCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase guests and recalculate packs"
                        onClick={() => onRecalculateGuests(Math.min(200, plan.brief.guestCount + 2))}
                        className="w-7 h-full flex items-center justify-center hover:text-[#171715] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {lastChangeNote && (
                  <p className="text-xs font-mono text-[#1F4337] tabular-nums">
                    {lastChangeNote}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#615F59]">
                {Array.from(categorySpend.entries()).map(([cat, amount]) => (
                  <span key={cat} className="tabular-nums">
                    {cat}: <span className="font-mono text-[#171715]">${amount.toFixed(0)}</span>
                  </span>
                ))}
              </div>
            </div>

            {plan.brief.specialRequests && (
              <p className="mt-4 pt-4 border-t border-[#E6E4DF] text-xs text-[#615F59]">
                Special requests considered:{' '}
                <span className="text-[#171715]">{plan.brief.specialRequests}</span>
              </p>
            )}
          </div>

          {/* Itemized Review Ledger */}
          <div className="bg-white border border-[#E6E4DF] rounded-lg px-6 sm:px-8 py-4">
            <div className="divide-y divide-[#E6E4DF]">
              {plan.items.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-[#615F59] mb-4">
                    Your list is empty. Return to Step 1 to generate a list or add items below.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeStep('define')}
                    className="px-4 py-2 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] rounded-md cursor-pointer"
                  >
                    Define Event
                  </button>
                </div>
              ) : (
                plan.items.map((item) => {
                  const meta = getPlanItemMeta(item);
                  if (!meta) return null;
                  const product = meta.isCustom ? null : getProductById(item.productId);
                  const alternatives = product ? getAlternativesForRole(product.role, product.id) : [];
                  const isSwapping = swappingId === item.productId;
                  const qtyChanged = item.quantity !== item.recommendedQty;

                  return (
                    <div key={item.productId} className="py-5">
                      <div className="flex gap-4 items-start">
                        {meta.image ? (
                          <button
                            type="button"
                            onClick={() => onOpenProduct(item.productId)}
                            className="w-20 h-16 sm:w-24 sm:h-[72px] rounded-md overflow-hidden bg-[#EFECE6] shrink-0 cursor-pointer"
                          >
                            <SafeImage
                              src={meta.image}
                              alt={meta.name}
                              objectPosition={meta.imagePosition}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-20 h-16 sm:w-24 sm:h-[72px] rounded-md bg-[#F2F0EC] border border-[#E6E4DF] shrink-0 flex items-center justify-center text-[11px] font-medium text-[#615F59] px-2 text-center">
                            Custom item
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div className="min-w-0">
                              {product ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(product.id)}
                                  className="text-left text-[15px] font-semibold text-[#171715] hover:text-[#1F4337] cursor-pointer"
                                >
                                  {meta.name}
                                </button>
                              ) : (
                                <p className="text-[15px] font-semibold text-[#171715]">{meta.name}</p>
                              )}
                              <p className="text-xs text-[#615F59] mt-0.5 tabular-nums">
                                {meta.sku ? `${meta.sku} · ` : 'Custom · '}
                                {meta.categoryLabel} · {meta.packLabel} · ${meta.unitPrice.toFixed(2)} ea
                                {meta.colorName ? ` · ${meta.colorName}` : ''}
                              </p>
                            </div>
                            <span className="font-mono text-[15px] font-medium text-[#171715] tabular-nums shrink-0">
                              ${(meta.unitPrice * item.quantity).toFixed(2)}
                            </span>
                          </div>

                          <p className="text-xs text-[#615F59] mt-1.5">
                            {item.reason} · <span className="font-mono tabular-nums">{item.formula}</span>
                          </p>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="inline-flex items-center border border-[#D8D5CE] rounded-md h-8">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${meta.name}`}
                                  onClick={() => onUpdateItemQty(item.productId, item.quantity - 1)}
                                  className="w-8 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  max={99}
                                  aria-label={`Quantity for ${meta.name}`}
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!Number.isNaN(val) && val >= 1 && val <= 99) {
                                      onUpdateItemQty(item.productId, val);
                                    }
                                  }}
                                  className="w-10 text-center font-mono text-xs text-[#171715] tabular-nums bg-transparent focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${meta.name}`}
                                  onClick={() => onUpdateItemQty(item.productId, item.quantity + 1)}
                                  className="w-8 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>

                              {qtyChanged && !meta.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateItemQty(item.productId, item.recommendedQty)}
                                  className="text-[11px] font-medium text-[#615F59] hover:text-[#1F4337] underline underline-offset-2 cursor-pointer tabular-nums"
                                >
                                  Reset to ×{item.recommendedQty}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-4 text-xs">
                              {product && alternatives.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSwappingId(isSwapping ? null : product.id)}
                                  className="inline-flex items-center gap-1 font-medium text-[#1F4337] hover:text-[#17332A] cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isSwapping ? 'Close swaps' : 'Swap for budget/style'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.productId)}
                                className="inline-flex items-center gap-1 text-[#615F59] hover:text-[#8B3A2B] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {product && isSwapping && alternatives.length > 0 && (
                        <div className="mt-3 sm:ml-28 p-3.5 rounded-md bg-[#FAF9F7] border border-[#E6E4DF]">
                          <p className="text-xs font-medium text-[#615F59] mb-2">
                            Same-category alternatives
                          </p>
                          <div className="space-y-2">
                            {alternatives.map((alt) => {
                              const calc = calculateQuantityForProduct(alt, plan.brief.guestCount);
                              const altTotal = alt.price * calc.quantity;
                              const delta = altTotal - product.price * item.quantity;
                              return (
                                <div
                                  key={alt.id}
                                  className="flex items-center justify-between gap-3 py-1.5 border-b border-[#E6E4DF]/70 last:border-b-0"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium text-[#171715] truncate">
                                      {alt.name}
                                    </p>
                                    <p className="text-[11px] text-[#615F59] tabular-nums">
                                      {calc.quantity} × ${alt.price} ({alt.packLabel}) ·{' '}
                                      {delta === 0
                                        ? 'Same total'
                                        : delta < 0
                                          ? `Saves $${Math.abs(delta).toFixed(0)}`
                                          : `+$${delta.toFixed(0)}`}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSwapItem(product.id, alt.id);
                                      setSwappingId(null);
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Use this
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Add Catalog or Custom Item Controls */}
            <div className="py-4 border-t border-[#E6E4DF]">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setAddMode(addMode === 'catalog' ? 'closed' : 'catalog')}
                  className="text-xs font-medium text-[#1F4337] hover:text-[#17332A] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{addMode === 'catalog' ? 'Close catalog picker' : 'Add CymbalMart item'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode(addMode === 'custom' ? 'closed' : 'custom')}
                  className="text-xs font-medium text-[#171715] hover:text-[#1F4337] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{addMode === 'custom' ? 'Close custom form' : 'Add custom item'}</span>
                </button>
              </div>

              {addMode === 'catalog' && (
                <div className="mt-3 border border-[#E6E4DF] rounded-md p-3 bg-[#FAF9F7]">
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Filter catalog items (e.g. lanterns, coupes, plates)…"
                    className="w-full h-9 px-3 mb-2 rounded border border-[#D8D5CE] bg-white text-xs text-[#171715] focus:border-[#1F4337] focus:outline-none"
                  />
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#E6E4DF]">
                    {missingProducts.length === 0 ? (
                      <p className="py-4 text-xs text-[#615F59] text-center">
                        No matching items left to add.
                      </p>
                    ) : (
                      missingProducts.map((p) => {
                        const calc = calculateQuantityForProduct(p, plan.brief.guestCount);
                        return (
                          <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#171715] truncate">{p.name}</p>
                              <p className="text-[11px] text-[#615F59] tabular-nums">
                                {p.categoryLabel} · {calc.quantity}× recommended (${(calc.quantity * p.price).toFixed(2)})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAddMissingProduct(p.id)}
                              className="px-2.5 py-1 text-xs font-medium text-[#171715] bg-white border border-[#D8D5CE] hover:border-[#171715] rounded whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {addMode === 'custom' && (
                <form
                  onSubmit={handleCustomItemSubmit}
                  className="mt-3 p-4 rounded-md bg-[#FAF9F7] border border-[#E6E4DF] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-5">
                    <label htmlFor="custom-item-name" className="block text-[11px] text-[#615F59] mb-1">
                      Item name
                    </label>
                    <input
                      id="custom-item-name"
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Bakery layer cake"
                      className="w-full h-9 rounded border border-[#D8D5CE] bg-white px-2.5 text-xs focus:border-[#1F4337] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="custom-item-cat" className="block text-[11px] text-[#615F59] mb-1">
                      Category
                    </label>
                    <select
                      id="custom-item-cat"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="w-full h-9 rounded border border-[#D8D5CE] bg-white px-2 text-xs focus:border-[#1F4337] focus:outline-none"
                    >
                      <option value="Food & Florals">Food & Florals</option>
                      <option value="Drinks & Ice">Drinks & Ice</option>
                      <option value="Decor">Decor</option>
                      <option value="Rentals & Misc">Rentals & Misc</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="custom-item-price" className="block text-[11px] text-[#615F59] mb-1">
                      Price ($)
                    </label>
                    <input
                      id="custom-item-price"
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      className="w-full h-9 rounded border border-[#D8D5CE] bg-white px-2 font-mono text-xs tabular-nums focus:border-[#1F4337] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label htmlFor="custom-item-qty" className="block text-[11px] text-[#615F59] mb-1">
                      Qty
                    </label>
                    <input
                      id="custom-item-qty"
                      type="number"
                      min={1}
                      max={99}
                      required
                      value={customQty}
                      onChange={(e) => setCustomQty(e.target.value)}
                      className="w-full h-9 rounded border border-[#D8D5CE] bg-white px-2 font-mono text-xs text-center tabular-nums focus:border-[#1F4337] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <button
                      type="submit"
                      className="w-full h-9 rounded bg-[#1F4337] hover:bg-[#17332A] text-[#FAF9F7] text-xs font-medium cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="pt-5 pb-2 border-t border-[#E6E4DF] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onSavePlan}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
              >
                {justSavedPlan ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1F4337]" aria-hidden="true" />
                    <span>Saved to Library</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Snapshot</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangeStep('checkout')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
              >
                <span>Continue to Refine & Checkout</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STEP 3: REFINE CONSTRAINTS & CHECKOUT                               */}
      {/* =================================================================== */}
      {activeStep === 'checkout' && (
        finalizedOrder ? (
          <div className="max-w-2xl mx-auto bg-white border border-[#E6E4DF] rounded-lg p-8 sm:p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-[#1F4337] text-[#FAF9F7] flex items-center justify-center mx-auto mb-5">
              <Check className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-mono text-xs text-[#615F59] mb-2">
              CymbalMart Confirmation #{finalizedOrder.orderRef}
            </p>
            <h3 className="font-display text-3xl text-[#171715] mb-3">
              Plan finalized and saved.
            </h3>
            <p className="text-sm text-[#615F59] leading-relaxed mb-6">
              This is a local sample checkout with built-in catalog data—no card was charged
              and no external API calls were made. Your plan is saved in your Saved Plans library.
            </p>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#E6E4DF] text-xs text-left mb-7">
              <div>
                <dt className="text-[#615F59] mb-1">Host</dt>
                <dd className="font-medium text-[#171715]">{finalizedOrder.hostName}</dd>
              </div>
              <div>
                <dt className="text-[#615F59] mb-1">Fulfillment</dt>
                <dd className="font-medium text-[#171715]">
                  {finalizedOrder.fulfillment === 'pickup' ? 'Curbside Pickup' : 'Standard Delivery'}
                </dd>
              </div>
              <div>
                <dt className="text-[#615F59] mb-1">Packs</dt>
                <dd className="font-mono text-[#171715] tabular-nums">{finalizedOrder.itemCount}</dd>
              </div>
              <div>
                <dt className="text-[#615F59] mb-1">Total</dt>
                <dd className="font-mono text-[#171715] tabular-nums">
                  ${finalizedOrder.total.toFixed(2)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onExportPlan}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Checklist</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFinalizedOrder(null);
                  onResetPlan();
                  onChangeStep('define');
                }}
                className="px-5 py-2.5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
              >
                Plan Another Event
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* LEFT: Constraint Refinement Console */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h3 className="font-display text-2xl text-[#171715] mb-1.5">
                  Adjust for last-minute constraints
                </h3>
                <p className="text-sm text-[#615F59] leading-relaxed">
                  Ask the local CymbalMart shopping agent to trim spend, switch to shatterproof
                  or eco-friendly options, scale guest count, or add/remove items before you
                  finalize.
                </p>
              </div>

              <form onSubmit={handleRefinementSubmit} className="space-y-3">
                <textarea
                  rows={3}
                  value={refinementInput}
                  onChange={(e) => setRefinementInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleRefinementSubmit(e);
                    }
                  }}
                  placeholder='e.g. "Lower budget to $180, make it shatterproof, and remove balloons"'
                  className="w-full rounded-md border border-[#D8D5CE] bg-white px-4 py-3 text-sm text-[#171715] placeholder:text-[#8E8B83] focus:border-[#1F4337] focus:outline-none resize-none"
                />
                {voice.isListening && (
                  <p className="text-xs text-[#1F4337]">
                    Listening… {voice.interimTranscript ? `"${voice.interimTranscript}"` : 'speak your constraint update'}
                  </p>
                )}
                {voice.voiceError && !voice.isListening && (
                  <p className="text-xs text-[#8B3A2B]">{voice.voiceError}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (voice.isListening) {
                        voice.stopListening();
                      } else {
                        voice.startListening({
                          onFinalTranscript: (transcript) => {
                            onRefinePlan(transcript);
                            setRefinementInput('');
                            if (voice.supportsSynthesis) {
                              voice.speak(`Applied adjustment: ${transcript}`, 'refine-confirm');
                            }
                          },
                        });
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border cursor-pointer ${
                      voice.isListening
                        ? 'bg-[#8B3A2B] border-[#8B3A2B] text-[#FAF9F7]'
                        : 'bg-white border-[#D8D5CE] text-[#171715] hover:border-[#1F4337]'
                    }`}
                  >
                    {voice.isListening ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop listening</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Speak adjustment</span>
                      </>
                    )}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Apply Adjustment</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-x-3.5 gap-y-2">
                {REFINEMENT_SUGGESTIONS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onRefinePlan(label)}
                    className="text-xs font-medium text-[#615F59] hover:text-[#1F4337] underline underline-offset-4 decoration-[#D8D5CE] hover:decoration-[#1F4337] cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Agent change history */}
              <div className="pt-6 border-t border-[#E6E4DF]">
                <h4 className="text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-4">
                  Adjustment log
                </h4>
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  {plan.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#F2F0EC] rounded-md px-3.5 py-2.5 text-[#171715]'
                          : 'text-[#171715] pb-3 border-b border-[#E6E4DF]/70 last:border-b-0'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#615F59] mb-1">
                        <span className="font-medium text-[#171715]">
                          {msg.role === 'user' ? 'You' : 'CymbalMart Agent'}
                        </span>
                        <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      </div>
                      <p>{msg.text}</p>
                      {msg.changes && msg.changes.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-[#615F59]">
                          {msg.changes.slice(0, 5).map((change, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span aria-hidden="true" className="text-[#1F4337]">—</span>
                              <span>{change}</span>
                            </li>
                          ))}
                          {msg.changes.length > 5 && (
                            <li className="italic">+{msg.changes.length - 5} more updates</li>
                          )}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT: Finalize Plan & Sample Checkout */}
            <form
              onSubmit={handleFinalizeOrder}
              className="lg:col-span-6 bg-white border border-[#E6E4DF] rounded-lg p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E6E4DF]">
                <h3 className="font-display text-2xl text-[#171715]">Finalize order</h3>
                <span className="text-xs font-mono text-[#615F59] tabular-nums">
                  {plan.items.length} items · {totalPacks} packs
                </span>
              </div>

              {/* Fulfillment toggle */}
              <div>
                <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#615F59] mb-2.5">
                  Fulfillment
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`p-3.5 rounded-md border text-left cursor-pointer ${
                      fulfillment === 'pickup'
                        ? 'border-[#1F4337] bg-[#FAF9F7]'
                        : 'border-[#E6E4DF] bg-white hover:border-[#8E8B83]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#171715]">Curbside Pickup</p>
                    <p className="text-xs text-[#615F59] mt-0.5">Free · Ready in 2 hrs</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`p-3.5 rounded-md border text-left cursor-pointer ${
                      fulfillment === 'delivery'
                        ? 'border-[#1F4337] bg-[#FAF9F7]'
                        : 'border-[#E6E4DF] bg-white hover:border-[#8E8B83]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#171715]">Standard Delivery</p>
                    <p className="text-xs text-[#615F59] mt-0.5">
                      {subtotal >= FREE_DELIVERY_THRESHOLD ? 'Free over $150' : '$12.00 flat rate'}
                    </p>
                  </button>
                </div>
              </div>

              {/* Host details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="final-name" className="block text-xs text-[#615F59] mb-1">
                    Host name
                  </label>
                  <input
                    id="final-name"
                    type="text"
                    required
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="Maya Patel"
                    className="w-full h-10 rounded-md border border-[#D8D5CE] bg-[#FAF9F7] px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="final-email" className="block text-xs text-[#615F59] mb-1">
                    Email for summary
                  </label>
                  <input
                    id="final-email"
                    type="email"
                    required
                    value={hostEmail}
                    onChange={(e) => setHostEmail(e.target.value)}
                    placeholder="host@example.com"
                    className="w-full h-10 rounded-md border border-[#D8D5CE] bg-[#FAF9F7] px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="final-date" className="block text-xs text-[#615F59] mb-1">
                    Event date
                  </label>
                  <input
                    id="final-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full h-10 rounded-md border border-[#D8D5CE] bg-[#FAF9F7] px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="final-notes" className="block text-xs text-[#615F59] mb-1">
                    Pickup / gate notes (optional)
                  </label>
                  <input
                    id="final-notes"
                    type="text"
                    value={hostNotes}
                    onChange={(e) => setHostNotes(e.target.value)}
                    placeholder="Leave by side porch"
                    className="w-full h-10 rounded-md border border-[#D8D5CE] bg-[#FAF9F7] px-3 text-sm text-[#171715] focus:border-[#1F4337] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Compact live editable shopping list in Checkout */}
              <div className="border border-[#E6E4DF] rounded-md bg-[#FAF9F7] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 mb-1 border-b border-[#E6E4DF]">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#615F59]">
                    Live shopping list
                  </p>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#615F59]">
                    <span>Budget</span>
                    <span className="font-mono text-[#171715]">$</span>
                    <input
                      type="number"
                      min={40}
                      max={10000}
                      step={10}
                      aria-label="Edit budget ceiling at checkout"
                      value={plan.brief.budget}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val) && val >= 40) onUpdateBudget(val);
                      }}
                      className="w-14 bg-white border border-[#D8D5CE] rounded px-1.5 py-0.5 font-mono text-[11px] text-[#171715] tabular-nums focus:border-[#1F4337] focus:outline-none"
                    />
                  </label>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-[#E6E4DF]/80">
                  {plan.items.length === 0 ? (
                    <p className="py-3 text-xs text-[#615F59] text-center">No items left in plan.</p>
                  ) : (
                    plan.items.map((item) => {
                      const meta = getPlanItemMeta(item);
                      if (!meta) return null;
                      return (
                        <div key={item.productId} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[#171715] truncate">{meta.name}</p>
                            <p className="text-[11px] font-mono text-[#615F59] tabular-nums">
                              ${meta.unitPrice.toFixed(2)} ea
                            </p>
                          </div>
                          <div className="inline-flex items-center border border-[#D8D5CE] bg-white rounded h-7 shrink-0">
                            <button
                              type="button"
                              aria-label={`Decrease ${meta.name}`}
                              onClick={() => onUpdateItemQty(item.productId, item.quantity - 1)}
                              className="w-6 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="w-6 text-center font-mono text-[11px] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${meta.name}`}
                              onClick={() => onUpdateItemQty(item.productId, item.quantity + 1)}
                              className="w-6 h-full flex items-center justify-center text-[#615F59] hover:text-[#171715] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                          <span className="w-16 text-right font-mono text-[#171715] tabular-nums shrink-0">
                            ${(meta.unitPrice * item.quantity).toFixed(2)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${meta.name}`}
                            onClick={() => onRemoveItem(item.productId)}
                            className="p-1 text-[#8E8B83] hover:text-[#8B3A2B] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Cost totals */}
              <div className="pt-4 border-t border-[#E6E4DF] space-y-2 text-sm">
                <div className="flex justify-between text-[#615F59]">
                  <span>Shopping list subtotal</span>
                  <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#615F59]">
                  <span>
                    {fulfillment === 'pickup' ? 'Curbside pickup' : 'Standard delivery'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-[#171715] text-base pt-2 border-t border-[#E6E4DF]">
                  <span>Final total</span>
                  <span className="font-mono tabular-nums">${finalTotal.toFixed(2)}</span>
                </div>
                <p
                  className={`text-xs text-right tabular-nums ${
                    finalDiff >= 0 ? 'text-[#1F4337]' : 'text-[#8B3A2B]'
                  }`}
                >
                  {finalDiff >= 0
                    ? `$${finalDiff.toFixed(2)} under your $${plan.brief.budget} budget`
                    : `$${Math.abs(finalDiff).toFixed(2)} over your $${plan.brief.budget} budget`}
                </p>
              </div>

              {/* Final CTAs */}
              <div className="space-y-3 pt-2">
                <button
                  type="submit"
                  disabled={plan.items.length === 0}
                  className="w-full py-3 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] disabled:opacity-45 rounded-md transition-colors cursor-pointer"
                >
                  Place Sample Order (${finalTotal.toFixed(2)})
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onAddPlanToBag}
                    disabled={plan.items.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
                  >
                    {justAddedPlan ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#1F4337]" aria-hidden="true" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Move to Bag</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onExportPlan}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export Checklist</span>
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[#615F59] text-center">
                Built-in sample data only · no real payment processed.
              </p>
            </form>
          </div>
        )
      )}
    </section>
  );
}
