import {
  Home, Landmark, Shield, Tv, Car, Zap, GraduationCap, HeartPulse, Package,
  Briefcase, Sparkles, Building2, HandCoins, Wallet,
} from 'lucide-react';

export const EXPENSE_CATS = {
  housing: { label: 'דיור', color: '#60a5fa', icon: Home },
  loans: { label: 'הלוואות', color: '#f87171', icon: Landmark },
  insurance: { label: 'ביטוחים', color: '#a78bfa', icon: Shield },
  subscriptions: { label: 'מנויים', color: '#f472b6', icon: Tv },
  car: { label: 'רכב', color: '#fbbf24', icon: Car },
  utilities: { label: 'חשבונות ושירותים', color: '#34d399', icon: Zap },
  education: { label: 'חינוך וילדים', color: '#22d3ee', icon: GraduationCap },
  health: { label: 'בריאות', color: '#fb923c', icon: HeartPulse },
  other: { label: 'אחר', color: '#94a3b8', icon: Package },
};

export const INCOME_CATS = {
  salary: { label: 'משכורת', color: '#10b981', icon: Briefcase },
  side: { label: 'הכנסה נוספת', color: '#2dd4bf', icon: Sparkles },
  rent: { label: 'שכירות', color: '#38bdf8', icon: Building2 },
  benefits: { label: 'קצבאות', color: '#a3e635', icon: HandCoins },
  other_inc: { label: 'אחר', color: '#94a3b8', icon: Wallet },
};

export function catOf(item) {
  const map = item.type === 'income' ? INCOME_CATS : EXPENSE_CATS;
  return map[item.category] || (item.type === 'income' ? INCOME_CATS.other_inc : EXPENSE_CATS.other);
}
