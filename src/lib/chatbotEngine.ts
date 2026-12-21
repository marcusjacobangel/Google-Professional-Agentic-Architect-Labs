import { CATALOG, OCCASIONS, THEMES, getProductById, type Product } from '../data/catalog';
import {
  autoFitPlanToBudget,
  calculatePlanSubtotal,
  calculateQuantityForProduct,
  generatePlanFromBrief,
  getPlanItemMeta,
  isProductBreakable,
  parseBriefFromPrompt,
  refinePlanWithPrompt,
  type PartyPlan,
} from './agentEngine';
import type { CartItem } from './storage';

export type ChatActionId =
  | 'open-bag'
  | 'go-define'
  | 'go-review'
  | 'go-checkout'
  | 'go-catalog'
  | 'go-themes'
  | 'auto-fit';

export interface ChatActionButton {
  label: string;
  action: ChatActionId;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  productIds?: string[];
  actions?: ChatActionButton[];
  bullets?: string[];
}

export interface ChatbotContext {
  activePlan: PartyPlan;
  cart: CartItem[];
}

export interface ChatbotResponse {
  message: ChatMessage;
  updatedPlan?: PartyPlan;
  clearCart?: boolean;
}

export const CHAT_STARTER_PROMPTS: string[] = [
  'How many plates for 20 guests?',
  'Check my plan budget',
  'Show shatterproof options',
  'Items under $15',
  'Shipping & pickup info',
  'Eco-friendly picks',
];

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeId(): string {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createWelcomeMessage(): ChatMessage {
  return {
    id: 'chat-welcome',
    sender: 'assistant',
    text: 'Hi, I am the CymbalMart Assistant. I run locally on our built-in catalog—ask me about pack quantities, product recommendations, budget checks, shipping, or changes to your active party plan.',
    timestamp: nowTime(),
    actions: [
      { label: 'Review active plan', action: 'go-review' },
      { label: 'Browse catalog', action: 'go-catalog' },
    ],
  };
}

function findMatchingProducts(query: string): Product[] {
  const lower = query.toLowerCase();
  const stopWords = new Set([
    'show', 'me', 'find', 'search', 'do', 'you', 'have', 'any', 'what', 'which',
    'best', 'recommend', 'for', 'the', 'a', 'an', 'with', 'in', 'under', 'less',
    'than', 'about', 'some', 'need', 'want', 'party', 'items', 'products', 'options',
    'picks', 'catalog', 'good', 'great', 'please', 'can', 'get', 'give', 'cymbalmart',
  ]);

  const maxPriceMatch = lower.match(/(?:under|below|less than|cheaper than|max)\s*\$?\s*(\d{1,4})/);
  const maxPrice = maxPriceMatch ? parseInt(maxPriceMatch[1], 10) : null;

  const wantEco = /eco|compost|biodegrad|sustain|green|plastic[- ]?free/.test(lower);
  const wantReusable = /reus|washable|ceramic|stoneware|keep/.test(lower);
  const wantShatterproof = /shatterproof|unbreakable|kid[- ]?safe|no glass/.test(lower);

  const tokens = lower
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !stopWords.has(t));

  let pool = CATALOG.filter((p) => p.inStock);
  if (maxPrice !== null) pool = pool.filter((p) => p.price <= maxPrice);
  if (wantEco) pool = pool.filter((p) => p.ecoFriendly);
  if (wantReusable) pool = pool.filter((p) => p.reusable);
  if (wantShatterproof) pool = pool.filter((p) => !isProductBreakable(p));

  if (tokens.length === 0) {
    if (maxPrice !== null || wantEco || wantReusable || wantShatterproof) {
      return pool.sort((a, b) => a.price - b.price).slice(0, 4);
    }
    return [];
  }

  const scored = pool
    .map((p) => {
      const hay = `${p.name} ${p.categoryLabel} ${p.colorName} ${p.material} ${p.description} ${p.role.replace('-', ' ')}`.toLowerCase();
      let score = 0;
      for (const t of tokens) {
        const stem = t.endsWith('s') && t.length > 3 ? t.slice(0, -1) : t;
        if (hay.includes(t)) score += 3;
        else if (hay.includes(stem)) score += 2;
      }
      return { product: p, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  return scored.slice(0, 4).map((e) => e.product);
}

export function respondAsCymbalMartAssistant(
  rawInput: string,
  context: ChatbotContext,
): ChatbotResponse {
  const text = rawInput.trim();
  const lower = text.toLowerCase();
  const { activePlan, cart } = context;

  // 1. Greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|yo|sup)\b[!.?]*$/.test(lower)) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: 'Hello! I can help you size supplies for your guest count, search the CymbalMart catalog, adjust your party plan budget, or answer shipping and pickup questions. What are you planning?',
        timestamp: nowTime(),
        actions: [
          { label: 'Define event', action: 'go-define' },
          { label: 'Check my bag', action: 'open-bag' },
        ],
      },
    };
  }

  // 2. Thanks / goodbye
  if (/^(thanks|thank you|thx|awesome|great|cool|bye|goodbye)\b/.test(lower)) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: 'Happy to help! Reach back out anytime while finalizing your event plan.',
        timestamp: nowTime(),
      },
    };
  }

  // 3. API / offline / how this works
  if (/api key|gemini|offline|how do you work|real ai|llm|external api/.test(lower)) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: 'I am a built-in rule-based assistant powered exclusively by CymbalMart’s sample catalog in your browser. No Gemini API key, network call, or payment integration is required.',
        timestamp: nowTime(),
      },
    };
  }

  // 4. Shipping, curbside pickup, delivery fee
  if (/shipping|delivery|pickup|curbside|how long|ready in|free shipping/.test(lower)) {
    const bagSubtotal = cart.reduce((sum, item) => {
      const p = getProductById(item.productId);
      return sum + (p ? p.price * item.quantity : 0);
    }, 0);
    const away = Math.max(0, 150 - bagSubtotal);
    const bagNote =
      bagSubtotal === 0
        ? ''
        : away > 0
          ? ` Your current bag ($${bagSubtotal.toFixed(2)}) is $${away.toFixed(2)} away from free delivery.`
          : ` Your current bag ($${bagSubtotal.toFixed(2)}) already qualifies for free delivery.`;

    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `CymbalMart offers free Curbside Pickup (ready in 2 hours) on every order, and Standard Delivery is free on orders of $150 or more ($12 flat rate below $150).${bagNote}`,
        timestamp: nowTime(),
        actions: [{ label: 'Go to checkout', action: 'go-checkout' }],
      },
    };
  }

  // 5. Returns / exchanges / damages
  if (/return|refund|exchange|damaged|broken|policy|cancel order/.test(lower)) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: 'Unused, unopened packs from CymbalMart can be returned within 30 days of event date with your order reference (#CM-XXXX). For this preview app, all orders are simulated locally.',
        timestamp: nowTime(),
      },
    };
  }

  // 6. Bag / cart inquiry or clear
  if (/what'?s in my bag|my bag|my cart|cart total|bag total|clear bag|clear cart/.test(lower)) {
    if (/clear/.test(lower)) {
      return {
        clearCart: true,
        message: {
          id: makeId(),
          sender: 'assistant',
          text: 'Done—I cleared your CymbalMart shopping bag.',
          timestamp: nowTime(),
          actions: [{ label: 'Browse catalog', action: 'go-catalog' }],
        },
      };
    }

    if (cart.length === 0) {
      return {
        message: {
          id: makeId(),
          sender: 'assistant',
          text: 'Your CymbalMart bag is currently empty. You can move your full party plan into the bag from Checkout or add individual items from the catalog.',
          timestamp: nowTime(),
          actions: [
            { label: 'Review active plan', action: 'go-review' },
            { label: 'Browse catalog', action: 'go-catalog' },
          ],
        },
      };
    }

    const subtotal = cart.reduce((sum, item) => {
      const p = getProductById(item.productId);
      return sum + (p ? p.price * item.quantity : 0);
    }, 0);
    const totalPacks = cart.reduce((sum, item) => sum + item.quantity, 0);
    const previewBullets = cart.slice(0, 5).map((item) => {
      const p = getProductById(item.productId);
      return p ? `${item.quantity}× ${p.name} ($${(p.price * item.quantity).toFixed(2)})` : '';
    }).filter(Boolean);

    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `You have ${totalPacks} pack${totalPacks === 1 ? '' : 's'} in your bag totaling $${subtotal.toFixed(2)} (${subtotal >= 150 ? 'free delivery unlocked' : `$${(150 - subtotal).toFixed(2)} away from free delivery`}).`,
        bullets: previewBullets,
        timestamp: nowTime(),
        actions: [{ label: 'Open bag', action: 'open-bag' }],
      },
    };
  }

  // 7. Auto-fit budget on active plan
  if (/auto[- ]?fit|fit my budget|fix budget|trim budget|bring.*under budget/.test(lower)) {
    const fitted = autoFitPlanToBudget(activePlan);
    const lastAgentMsg = fitted.messages[fitted.messages.length - 1];
    return {
      updatedPlan: fitted,
      message: {
        id: makeId(),
        sender: 'assistant',
        text: lastAgentMsg?.text ?? 'Auto-fitted your plan toward your budget.',
        bullets: lastAgentMsg?.changes?.slice(0, 4),
        timestamp: nowTime(),
        actions: [{ label: 'Review updated list', action: 'go-review' }],
      },
    };
  }

  // 8. Check active plan / budget status
  if (
    /what'?s in my plan|my plan|plan summary|check.*budget|budget status|how much.*left|over budget|under budget/.test(
      lower,
    )
  ) {
    const subtotal = calculatePlanSubtotal(activePlan.items);
    const diff = activePlan.brief.budget - subtotal;
    const themeName = THEMES.find((t) => t.id === activePlan.brief.theme)?.name ?? activePlan.brief.theme;
    const status =
      diff >= 0
        ? `$${diff.toFixed(2)} under your $${activePlan.brief.budget} budget`
        : `$${Math.abs(diff).toFixed(2)} over your $${activePlan.brief.budget} budget`;

    const actions: ChatActionButton[] = [{ label: 'Review list', action: 'go-review' }];
    if (diff < 0) actions.unshift({ label: 'Auto-fit budget', action: 'auto-fit' });
    else actions.push({ label: 'Checkout', action: 'go-checkout' });

    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `Your active plan "${activePlan.name}" (${themeName}, ${activePlan.brief.guestCount} guests) has ${activePlan.items.length} products totaling $${subtotal.toFixed(2)} — ${status}.`,
        bullets: activePlan.items.slice(0, 5).map((item) => {
          const meta = getPlanItemMeta(item);
          return meta ? `${item.quantity}× ${meta.name} ($${(meta.unitPrice * item.quantity).toFixed(0)})` : '';
        }).filter(Boolean),
        timestamp: nowTime(),
        actions,
      },
    };
  }

  // 9. Quantity / sizing calculator ("how many plates for 20 guests?")
  if (/how many|how much do i need|quantity|calculate|table count|tables for/.test(lower)) {
    const guestMatch = lower.match(/(\d{1,3})\s*(?:guests?|people|persons?|friends?|kids?|adults?|pax)?/);
    const guests = guestMatch ? Math.min(200, Math.max(2, parseInt(guestMatch[1], 10))) : activePlan.brief.guestCount;
    const tables = Math.max(1, Math.ceil(guests / 8));

    const matchedProds = findMatchingProducts(lower);
    if (matchedProds.length > 0) {
      const target = matchedProds[0];
      const calc = calculateQuantityForProduct(target, guests);
      return {
        message: {
          id: makeId(),
          sender: 'assistant',
          text: `For ${guests} guests, I recommend ${calc.quantity} pack${calc.quantity > 1 ? 's' : ''} of ${target.name} ($${(calc.quantity * target.price).toFixed(2)} total). Calculation: ${calc.formula}.`,
          productIds: [target.id],
          timestamp: nowTime(),
          actions: [{ label: 'Review active plan', action: 'go-review' }],
        },
      };
    }

    const plateCalc = calculateQuantityForProduct(CATALOG[0], guests);
    const napkinCalc = calculateQuantityForProduct(
      getProductById('tw-linen-feel-napkins-24')!,
      guests,
    );
    const cupCalc = calculateQuantityForProduct(getProductById('dw-clear-cups-25')!, guests);

    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `Here is a quick rule-of-thumb breakdown for ${guests} guests (${tables} table${tables > 1 ? 's' : ''} at 8/table) with our standard buffer:`,
        bullets: [
          `Dinner plates (12-pk): ${plateCalc.quantity} packs (${plateCalc.formula})`,
          `Dinner napkins (24-pk): ${napkinCalc.quantity} pack${napkinCalc.quantity > 1 ? 's' : ''} (${napkinCalc.formula})`,
          `Tumbler cups (25-pk): ${cupCalc.quantity} pack${cupCalc.quantity > 1 ? 's' : ''} (${cupCalc.formula})`,
        ],
        timestamp: nowTime(),
        productIds: [CATALOG[0].id, 'dw-clear-cups-25'],
      },
    };
  }

  // 10. Themes listing
  if (/\bthemes?\b|color palette|style options|aesthetics?/.test(lower)) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: 'CymbalMart carries 5 coordinated party themes:',
        bullets: THEMES.map((t) => `${t.name} — est. $${t.estPerGuest}/guest (${t.mood})`),
        timestamp: nowTime(),
        actions: [{ label: 'View themes', action: 'go-themes' }],
      },
    };
  }

  // 11. Build a brand-new event plan directly from chat ("plan a birthday for 20 under $200")
  if (/\bplan\b|\bbuild\b|\bcreate\b|\borganize\b|\bhost\b/.test(lower) && /\d/.test(lower)) {
    const parsed = parseBriefFromPrompt(text);
    const newPlan = generatePlanFromBrief(parsed.brief, {
      addRoles: parsed.addRoles,
      removeRoles: parsed.removeRoles,
      explicitProductIds: parsed.explicitProductIds,
      preferCheaper: parsed.preferCheaper,
      preferUpgrade: parsed.preferUpgrade,
      userPromptText: text,
    });
    const subtotal = calculatePlanSubtotal(newPlan.items);
    const occLabel = OCCASIONS.find((o) => o.id === newPlan.brief.occasion)?.label ?? 'Event';
    return {
      updatedPlan: newPlan,
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `I built a new ${newPlan.name} (${occLabel}, ${newPlan.brief.guestCount} guests) with ${newPlan.items.length} items totaling $${subtotal.toFixed(2)} against your $${newPlan.brief.budget} budget.`,
        bullets: newPlan.items.slice(0, 4).map((i) => {
          const p = getProductById(i.productId);
          return p ? `${i.quantity}× ${p.name}` : '';
        }).filter(Boolean),
        timestamp: nowTime(),
        actions: [
          { label: 'Review list', action: 'go-review' },
          { label: 'Refine & checkout', action: 'go-checkout' },
        ],
      },
    };
  }

  // 12. Mutate active plan ("remove balloons", "add string lights", "lower budget to $180", "bump to 24", "make it cheaper", "switch to eco-friendly")
  const isPlanMutation =
    /\b(remove|skip|drop|add|include|bump|change|lower|raise|increase|reduce|make it|switch to|upgrade|swap|cheaper)\b/.test(
      lower,
    ) &&
    !/^(show|find|what|do you have|items under|under \$)/.test(lower);

  if (isPlanMutation) {
    const refined = refinePlanWithPrompt(activePlan, text);
    const lastAgentMsg = refined.messages[refined.messages.length - 1];
    if (lastAgentMsg?.changes && lastAgentMsg.changes.length > 0) {
      return {
        updatedPlan: refined,
        message: {
          id: makeId(),
          sender: 'assistant',
          text: lastAgentMsg.text,
          bullets: lastAgentMsg.changes.slice(0, 4),
          timestamp: nowTime(),
          actions: [{ label: 'Review updated list', action: 'go-review' }],
        },
      };
    }
  }

  // 13. Catalog product search & recommendations
  const products = findMatchingProducts(text);
  if (products.length > 0) {
    return {
      message: {
        id: makeId(),
        sender: 'assistant',
        text: `Here ${products.length === 1 ? 'is a matching item' : `are ${products.length} matching items`} from CymbalMart’s built-in catalog:`,
        productIds: products.map((p) => p.id),
        timestamp: nowTime(),
        actions: [{ label: 'Browse full catalog', action: 'go-catalog' }],
      },
    };
  }

  // 14. Clear fallback guide
  return {
    message: {
      id: makeId(),
      sender: 'assistant',
      text: 'I didn’t find a direct match for that request yet. Here are a few things I can handle right away:',
      bullets: [
        'Catalog search: "Show shatterproof cups" or "Items under $15"',
        'Sizing math: "How many plates for 24 guests?"',
        'Live plan edits: "Remove balloons", "Lower budget to $180", or "Auto-fit my budget"',
        'Store info: "Shipping & pickup" or "What’s in my bag?"',
      ],
      timestamp: nowTime(),
      actions: [
        { label: 'Review plan', action: 'go-review' },
        { label: 'Browse catalog', action: 'go-catalog' },
      ],
    },
  };
}
