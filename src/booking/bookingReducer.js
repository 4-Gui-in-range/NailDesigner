export const initialBookingState = {
  step: 'service',
  services: [],
  servicesStatus: 'idle',
  selectedService: null,
  date: '',
  slots: [],
  slotsStatus: 'idle',
  selectedSlot: null,
  clientName: '',
  clientPhone: '',
  notes: '',
  submitStatus: 'idle',
  error: null,
  confirmation: null,
};

export function bookingReducer(state, action) {
  switch (action.type) {
    case 'services/loading':
      return { ...state, servicesStatus: 'loading', error: null };
    case 'services/success':
      return { ...state, servicesStatus: 'success', services: action.services, error: null };
    case 'services/error':
      return { ...state, servicesStatus: 'error', error: action.error };
    case 'service/select':
      return {
        ...state,
        selectedService: action.service,
        step: 'slot',
        date: '',
        slots: [],
        slotsStatus: 'idle',
        selectedSlot: null,
        error: null,
      };
    case 'date/set':
      return {
        ...state,
        date: action.date,
        slots: [],
        slotsStatus: action.date ? 'loading' : 'idle',
        selectedSlot: null,
        error: null,
      };
    case 'slots/success':
      return {
        ...state,
        slotsStatus: action.slots.length === 0 ? 'empty' : 'success',
        slots: action.slots,
        error: null,
      };
    case 'slots/error':
      return { ...state, slotsStatus: 'error', slots: [], error: action.error };
    case 'slot/select':
      return { ...state, selectedSlot: action.slot, step: 'details', error: null };
    case 'details/change':
      return { ...state, [action.field]: action.value };
    case 'submit/loading':
      return { ...state, submitStatus: 'loading', error: null };
    case 'submit/success':
      return {
        ...state,
        submitStatus: 'success',
        step: 'confirmation',
        confirmation: action.confirmation,
        error: null,
      };
    case 'submit/error':
      return { ...state, submitStatus: 'error', error: action.error };
    case 'step/back':
      if (state.step === 'details') {
        return { ...state, step: 'slot', error: null, submitStatus: 'idle' };
      }
      if (state.step === 'slot') {
        return { ...state, step: 'service', error: null };
      }
      return state;
    default:
      return state;
  }
}

export function formatSlotClock(iso) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

export function formatSlotRange(startsAt, endsAt) {
  if (!startsAt) {
    return '';
  }

  if (!endsAt) {
    return formatSlotClock(startsAt);
  }

  return `${formatSlotClock(startsAt)} – ${formatSlotClock(endsAt)}`;
}
