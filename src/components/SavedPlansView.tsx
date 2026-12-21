import { ArrowRight, Download, ShoppingBag, Trash2 } from 'lucide-react';
import { OCCASIONS, THEMES } from '../data/catalog';
import { calculatePlanSubtotal, getPlanItemMeta, type PartyPlan } from '../lib/agentEngine';

interface SavedPlansViewProps {
  plans: PartyPlan[];
  onLoadPlan: (plan: PartyPlan) => void;
  onAddPlanToBag: (plan: PartyPlan) => void;
  onExportPlan: (plan: PartyPlan) => void;
  onDeletePlan: (planId: string) => void;
  onGoToPlanner: () => void;
}

export function SavedPlansView({
  plans,
  onLoadPlan,
  onAddPlanToBag,
  onExportPlan,
  onDeletePlan,
  onGoToPlanner,
}: SavedPlansViewProps) {
  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6E4DF]">
        <div>
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#615F59] mb-2">
            Saved library
          </p>
          <h2 className="font-display text-3xl sm:text-4xl tracking-[-0.02em] text-[#171715]">
            Your saved party plans.
          </h2>
        </div>
        <p className="text-xs text-[#615F59]">
          Stored locally in this browser · {plans.length} saved
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <p className="font-display text-2xl text-[#171715] mb-3">
            No saved plans yet.
          </p>
          <p className="text-sm text-[#615F59] mb-6 leading-relaxed">
            Build a shopping plan for your next dinner, brunch, or birthday and click Save Plan
            to revisit or compare options later.
          </p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md cursor-pointer"
          >
            <span>Open Planner</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-[#E6E4DF]">
          {plans.map((plan) => {
            const subtotal = calculatePlanSubtotal(plan.items);
            const diff = plan.brief.budget - subtotal;
            const theme = THEMES.find((t) => t.id === plan.brief.theme)?.name ?? plan.brief.theme;
            const occasion =
              OCCASIONS.find((o) => o.id === plan.brief.occasion)?.label ?? plan.brief.occasion;
            const previewNames = plan.items
              .slice(0, 4)
              .map((i) => getPlanItemMeta(i)?.name)
              .filter(Boolean)
              .join(', ');

            return (
              <article
                key={plan.id}
                className="py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#615F59] mb-1.5">
                    <span>{occasion}</span>
                    <span aria-hidden="true">·</span>
                    <span>{theme}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{plan.brief.guestCount} guests</span>
                    <span aria-hidden="true">·</span>
                    <span>Saved {new Date(plan.updatedAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="font-display text-2xl text-[#171715] mb-2">{plan.name}</h3>
                  <p className="text-sm text-[#615F59] line-clamp-2">
                    {previewNames}
                    {plan.items.length > 4 ? ` and ${plan.items.length - 4} more items` : ''}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row lg:items-center gap-5 shrink-0">
                  <div className="sm:text-right">
                    <p className="font-mono text-lg font-medium text-[#171715] tabular-nums">
                      ${subtotal.toFixed(2)}
                    </p>
                    <p
                      className={`text-xs tabular-nums ${
                        diff >= 0 ? 'text-[#1F4337]' : 'text-[#8B3A2B]'
                      }`}
                    >
                      {diff >= 0
                        ? `$${diff.toFixed(0)} under $${plan.brief.budget}`
                        : `$${Math.abs(diff).toFixed(0)} over $${plan.brief.budget}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadPlan(plan)}
                      className="px-3.5 py-2 text-xs font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Open in Planner
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddPlanToBag(plan)}
                      aria-label={`Add ${plan.name} to bag`}
                      className="p-2 text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportPlan(plan)}
                      aria-label={`Export ${plan.name}`}
                      className="p-2 text-[#171715] border border-[#D8D5CE] hover:border-[#171715] rounded-md cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlan(plan.id)}
                      aria-label={`Delete ${plan.name}`}
                      className="p-2 text-[#615F59] border border-[#D8D5CE] hover:text-[#8B3A2B] hover:border-[#8B3A2B] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
