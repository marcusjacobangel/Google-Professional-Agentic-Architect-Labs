import {
  CATALOG,
  OCCASIONS,
  THEMES,
  getProductById,
  type OccasionId,
  type Product,
  type ProductRole,
  type ThemeId,
} from '../data/catalog';

export interface PartyBrief {
  occasion: OccasionId;
  theme: ThemeId;
  guestCount: number;
  budget: number;
  ecoOnly: boolean;
  reusablePreferred: boolean;
  noBalloons: boolean;
  kidSafe: boolean;
  includeServingware: boolean;
  specialRequests: string;
  promptSummary: string;
}

export interface CustomItemMeta {
  name: string;
  categoryLabel: string;
  unitPrice: number;
  packLabel: string;
}

export interface PlanItem {
  productId: string;
  quantity: number;
  recommendedQty: number;
  reason: string;
  formula: string;
  customItem?: CustomItemMeta;
}

export interface ResolvedPlanItemMeta {
  name: string;
  categoryLabel: string;
  unitPrice: number;
  packLabel: string;
  sku?: string;
  colorName?: string;
  image?: string;
  imagePosition?: string;
  isCustom: boolean;
}

export function getPlanItemMeta(item: PlanItem): ResolvedPlanItemMeta | null {
  if (item.customItem) {
    return {
      name: item.customItem.name,
      categoryLabel: item.customItem.categoryLabel,
      unitPrice: item.customItem.unitPrice,
      packLabel: item.customItem.packLabel,
      isCustom: true,
    };
  }
  const product = getProductById(item.productId);
  if (!product) return null;
  return {
    name: product.name,
    categoryLabel: product.categoryLabel,
    unitPrice: product.price,
    packLabel: product.packLabel,
    sku: product.sku,
    colorName: product.colorName,
    image: product.image,
    imagePosition: product.imagePosition,
    isCustom: false,
  };
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  changes?: string[];
  timestamp: string;
}

