/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  CATALOG,
  THEMES,
  getProductById,
  type PartyTheme,
} from './data/catalog';
import {
  STARTER_BRIEFS,
  autoFitPlanToBudget,
  calculatePlanSubtotal,
  calculateQuantityForProduct,
  exportPlanAsText,
  generatePlanFromBrief,
  recalculatePlanForGuests,
  refinePlanWithPrompt,
  type PartyBrief,
  type PartyPlan,
  type StarterBrief,
} from './lib/agentEngine';
import {
  loadActivePlan,
  loadCart,
  loadChatMessages,
  loadSavedPlans,
  saveActivePlan,
  saveCart,
  saveChatMessages,
  saveSavedPlans,
  type CartItem,
} from './lib/storage';
import {
  createWelcomeMessage,
  respondAsCymbalMartAssistant,
  type ChatActionId,
  type ChatMessage,
} from './lib/chatbotEngine';
import { Header, type NavView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import {
  ShoppingAgentSection,
  type PlannerStep,
} from './components/ShoppingAgentSection';
import { CatalogSection } from './components/CatalogSection';
import { ThemesShowcase } from './components/ThemesShowcase';
import { SavedPlansView } from './components/SavedPlansView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { ChatbotWidget } from './components/ChatbotWidget';
import { Footer } from './components/Footer';

function createInitialPlan(): PartyPlan {
  const starter = STARTER_BRIEFS[0];
  return generatePlanFromBrief(
    {
      occasion: starter.occasion,
      theme: starter.theme,
      guestCount: starter.guestCount,
      budget: starter.budget,
      ecoOnly: starter.ecoOnly,
      reusablePreferred: starter.reusablePreferred,
      noBalloons: starter.noBalloons,
      kidSafe: starter.kidSafe,
      includeServingware: starter.includeServingware,
      specialRequests: starter.specialRequests,
      promptSummary: starter.specialRequests,
    },
    { userPromptText: starter.specialRequests },
  );
}

function downloadTextFile(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('planner');
  const [plannerStep, setPlannerStep] = useState<PlannerStep>('define');
  const [activePlan, setActivePlan] = useState<PartyPlan>(() => loadActivePlan() ?? createInitialPlan());
  const [savedPlans, setSavedPlans] = useState<PartyPlan[]>(() => loadSavedPlans());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [justAddedPlan, setJustAddedPlan] = useState(false);
  const [justSavedPlan, setJustSavedPlan] = useState(false);
  const [lastChangeNote, setLastChangeNote] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const stored = loadChatMessages();
    return stored.length > 0 ? stored : [createWelcomeMessage()];
  });

  useEffect(() => {
    saveActivePlan(activePlan);
  }, [activePlan]);

  useEffect(() => {
    saveSavedPlans(savedPlans);
  }, [savedPlans]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    saveChatMessages(chatMessages);
  }, [chatMessages]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const selectedProduct = selectedProductId ? getProductById(selectedProductId) ?? null : null;

  function handleNavigate(view: NavView) {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToElement(id: string) {
    if (activeView !== 'planner') {
      setActiveView('planner');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleApplyStarter(starter: StarterBrief) {
    const nextPlan = generatePlanFromBrief(
      {
        occasion: starter.occasion,
        theme: starter.theme,
        guestCount: starter.guestCount,
        budget: starter.budget,
        ecoOnly: starter.ecoOnly,
        reusablePreferred: starter.reusablePreferred,
        noBalloons: starter.noBalloons,
        kidSafe: starter.kidSafe,
        includeServingware: starter.includeServingware,
        specialRequests: starter.specialRequests,
        promptSummary: starter.specialRequests,
      },
      { userPromptText: starter.specialRequests },
    );
    setActivePlan(nextPlan);
  }

  function handleGenerateFromBrief(brief: PartyBrief) {
    const nextPlan = generatePlanFromBrief(brief, {
      userPromptText: brief.specialRequests || undefined,
    });
    setActivePlan(nextPlan);
  }

  function handleRefinePlan(instruction: string) {
    setActivePlan((prev) => refinePlanWithPrompt(prev, instruction));
  }

  function handleAutoFitBudget() {
    setActivePlan((prev) => autoFitPlanToBudget(prev));
  }

  function recordPlanChange(updater: (prev: PartyPlan) => PartyPlan, customLabel?: string) {
    const before = calculatePlanSubtotal(activePlan.items);
    const next = updater(activePlan);
    const after = calculatePlanSubtotal(next.items);
    const diff = after - before;
    setActivePlan(next);
    if (customLabel) {
      setLastChangeNote(customLabel);
    } else if (Math.abs(diff) > 0.005) {
      const sign = diff > 0 ? '+' : '−';
      setLastChangeNote(`Recalculated: $${after.toFixed(2)} (${sign}$${Math.abs(diff).toFixed(2)})`);
    } else {
      setLastChangeNote(`Budget updated: $${next.brief.budget}`);
    }
  }

  function handleUpdateBudget(newBudget: number) {
    recordPlanChange(
      (prev) => ({
        ...prev,
        brief: { ...prev.brief, budget: Math.max(40, Math.round(newBudget)) },
        updatedAt: new Date().toISOString(),
      }),
      `Target budget updated to $${Math.max(40, Math.round(newBudget))}`,
    );
  }

  function handleRecalculateGuests(newGuests: number) {
    recordPlanChange((prev) => recalculatePlanForGuests(prev, newGuests));
  }

  function handleUpdatePlanItemQty(productId: string, newQty: number) {
    recordPlanChange((prev) => {
      if (newQty <= 0) {
        return {
          ...prev,
          items: prev.items.filter((i) => i.productId !== productId),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.productId === productId ? { ...i, quantity: newQty } : i,
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }

  function handleSwapPlanItem(oldProductId: string, newProductId: string) {
    const newProduct = getProductById(newProductId);
    if (!newProduct) return;
    recordPlanChange((prev) => {
      const { quantity, formula } = calculateQuantityForProduct(newProduct, prev.brief.guestCount);
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.productId === oldProductId
            ? {
                productId: newProduct.id,
                quantity,
                recommendedQty: quantity,
                reason: 'Swapped from CymbalMart same-role alternatives',
                formula,
              }
            : item,
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }

  function handleRemovePlanItem(productId: string) {
    recordPlanChange((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.productId !== productId),
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleAddCustomItem(item: {
    name: string;
    categoryLabel: string;
    unitPrice: number;
    quantity: number;
  }) {
    recordPlanChange((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          quantity: item.quantity,
          recommendedQty: item.quantity,
          reason: 'Custom host item',
          formula: `${item.quantity} × $${item.unitPrice.toFixed(2)}`,
          customItem: {
            name: item.name,
            categoryLabel: item.categoryLabel,
            unitPrice: item.unitPrice,
            packLabel: 'Each',
          },
        },
      ],
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleAddProductToPlan(productId: string, qtyOverride?: number) {
    const product = getProductById(productId);
    if (!product) return;
    recordPlanChange((prev) => {
      const existing = prev.items.find((i) => i.productId === productId);
      const { quantity, formula } = calculateQuantityForProduct(product, prev.brief.guestCount);
      const qtyToUse = qtyOverride ?? quantity;

      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.productId === productId ? { ...i, quantity: qtyToUse } : i,
          ),
          updatedAt: new Date().toISOString(),
        };
      }

      return {
        ...prev,
        items: [
          ...prev.items,
          {
            productId: product.id,
            quantity: qtyToUse,
            recommendedQty: quantity,
            reason: 'Added manually from catalog',
            formula,
          },
        ],
        updatedAt: new Date().toISOString(),
      };
    });
    if (activeView !== 'planner') {
      setPlannerStep('review');
      handleNavigate('planner');
    }
  }

  function handleAddToBag(productId: string, qty: number) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + qty } : i,
        );
      }
      return [...prev, { productId, quantity: qty }];
    });
    setRecentlyAddedId(productId);
    setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === productId ? null : cur));
    }, 1400);
  }

  function handleAddPlanToBag(plan: PartyPlan) {
    setCart((prev) => {
      const next = [...prev];
      for (const item of plan.items) {
        if (item.customItem) continue;
        const idx = next.findIndex((c) => c.productId === item.productId);
        if (idx !== -1) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        } else {
          next.push({ productId: item.productId, quantity: item.quantity });
        }
      }
      return next;
    });
    setJustAddedPlan(true);
    setBagOpen(true);
    setTimeout(() => setJustAddedPlan(false), 1800);
  }

  function handleUpdateBagQty(productId: string, qty: number) {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i));
    });
  }

  function handleSaveCurrentPlan() {
    setSavedPlans((prev) => {
      const copy: PartyPlan = {
        ...activePlan,
        id: `saved-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      };
      return [copy, ...prev];
    });
    setJustSavedPlan(true);
    setTimeout(() => setJustSavedPlan(false), 1800);
  }

  function handleExportPlan(plan: PartyPlan) {
    const slug = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`cymbalmart-${slug}.txt`, exportPlanAsText(plan));
  }

  function handleSelectTheme(theme: PartyTheme) {
    const nextPlan = generatePlanFromBrief({
      occasion: theme.defaultOccasion,
      theme: theme.id,
      guestCount: theme.recommendedGuests,
      budget: theme.recommendedBudget,
      ecoOnly: theme.id === 'playful-pastel' || theme.id === 'garden-linen',
      reusablePreferred: theme.id === 'candlelit-dinner' || theme.id === 'modern-milestone',
      noBalloons: theme.id === 'candlelit-dinner',
      kidSafe: theme.id === 'playful-pastel',
      includeServingware: true,
      specialRequests: `Styled around the ${theme.name} collection.`,
      promptSummary: theme.name,
    });
    setActivePlan(nextPlan);
    setPlannerStep('review');
    setActiveView('planner');
    setTimeout(() => {
      document.getElementById('planner-workspace')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }

  function handleResetWorkspace() {
    setActivePlan(createInitialPlan());
    setPlannerStep('define');
    setCart([]);
    setSavedPlans([]);
    setChatMessages([createWelcomeMessage()]);
    setActiveView('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSendChatMessage(text: string) {
    const userMsg: ChatMessage = {
      id: `chat-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const result = respondAsCymbalMartAssistant(text, { activePlan, cart });

    if (result.updatedPlan) {
      setActivePlan(result.updatedPlan);
    }
    if (result.clearCart) {
      setCart([]);
    }

    setChatMessages((prev) => [...prev, userMsg, result.message]);
  }

  function handleChatAction(action: ChatActionId) {
    if (action === 'open-bag') {
      setBagOpen(true);
      setChatOpen(false);
    } else if (action === 'go-catalog') {
      handleNavigate('catalog');
      setChatOpen(false);
    } else if (action === 'go-themes') {
      handleNavigate('themes');
      setChatOpen(false);
    } else if (action === 'go-define') {
      setPlannerStep('define');
      scrollToElement('planner-workspace');
      setChatOpen(false);
    } else if (action === 'go-review') {
      setPlannerStep('review');
      scrollToElement('planner-workspace');
      setChatOpen(false);
    } else if (action === 'go-checkout') {
      setPlannerStep('checkout');
      scrollToElement('planner-workspace');
      setChatOpen(false);
    } else if (action === 'auto-fit') {
      handleAutoFitBudget();
      setPlannerStep('review');
      scrollToElement('planner-workspace');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#171715]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        bagCount={bagCount}
        savedCount={savedPlans.length}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'planner' && (
          <>
            <HeroSection
              onStartPlanning={() => {
                setPlannerStep('define');
                scrollToElement('planner-workspace');
              }}
              onBrowseCatalog={() => scrollToElement('catalog-section')}
              catalogCount={CATALOG.length}
              themeCount={THEMES.length}
            />
            <ShoppingAgentSection
              plan={activePlan}
              activeStep={plannerStep}
              onChangeStep={setPlannerStep}
              onApplyStarter={handleApplyStarter}
              onGenerateFromBrief={handleGenerateFromBrief}
              onRefinePlan={handleRefinePlan}
              onAutoFitBudget={handleAutoFitBudget}
              onUpdateItemQty={handleUpdatePlanItemQty}
              onUpdateBudget={handleUpdateBudget}
              onRecalculateGuests={handleRecalculateGuests}
              onSwapItem={handleSwapPlanItem}
              onRemoveItem={handleRemovePlanItem}
              onAddMissingProduct={(id) => handleAddProductToPlan(id)}
              onAddCustomItem={handleAddCustomItem}
              onAddPlanToBag={() => handleAddPlanToBag(activePlan)}
              onSavePlan={handleSaveCurrentPlan}
              onExportPlan={() => handleExportPlan(activePlan)}
              onOpenProduct={setSelectedProductId}
              onResetPlan={() => {
                setLastChangeNote(null);
                setActivePlan(createInitialPlan());
              }}
              onOrderConfirmed={() => {
                // Keep saved snapshot without disrupting active bag
              }}
              lastChangeNote={lastChangeNote}
              justAddedPlan={justAddedPlan}
              justSavedPlan={justSavedPlan}
            />
            <CatalogSection
              onAddToBag={handleAddToBag}
              onOpenProduct={setSelectedProductId}
              recentlyAddedId={recentlyAddedId}
            />
          </>
        )}

        {activeView === 'catalog' && (
          <CatalogSection
            onAddToBag={handleAddToBag}
            onOpenProduct={setSelectedProductId}
            recentlyAddedId={recentlyAddedId}
          />
        )}

        {activeView === 'themes' && <ThemesShowcase onSelectTheme={handleSelectTheme} />}

        {activeView === 'saved' && (
          <SavedPlansView
            plans={savedPlans}
            onLoadPlan={(plan) => {
              setActivePlan(plan);
              setPlannerStep('review');
              handleNavigate('planner');
            }}
            onAddPlanToBag={handleAddPlanToBag}
            onExportPlan={handleExportPlan}
            onDeletePlan={(id) => setSavedPlans((prev) => prev.filter((p) => p.id !== id))}
            onGoToPlanner={() => {
              setPlannerStep('define');
              handleNavigate('planner');
            }}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onResetWorkspace={handleResetWorkspace} />

      <ProductDetailModal
        product={selectedProduct}
        defaultGuests={activePlan.brief.guestCount}
        onClose={() => setSelectedProductId(null)}
        onAddToBag={handleAddToBag}
        onAddToPlan={handleAddProductToPlan}
      />

      <CartDrawer
        open={bagOpen}
        items={cart}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={(id) => setCart((prev) => prev.filter((i) => i.productId !== id))}
        onClearBag={() => setCart([])}
      />

      <ChatbotWidget
        messages={chatMessages}
        open={chatOpen}
        onToggleOpen={setChatOpen}
        onSendMessage={handleSendChatMessage}
        onResetChat={() => setChatMessages([createWelcomeMessage()])}
        onAction={handleChatAction}
        onAddToBag={(id) => handleAddToBag(id, 1)}
        onAddToPlan={(id) => handleAddProductToPlan(id)}
        onOpenProduct={(id) => setSelectedProductId(id)}
      />
    </div>
  );
}
