import type { PartyPlan } from './agentEngine';
import type { ChatMessage } from './chatbotEngine';

export interface CartItem {
  productId: string;
  quantity: number;
}

const KEYS = {
  cart: 'cymbalmart_cart_v1',
  savedPlans: 'cymbalmart_saved_plans_v1',
  activePlan: 'cymbalmart_active_plan_v1',
  chat: 'cymbalmart_chat_v1',
};

export function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEYS.cart);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]): void {
  try {
    localStorage.setItem(KEYS.cart, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedPlans(): PartyPlan[] {
  try {
    const raw = localStorage.getItem(KEYS.savedPlans);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedPlans(plans: PartyPlan[]): void {
  try {
    localStorage.setItem(KEYS.savedPlans, JSON.stringify(plans));
  } catch {
    // ignore
  }
}

export function loadActivePlan(): PartyPlan | null {
  try {
    const raw = localStorage.getItem(KEYS.activePlan);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveActivePlan(plan: PartyPlan): void {
  try {
    localStorage.setItem(KEYS.activePlan, JSON.stringify(plan));
  } catch {
    // ignore
  }
}

export function loadChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.chat);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(KEYS.chat, JSON.stringify(messages.slice(-40)));
  } catch {
    // ignore
  }
}