export interface PartyPlan {
  id: string;
  name: string;
  brief: PartyBrief;
  items: PlanItem[];
  messages: AgentMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface StarterBrief {
  label: string;
  occasion: OccasionId;
  theme: ThemeId;
  guestCount: number;
  budget: number;
  ecoOnly: boolean;
  reusablePreferred: boolean;
  noBalloons: boolean;
  kidSafe: boolean;
  includeServingware: boolean;
  specialRequests: string;
}

export const STARTER_BRIEFS: StarterBrief[] = [
  {
    label: 'Garden brunch · 16 guests',
    occasion: 'brunch',
    theme: 'garden-linen',
    guestCount: 16,
    budget: 260,
    ecoOnly: true,
    reusablePreferred: false,
    noBalloons: false,
    kidSafe: false,
    includeServingware: true,
    specialRequests: 'Include sage linen napkins and a drink dispenser for citrus spritzes.',
  },
  {
    label: 'Candlelit dinner · 12 guests',
    occasion: 'dinner',
    theme: 'candlelit-dinner',
    guestCount: 12,
    budget: 240,
    ecoOnly: false,
    reusablePreferred: true,
    noBalloons: true,
    kidSafe: false,
    includeServingware: true,
    specialRequests: 'Reusable glassware, beeswax tapers, and place cards for seating.',
  },
  {
    label: 'Kids birthday · 15 guests',
    occasion: 'kids',
    theme: 'playful-pastel',
    guestCount: 15,
    budget: 145,
    ecoOnly: true,
    reusablePreferred: false,
    noBalloons: false,
    kidSafe: true,
    includeServingware: true,
    specialRequests: 'Shatterproof cups only, sturdy cake plates, balloons, and easy cleanup.',
  },
  {
    label: 'Cocktail evening · 24 guests',
    occasion: 'cocktail',
    theme: 'modern-milestone',
    guestCount: 24,
    budget: 340,
    ecoOnly: false,
    reusablePreferred: true,
    noBalloons: true,
    kidSafe: false,
    includeServingware: true,
    specialRequests: 'No balloons, add string lights and bar tools for mixed drinks.',
  },
];

export const REFINEMENT_SUGGESTIONS: string[] = [
  'Make it cheaper',
  'Switch to eco-friendly',
  'Make it shatterproof',
  'Add a cake stand',
  'Remove balloons',
  'Add fairy lights',
  'Lower budget to $180',
  'Bump to 24 guests',
];

const ROLE_ORDER: ProductRole[] = [
  'dinner-plates',
  'dessert-plates',
  'napkins',
  'flatware',
  'table-linen',
  'cups-glassware',
  'cocktail-napkins',
  'drink-dispenser',
  'bar-tools',
  'balloons',
  'paper-decor',
  'candles',
  'place-cards',
  'cake-stand',
  'serving-platter',
  'cake-server',
  'string-lights',
  'paper-lanterns',
  'favor-boxes',
];

const OCCASION_ROLES: Record<OccasionId, ProductRole[]> = {
  dinner: [
    'dinner-plates',
    'dessert-plates',
    'napkins',
    'flatware',
    'table-linen',
    'cups-glassware',
    'candles',
    'place-cards',
    'serving-platter',
    'string-lights',
  ],
  brunch: [
    'dinner-plates',
    'dessert-plates',
    'napkins',
    'flatware',
    'table-linen',
    'cups-glassware',
    'drink-dispenser',
    'cocktail-napkins',
    'cake-stand',
    'serving-platter',
    'paper-decor',
  ],
  birthday: [
    'dinner-plates',
    'dessert-plates',
    'napkins',
    'flatware',
    'cups-glassware',
    'cocktail-napkins',
    'balloons',
    'cake-stand',
    'cake-server',
    'paper-lanterns',
    'favor-boxes',
  ],
  cocktail: [
    'dessert-plates',
    'cocktail-napkins',
    'cups-glassware',
    'bar-tools',
    'serving-platter',
    'candles',
    'string-lights',
    'paper-lanterns',
  ],
  shower: [
    'dinner-plates',
    'dessert-plates',
    'napkins',
    'flatware',
    'table-linen',
    'cups-glassware',
    'drink-dispenser',
    'balloons',
    'cake-stand',
    'favor-boxes',
    'place-cards',
  ],
  kids: [
    'dinner-plates',
    'dessert-plates',
    'napkins',
    'flatware',
    'cups-glassware',
    'balloons',
    'paper-decor',
    'cake-stand',
    'cake-server',
    'favor-boxes',
  ],
};

const SERVINGWARE_ROLES: ProductRole[] = ['cake-stand', 'serving-platter', 'cake-server'];

const CORE_ROLES = new Set<ProductRole>([
  'dinner-plates',
  'dessert-plates',
  'napkins',
  'flatware',
  'cups-glassware',
  'cocktail-napkins',
]);

// Products flagged as breakable (crystal, glass, ceramic) when kidSafe/shatterproof is active
const BREAKABLE_PRODUCT_IDS = new Set<string>([
  'dw-ribbed-coupes-6',
  'dw-drink-dispenser',
  'tw-scallop-dessert-12',
  'sv-ceramic-cake-stand',
]);

export function isProductBreakable(product: Product): boolean {
  return BREAKABLE_PRODUCT_IDS.has(product.id);
}

export function calculateQuantityForProduct(
  product: Product,
  guestCount: number,
): { quantity: number; formula: string } {
  const safeGuests = Math.max(2, Math.min(200, Math.round(guestCount)));
  const tables = Math.max(1, Math.ceil(safeGuests / 8));

  if (product.sizingMode === 'per-event') {
    const qty = Math.max(1, Math.round(product.sizingFactor));
    return {
      quantity: qty,
      formula: `${qty} ${product.unitLabel}${qty > 1 ? 's' : ''} for the event`,
    };
  }

  if (product.sizingMode === 'per-table') {
    const needed = Math.ceil(tables * product.sizingFactor);
    const packs = Math.max(1, Math.ceil(needed / product.packSize));
    return {
      quantity: packs,
      formula: `${tables} table${tables > 1 ? 's' : ''} (8/table) → ${packs} pack${packs > 1 ? 's' : ''}`,
    };
  }

  const rawNeeded = safeGuests * product.sizingFactor;
  const neededUnits = Math.ceil(rawNeeded);
  const packs = Math.max(1, Math.ceil(neededUnits / product.packSize));
  const bufferPct = Math.round((product.sizingFactor - 1) * 100);
  const bufferNote =
    bufferPct > 0
      ? `${safeGuests} + ${bufferPct}% buffer = ${neededUnits}`
      : `${safeGuests} guests (${neededUnits} ${product.unitLabel}s)`;

  return {
    quantity: packs,
    formula: `${bufferNote} → ${packs} × ${product.packSize}-pk`,
  };
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function makeMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function parseKeywordsToRoles(text: string): {
  addRoles: ProductRole[];
  removeRoles: ProductRole[];
  explicitProductIds: string[];
} {
  const lower = text.toLowerCase();
  const addRoles: ProductRole[] = [];
  const removeRoles: ProductRole[] = [];
  const explicitProductIds: string[] = [];

  const rolePatterns: { role: ProductRole; words: string[]; productHint?: string }[] = [
    { role: 'balloons', words: ['balloon', 'garland', 'arch'] },
    { role: 'cake-stand', words: ['cake stand', 'pedestal'] },
    { role: 'cake-server', words: ['cake server', 'knife', 'slicer'] },
    { role: 'serving-platter', words: ['platter', 'board', 'charcuterie', 'serving'] },
    { role: 'drink-dispenser', words: ['dispenser', 'punch', 'lemonade', 'pitcher'] },
    { role: 'bar-tools', words: ['shaker', 'jigger', 'bar tool', 'barware', 'cocktail kit'] },
    { role: 'string-lights', words: ['string light', 'fairy light', 'lights', 'lighting', 'led'] },
    { role: 'paper-lanterns', words: ['lantern', 'honeycomb', 'hanging orb'] },
    { role: 'paper-decor', words: ['paper fan', 'rosette', 'fan'] },
    { role: 'candles', words: ['candle', 'taper', 'beeswax'] },
    { role: 'place-cards', words: ['place card', 'name card', 'menu card', 'clip', 'label', 'allergy'] },
    { role: 'favor-boxes', words: ['favor', 'gift box', 'goodie', 'party bag'] },
    { role: 'table-linen', words: ['tablecloth', 'runner', 'linen cloth', 'gauze'] },
    { role: 'napkins', words: ['sage napkin', 'linen napkin', 'cloth napkin'], productHint: 'tw-sage-linen-napkins-8' },
    { role: 'cups-glassware', words: ['coupe', 'crystal', 'champagne glass', 'glassware'], productHint: 'dw-ribbed-coupes-6' },
    { role: 'dessert-plates', words: ['scallop', 'stoneware dessert'], productHint: 'tw-scallop-dessert-12' },
    { role: 'flatware', words: ['brass flatware', 'gold flatware', 'cutlery'], productHint: 'tw-brass-flatware-18' },
  ];

  const negativeVerb = /\b(no|without|skip|remove|drop|exclude|cut|cancel|hide)\b/;

  for (const entry of rolePatterns) {
    for (const phrase of entry.words) {
      const idx = lower.indexOf(phrase);
      if (idx === -1) continue;
      const before = lower.slice(Math.max(0, idx - 26), idx);
      if (negativeVerb.test(before)) {
        if (!removeRoles.includes(entry.role)) removeRoles.push(entry.role);
      } else {
        if (!addRoles.includes(entry.role)) addRoles.push(entry.role);
        if (entry.productHint && !explicitProductIds.includes(entry.productHint)) {
          explicitProductIds.push(entry.productHint);
        }
      }
      break;
    }
  }

  return { addRoles, removeRoles, explicitProductIds };
}

export function parseBriefFromPrompt(prompt: string, fallback?: PartyBrief): {
  brief: PartyBrief;
  addRoles: ProductRole[];
  removeRoles: ProductRole[];
  explicitProductIds: string[];
  preferCheaper: boolean;
  preferUpgrade: boolean;
} {
  const lower = prompt.toLowerCase();

  let guestCount = fallback?.guestCount ?? 16;
  if (lower.includes('dozen')) {
    guestCount = 12;
  }
  const guestMatch =
    lower.match(/(\d{1,3})\s*(?:guests?|people|persons?|friends?|kids?|adults?|attendees?|pax)/) ||
    lower.match(/\b(?:for|bump to|change to|increase to|scale to|update to)\s+(\d{1,3})\b/);
  if (guestMatch) {
    const parsed = parseInt(guestMatch[1], 10);
    if (parsed >= 2 && parsed <= 200) guestCount = parsed;
  }

  let budget = fallback?.budget ?? 240;
  const budgetMatch =
    lower.match(/(?:under|below|max(?:imum)?|budget(?:\s+of)?|limit(?:\s+of)?|cap(?:\s+at)?|lower(?:\s+budget)?(?:\s+to)?|spend)\s*\$?\s*(\d{2,5})/) ||
    lower.match(/\$\s*(\d{2,5})/);
  if (budgetMatch) {
    const parsed = parseInt(budgetMatch[1], 10);
    if (parsed >= 40 && parsed <= 10000) budget = parsed;
  }

  let occasion: OccasionId = fallback?.occasion ?? 'brunch';
  if (/kid|child|toddler|children|son|daughter|5th|6th|7th|8th/.test(lower)) {
    occasion = 'kids';
  } else if (/cocktail|happy hour|rooftop|soiree|soirée|mixer|drinks/.test(lower)) {
    occasion = 'cocktail';
  } else if (/bridal|baby shower|shower|tea party/.test(lower)) {
    occasion = 'shower';
  } else if (/brunch|garden|lunch|afternoon|picnic|daytime/.test(lower)) {
    occasion = 'brunch';
  } else if (/dinner|supper|feast|anniversary|holiday|thanksgiving|intimate/.test(lower)) {
    occasion = 'dinner';
  } else if (/birthday|bday|milestone|30th|40th|50th|21st|turn/.test(lower)) {
    occasion = 'birthday';
  }

  let theme: ThemeId =
    fallback?.theme ?? OCCASIONS.find((o) => o.id === occasion)?.defaultTheme ?? 'garden-linen';
  if (/sage|garden|linen|botanical|olive|outdoor|courtyard/.test(lower)) {
    theme = 'garden-linen';
  } else if (/candle|beeswax|intimate|moody|evening dinner|taper/.test(lower)) {
    theme = 'candlelit-dinner';
  } else if (/coastal|airy|oak|shower|scallop|sunlit/.test(lower)) {
    theme = 'coastal-brunch';
  } else if (/modern|upscale|milestone|luxe|elevated|sleek|rooftop/.test(lower)) {
    theme = 'modern-milestone';
  } else if (/pastel|kid|playful|soft|casual|family/.test(lower)) {
    theme = 'playful-pastel';
  } else if (!fallback) {
    theme = OCCASIONS.find((o) => o.id === occasion)?.defaultTheme ?? 'garden-linen';
  }

  const ecoOnly =
    /eco|compost|sustain|biodegrad|plastic[- ]?free|green|zero[- ]?waste/.test(lower)
      ? true
      : fallback?.ecoOnly ?? false;

  const kidSafe =
    /shatterproof|no glass|non[- ]?breakable|kid[- ]?safe|poolside|unbreakable/.test(lower)
      ? true
      : fallback?.kidSafe ?? false;

  const reusablePreferred =
    /reus|washable|ceramic|stoneware|linen|crystal|glassware|upscale|elevat|keep/.test(lower) && !kidSafe
      ? true
      : /disposable|throwaway|easy cleanup|quick cleanup/.test(lower)
        ? false
        : fallback?.reusablePreferred ?? false;

  const preferCheaper = /cheap|budget|afford|lower cost|less expensive|save|trim|econom|cut cost|tight/.test(lower);
  const preferUpgrade = /upgrade|upscale|fancy|luxur|elevat|nicer|premium/.test(lower);

  const { addRoles, removeRoles, explicitProductIds } = parseKeywordsToRoles(lower);
  const noBalloons = removeRoles.includes('balloons')
    ? true
    : addRoles.includes('balloons')
      ? false
      : fallback?.noBalloons ?? false;

  const includeServingware = fallback?.includeServingware ?? true;

  return {
    brief: {
      occasion,
      theme,
      guestCount,
      budget,
      ecoOnly,
      reusablePreferred: preferCheaper ? false : preferUpgrade ? true : reusablePreferred,
      noBalloons,
      kidSafe,
      includeServingware,
      specialRequests: fallback?.specialRequests ?? prompt.trim(),
      promptSummary: prompt.trim() || fallback?.promptSummary || '',
    },
    addRoles,
    removeRoles,
    explicitProductIds,
    preferCheaper,
    preferUpgrade,
  };
}

function chooseBestProductForRole(
  role: ProductRole,
  brief: PartyBrief,
  opts?: { preferCheaper?: boolean; preferUpgrade?: boolean; explicitProductIds?: string[] },
): Product | undefined {
  let candidates = CATALOG.filter((p) => p.role === role && p.inStock);
  if (candidates.length === 0) return undefined;

  if (brief.kidSafe) {
    const safe = candidates.filter((p) => !isProductBreakable(p));
    if (safe.length > 0) candidates = safe;
    else return undefined; // omit purely glass/ceramic roles if no shatterproof option exists
  }

  if (opts?.explicitProductIds?.length) {
    const exact = candidates.find((p) => opts.explicitProductIds!.includes(p.id));
    if (exact) return exact;
  }

  if (brief.ecoOnly) {
    const eco = candidates.filter((p) => p.ecoFriendly);
    if (eco.length > 0) candidates = eco;
  }

  const scored = candidates.map((p) => {
    let score = 0;
    if (p.themes.includes(brief.theme)) score += 3;
    if (p.occasions.includes(brief.occasion)) score += 2;
    if (brief.reusablePreferred && p.reusable) score += 3;
    if (brief.ecoOnly && p.ecoFriendly) score += 2;

    if (opts?.preferCheaper) {
      if (p.tier === 'essential') score += 5;
      if (p.tier === 'elevated') score -= 4;
      score -= p.price * 0.08;
    } else if (opts?.preferUpgrade) {
      if (p.tier === 'elevated') score += 5;
      if (p.tier === 'essential') score -= 3;
    } else {
      const perGuestBudget = brief.budget / Math.max(1, brief.guestCount);
      if (perGuestBudget >= 18 && p.tier === 'elevated') score += 2.5;
      else if (perGuestBudget < 12 && p.tier === 'essential') score += 3;
      else if (p.tier === 'standard') score += 2;
    }

    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score || a.product.price - b.product.price);
  return scored[0]?.product;
}

function buildReason(product: Product, brief: PartyBrief): string {
  const themeObj = THEMES.find((t) => t.id === brief.theme);
  if (brief.kidSafe && !isProductBreakable(product)) {
    return `Shatterproof pick · ${product.material.split(',')[0]}`;
  }
  if (brief.ecoOnly && product.ecoFriendly) {
    return `${product.material.split(',')[0]} · eco-friendly pick`;
  }
  if (brief.reusablePreferred && product.reusable) {
    return `Reusable host piece matched to ${themeObj?.name ?? 'your theme'}`;
  }
  if (product.tier === 'essential') {
    return `Budget-conscious choice for ${brief.guestCount} guests`;
  }
  return `Matched to ${themeObj?.name ?? 'your theme'} palette`;
}

export function calculatePlanSubtotal(items: PlanItem[]): number {
  return items.reduce((sum, item) => {
    const meta = getPlanItemMeta(item);
    return sum + (meta ? meta.unitPrice * item.quantity : 0);
  }, 0);
}

export function recalculatePlanForGuests(currentPlan: PartyPlan, guestCount: number): PartyPlan {
  const safeGuests = Math.max(2, Math.min(200, Math.round(guestCount)));
  const updatedItems = currentPlan.items.map((item) => {
    if (item.customItem) return item;
    const product = getProductById(item.productId);
    if (!product) return item;
    const { quantity, formula } = calculateQuantityForProduct(product, safeGuests);
    return {
      ...item,
      quantity,
      recommendedQty: quantity,
      formula,
    };
  });
  return {
    ...currentPlan,
    brief: {
      ...currentPlan.brief,
      guestCount: safeGuests,
    },
    items: updatedItems,
    updatedAt: new Date().toISOString(),
  };
}

function optimizeItemsToBudget(
  items: PlanItem[],
  brief: PartyBrief,
  protectedRoles: Set<ProductRole>,
): { items: PlanItem[]; changes: string[] } {
  const changes: string[] = [];
  let working = [...items];
  let total = calculatePlanSubtotal(working);

  if (total <= brief.budget) return { items: working, changes };

  // Pass 1: downgrade non-protected elevated/standard items to cheaper same-role alternatives
  for (let i = 0; i < working.length && total > brief.budget; i++) {
    const current = getProductById(working[i].productId);
    if (!current || protectedRoles.has(current.role)) continue;

    const cheaperAlts = CATALOG.filter(
      (p) =>
        p.role === current.role &&
        p.id !== current.id &&
        p.inStock &&
        (!brief.ecoOnly || p.ecoFriendly) &&
        (!brief.kidSafe || !isProductBreakable(p)),
    ).sort((a, b) => {
      const aCost = a.price * calculateQuantityForProduct(a, brief.guestCount).quantity;
      const bCost = b.price * calculateQuantityForProduct(b, brief.guestCount).quantity;
      return aCost - bCost;
    });

    const curCost = current.price * working[i].quantity;
    for (const alt of cheaperAlts) {
      const { quantity, formula } = calculateQuantityForProduct(alt, brief.guestCount);
      const altCost = alt.price * quantity;
      if (altCost < curCost) {
        working[i] = {
          productId: alt.id,
          quantity,
          recommendedQty: quantity,
          reason: `Swapped down to save $${(curCost - altCost).toFixed(0)} toward your budget`,
          formula,
        };
        changes.push(`Swapped ${current.name} for ${alt.name} (saved $${(curCost - altCost).toFixed(0)})`);
        total = calculatePlanSubtotal(working);
        break;
      }
    }
  }

  // Pass 2: trim lowest-priority optional roles if still above budget
  const trimOrder: ProductRole[] = [
    'favor-boxes',
    'place-cards',
    'paper-lanterns',
    'bar-tools',
    'table-linen',
    'string-lights',
    'paper-decor',
    'serving-platter',
    'drink-dispenser',
    'candles',
    'cake-server',
    'cake-stand',
    'balloons',
  ];

  for (const role of trimOrder) {
    if (total <= brief.budget) break;
    if (protectedRoles.has(role) || CORE_ROLES.has(role)) continue;
    const idx = working.findIndex((item) => getProductById(item.productId)?.role === role);
    if (idx !== -1) {
      const removed = getProductById(working[idx].productId);
      const saved = (removed?.price ?? 0) * working[idx].quantity;
      working.splice(idx, 1);
      if (removed) {
        changes.push(`Trimmed optional ${removed.name} to fit budget (saved $${saved.toFixed(0)})`);
      }
      total = calculatePlanSubtotal(working);
    }
  }

  return { items: working, changes };
}

export function autoFitPlanToBudget(currentPlan: PartyPlan): PartyPlan {
  const before = calculatePlanSubtotal(currentPlan.items);
  const optimized = optimizeItemsToBudget(currentPlan.items, currentPlan.brief, new Set());
  const after = calculatePlanSubtotal(optimized.items);
  const diff = currentPlan.brief.budget - after;

  const summary =
    optimized.changes.length === 0
      ? before <= currentPlan.brief.budget
        ? `Your list is already $${(currentPlan.brief.budget - before).toFixed(0)} under budget.`
        : `No optional items left to swap or trim — consider raising the budget by $${(after - currentPlan.brief.budget).toFixed(0)} or removing an essential manually.`
      : diff >= 0
        ? `Auto-fitted your CymbalMart list from $${before.toFixed(0)} down to $${after.toFixed(0)} ($${diff.toFixed(0)} under your $${currentPlan.brief.budget} ceiling).`
        : `Reduced your list from $${before.toFixed(0)} to $${after.toFixed(0)}. Still $${Math.abs(diff).toFixed(0)} above your target — trim a remaining piece or raise the ceiling.`;

  return {
    ...currentPlan,
    items: optimized.items,
    messages: [
      ...currentPlan.messages,
      {
        id: makeMessageId(),
        role: 'agent',
        text: summary,
        changes: optimized.changes.length > 0 ? optimized.changes : undefined,
        timestamp: nowTimeLabel(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function generatePlanFromBrief(
  brief: PartyBrief,
  opts?: {
    addRoles?: ProductRole[];
    removeRoles?: ProductRole[];
    explicitProductIds?: string[];
    preferCheaper?: boolean;
    preferUpgrade?: boolean;
    userPromptText?: string;
  },
): PartyPlan {
  const roleSet = new Set<ProductRole>(OCCASION_ROLES[brief.occasion] ?? OCCASION_ROLES.brunch);
  if (brief.noBalloons) roleSet.delete('balloons');
  if (!brief.includeServingware) {
    SERVINGWARE_ROLES.forEach((r) => roleSet.delete(r));
  }

  // Also honor specialRequests free text directly!
  const requestParsed = brief.specialRequests.trim()
    ? parseBriefFromPrompt(brief.specialRequests, brief)
    : null;

  const effectiveBrief: PartyBrief = requestParsed
    ? {
        ...brief,
        ecoOnly: brief.ecoOnly || requestParsed.brief.ecoOnly,
        kidSafe: brief.kidSafe || requestParsed.brief.kidSafe,
        noBalloons: brief.noBalloons || requestParsed.removeRoles.includes('balloons'),
      }
    : brief;

  if (effectiveBrief.noBalloons) roleSet.delete('balloons');
  requestParsed?.removeRoles.forEach((r) => roleSet.delete(r));
  opts?.removeRoles?.forEach((r) => roleSet.delete(r));
  requestParsed?.addRoles.forEach((r) => roleSet.add(r));
  opts?.addRoles?.forEach((r) => roleSet.add(r));

  const explicitProductIds = Array.from(
    new Set([...(requestParsed?.explicitProductIds ?? []), ...(opts?.explicitProductIds ?? [])]),
  );

  const protectedRoles = new Set<ProductRole>([
    ...(requestParsed?.addRoles ?? []),
    ...(opts?.addRoles ?? []),
  ]);
  const orderedRoles = ROLE_ORDER.filter((r) => roleSet.has(r));

  let items: PlanItem[] = [];
  for (const role of orderedRoles) {
    const product = chooseBestProductForRole(role, effectiveBrief, {
      preferCheaper: opts?.preferCheaper || requestParsed?.preferCheaper,
      preferUpgrade: opts?.preferUpgrade || requestParsed?.preferUpgrade,
      explicitProductIds,
    });
    if (!product) continue;
    const { quantity, formula } = calculateQuantityForProduct(product, effectiveBrief.guestCount);
    items.push({
      productId: product.id,
      quantity,
      recommendedQty: quantity,
      reason: buildReason(product, effectiveBrief),
      formula,
    });
  }

  const optimized = optimizeItemsToBudget(items, effectiveBrief, protectedRoles);
  items = optimized.items;

  const subtotal = calculatePlanSubtotal(items);
  const diff = effectiveBrief.budget - subtotal;
  const occasionLabel = OCCASIONS.find((o) => o.id === effectiveBrief.occasion)?.label ?? 'Event';
  const themeLabel = THEMES.find((t) => t.id === effectiveBrief.theme)?.name ?? 'Curated';

  const summary =
    diff >= 0
      ? `Built your ${themeLabel} ${occasionLabel.toLowerCase()} list with ${items.length} CymbalMart items for ${effectiveBrief.guestCount} guests — totaling $${subtotal.toFixed(0)} ($${diff.toFixed(0)} under your $${effectiveBrief.budget} budget).`
      : `Built your ${themeLabel} ${occasionLabel.toLowerCase()} list with ${items.length} essentials for ${effectiveBrief.guestCount} guests at $${subtotal.toFixed(0)} ($${Math.abs(diff).toFixed(0)} over your $${effectiveBrief.budget} ceiling). Click Auto-Fit to Budget or swap items below.`;

  const messages: AgentMessage[] = [];
  if (opts?.userPromptText?.trim()) {
    messages.push({
      id: makeMessageId(),
      role: 'user',
      text: opts.userPromptText.trim(),
      timestamp: nowTimeLabel(),
    });
  }
  messages.push({
    id: makeMessageId(),
    role: 'agent',
    text: summary,
    changes: optimized.changes.length > 0 ? optimized.changes : undefined,
    timestamp: nowTimeLabel(),
  });

  const timestamp = new Date().toISOString();
  return {
    id: `plan-${Date.now()}`,
    name: `${themeLabel} ${occasionLabel}`,
    brief: effectiveBrief,
    items,
    messages,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function refinePlanWithPrompt(currentPlan: PartyPlan, instruction: string): PartyPlan {
  const trimmed = instruction.trim();
  if (!trimmed) return currentPlan;

  const parsed = parseBriefFromPrompt(trimmed, currentPlan.brief);
  const updatedBrief = {
    ...parsed.brief,
    specialRequests: currentPlan.brief.specialRequests,
  };
  const changes: string[] = [];

  const guestChanged = updatedBrief.guestCount !== currentPlan.brief.guestCount;
  const budgetChanged = updatedBrief.budget !== currentPlan.brief.budget;
  const ecoChanged = updatedBrief.ecoOnly !== currentPlan.brief.ecoOnly;
  const kidSafeChanged = updatedBrief.kidSafe !== currentPlan.brief.kidSafe;
  const themeChanged = updatedBrief.theme !== currentPlan.brief.theme;
  const occasionChanged = updatedBrief.occasion !== currentPlan.brief.occasion;

  let workingItems = currentPlan.items.map((item) => ({ ...item }));
  const protectedRoles = new Set<ProductRole>(parsed.addRoles);

  if (occasionChanged && !parsed.preferCheaper && !parsed.preferUpgrade && parsed.addRoles.length === 0) {
    const rebuilt = generatePlanFromBrief(updatedBrief, { userPromptText: trimmed });
    return {
      ...rebuilt,
      id: currentPlan.id,
      messages: [...currentPlan.messages, ...rebuilt.messages],
      createdAt: currentPlan.createdAt,
    };
  }

  for (const role of parsed.removeRoles) {
    const idx = workingItems.findIndex((i) => getProductById(i.productId)?.role === role);
    if (idx !== -1) {
      const prod = getProductById(workingItems[idx].productId);
      workingItems.splice(idx, 1);
      if (prod) changes.push(`Removed ${prod.name}`);
    }
  }

  for (const role of parsed.addRoles) {
    const replacement = chooseBestProductForRole(role, updatedBrief, {
      preferCheaper: parsed.preferCheaper,
      preferUpgrade: parsed.preferUpgrade,
      explicitProductIds: parsed.explicitProductIds,
    });
    if (!replacement) continue;

    const { quantity, formula } = calculateQuantityForProduct(replacement, updatedBrief.guestCount);
    const existingIdx = workingItems.findIndex((i) => getProductById(i.productId)?.role === role);
    if (existingIdx !== -1) {
      const existing = getProductById(workingItems[existingIdx].productId);
      if (existing && existing.id !== replacement.id) {
        workingItems[existingIdx] = {
          productId: replacement.id,
          quantity,
          recommendedQty: quantity,
          reason: `Requested update — ${buildReason(replacement, updatedBrief)}`,
          formula,
        };
        changes.push(`Swapped ${existing.name} → ${replacement.name}`);
      }
    } else {
      workingItems.push({
        productId: replacement.id,
        quantity,
        recommendedQty: quantity,
        reason: `Added per your request (${formula})`,
        formula,
      });
      changes.push(`Added ${replacement.name} (×${quantity})`);
    }
  }

  if (themeChanged || ecoChanged || kidSafeChanged || parsed.preferCheaper || parsed.preferUpgrade) {
    const nextItems: PlanItem[] = [];
    for (const item of workingItems) {
      const cur = getProductById(item.productId);
      if (!cur) continue;
      if (parsed.addRoles.includes(cur.role)) {
        nextItems.push(item);
        continue;
      }
      const better = chooseBestProductForRole(cur.role, updatedBrief, {
        preferCheaper: parsed.preferCheaper,
        preferUpgrade: parsed.preferUpgrade,
      });
      if (!better) {
        changes.push(`Removed ${cur.name} (not shatterproof)`);
        continue;
      }
      if (better.id !== cur.id) {
        const { quantity, formula } = calculateQuantityForProduct(better, updatedBrief.guestCount);
        changes.push(`Swapped ${cur.name} → ${better.name}`);
        nextItems.push({
          productId: better.id,
          quantity,
          recommendedQty: quantity,
          reason: buildReason(better, updatedBrief),
          formula,
        });
      } else {
        nextItems.push(item);
      }
    }
    workingItems = nextItems;
  }

  if (guestChanged) {
    workingItems = workingItems.map((item) => {
      const prod = getProductById(item.productId);
      if (!prod) return item;
      const { quantity, formula } = calculateQuantityForProduct(prod, updatedBrief.guestCount);
      if (quantity !== item.quantity) {
        changes.push(`Updated ${prod.name}: ${item.quantity} → ${quantity} pack${quantity > 1 ? 's' : ''}`);
      }
      return { ...item, quantity, recommendedQty: quantity, formula };
    });
    if (changes.every((c) => !c.startsWith('Updated'))) {
      changes.push(`Re-checked quantities for ${updatedBrief.guestCount} guests`);
    }
  }

  if (budgetChanged || parsed.preferCheaper || guestChanged) {
    const opt = optimizeItemsToBudget(workingItems, updatedBrief, protectedRoles);
    workingItems = opt.items;
    changes.push(...opt.changes);
  }

  const uniqueChanges = Array.from(new Set(changes));
  const subtotal = calculatePlanSubtotal(workingItems);
  const diff = updatedBrief.budget - subtotal;

  const replyText =
    uniqueChanges.length === 0
      ? `Your plan already fits that constraint (${workingItems.length} items, $${subtotal.toFixed(0)} total).`
      : diff >= 0
        ? `Updated your CymbalMart list (${workingItems.length} items for ${updatedBrief.guestCount} guests). Total is $${subtotal.toFixed(0)} — $${diff.toFixed(0)} under your $${updatedBrief.budget} budget.`
        : `Updated your list to $${subtotal.toFixed(0)} for ${updatedBrief.guestCount} guests ($${Math.abs(diff).toFixed(0)} above your $${updatedBrief.budget} budget). Click Auto-Fit to Budget or swap an item.`;

  return {
    ...currentPlan,
    brief: updatedBrief,
    items: workingItems,
    messages: [
      ...currentPlan.messages,
      {
        id: makeMessageId(),
        role: 'user',
        text: trimmed,
        timestamp: nowTimeLabel(),
      },
      {
        id: makeMessageId(),
        role: 'agent',
        text: replyText,
        changes: uniqueChanges.length > 0 ? uniqueChanges : undefined,
        timestamp: nowTimeLabel(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function exportPlanAsText(plan: PartyPlan): string {
  const theme = THEMES.find((t) => t.id === plan.brief.theme)?.name ?? plan.brief.theme;
  const occasion = OCCASIONS.find((o) => o.id === plan.brief.occasion)?.label ?? plan.brief.occasion;
  const subtotal = calculatePlanSubtotal(plan.items);

  const lines = [
    `CYMBALMART — ${plan.name.toUpperCase()}`,
    `Party Type: ${occasion} | Theme: ${theme} | Guests: ${plan.brief.guestCount} | Budget: $${plan.brief.budget}`,
    plan.brief.specialRequests ? `Special Requests: ${plan.brief.specialRequests}` : '',
    `Generated: ${new Date(plan.updatedAt).toLocaleDateString()}`,
    '',
    'SHOPPING CHECKLIST',
    '----------------------------------------------------------------',
  ].filter(Boolean);

  for (const item of plan.items) {
    const meta = getPlanItemMeta(item);
    if (!meta) continue;
    const tag = meta.sku ? `${meta.sku}, ${meta.packLabel}` : `Custom, ${meta.packLabel}`;
    lines.push(
      `[ ] ${item.quantity}x ${meta.name} (${tag}) — $${(meta.unitPrice * item.quantity).toFixed(2)}  [${item.formula}]`,
    );
  }

  lines.push(
    '----------------------------------------------------------------',
    `ESTIMATED SUBTOTAL: $${subtotal.toFixed(2)}`,
    `COST PER GUEST: $${(subtotal / Math.max(1, plan.brief.guestCount)).toFixed(2)}`,
    `BUDGET STATUS: ${subtotal <= plan.brief.budget ? `$${(plan.brief.budget - subtotal).toFixed(2)} under budget` : `$${(subtotal - plan.brief.budget).toFixed(2)} over budget`}`,
  );

  return lines.join('\n');
}
