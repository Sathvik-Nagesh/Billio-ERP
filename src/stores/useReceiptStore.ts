import { create } from 'zustand';
import type { Student, PaymentMode, TemplateId } from '@/types';
import { format } from 'date-fns';

export interface ReceiptLineItem {
  fee_category_id: number;
  category_name: string;
  term_name: string;
  description: string;
  gross_amount: number;
  concession_amount: number;
  net_amount: number;
  student_installment_id?: number;
}

interface ReceiptStore {
  student: Student | null;
  selectedItems: ReceiptLineItem[];
  paymentMode: PaymentMode;
  paymentReference: string;
  paymentAmount: number | '';
  invoiceDate: string;
  dueDate: string;
  notes: string;
  templateId: TemplateId;
  
  // Computed
  grossAmount: number;
  concessionAmount: number;
  netAmount: number;
  balanceDue: number;
  
  // Actions
  setStudent: (student: Student | null) => void;
  setItems: (items: ReceiptLineItem[]) => void;
  setPaymentMode: (mode: PaymentMode) => void;
  setPaymentAmount: (amount: number | '') => void;
  setPaymentReference: (ref: string) => void;
  setInvoiceDate: (date: string) => void;
  setTemplateId: (id: TemplateId) => void;
  setNotes: (notes: string) => void;
  reset: () => void;
}

const initialState = {
  student: null,
  selectedItems: [],
  paymentMode: 'Cash' as PaymentMode,
  paymentReference: '',
  paymentAmount: '' as const,
  invoiceDate: format(new Date(), 'yyyy-MM-dd'),
  dueDate: '',
  notes: '',
  templateId: 'modern' as TemplateId,
  grossAmount: 0,
  concessionAmount: 0,
  netAmount: 0,
  balanceDue: 0,
};

export const useReceiptStore = create<ReceiptStore>((set, get) => ({
  ...initialState,

  setStudent: (student) => set((state) => {
    return { ...state, student, selectedItems: [], paymentAmount: '' };
  }),

  setItems: (items) => set((state) => {
    const grossAmount = items.reduce((sum, item) => sum + item.gross_amount, 0);
    const concessionAmount = items.reduce((sum, item) => sum + item.concession_amount, 0);
    const netAmount = items.reduce((sum, item) => sum + item.net_amount, 0);
    
    // Auto-fill payment amount if currently empty or matches old net amount
    let paymentAmount = state.paymentAmount;
    if (paymentAmount === '' || paymentAmount === state.netAmount) {
      paymentAmount = netAmount;
    }

    const balanceDue = netAmount - (typeof paymentAmount === 'number' ? paymentAmount : 0);

    return { 
      ...state, 
      selectedItems: items,
      grossAmount,
      concessionAmount,
      netAmount,
      paymentAmount,
      balanceDue: Math.max(0, balanceDue)
    };
  }),

  setPaymentMode: (mode) => set({ paymentMode: mode }),
  
  setPaymentAmount: (amount) => set((state) => {
    const val = typeof amount === 'number' ? amount : 0;
    return {
      paymentAmount: amount,
      balanceDue: Math.max(0, state.netAmount - val)
    };
  }),
  
  setPaymentReference: (ref) => set({ paymentReference: ref }),
  setInvoiceDate: (date) => set({ invoiceDate: date }),
  setTemplateId: (id) => set({ templateId: id }),
  setNotes: (notes) => set({ notes }),
  
  reset: () => set({ ...initialState, invoiceDate: format(new Date(), 'yyyy-MM-dd') }),
}));
