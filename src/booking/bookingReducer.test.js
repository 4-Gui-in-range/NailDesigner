import { describe, expect, it } from 'vitest';
import { bookingReducer, formatSlotRange, initialBookingState } from '@/booking/bookingReducer';

describe('bookingReducer', () => {
  it('moves to the slot step when a service is selected', () => {
    const next = bookingReducer(initialBookingState, {
      type: 'service/select',
      service: { id: 1, name: 'Alongamento' },
    });

    expect(next.step).toBe('slot');
    expect(next.selectedService.name).toBe('Alongamento');
  });

  it('marks the day as empty when there are no slots', () => {
    const next = bookingReducer(
      { ...initialBookingState, slotsStatus: 'loading' },
      { type: 'slots/success', slots: [] },
    );

    expect(next.slotsStatus).toBe('empty');
  });

  it('formats a slot as start and end in Sao Paulo time', () => {
    expect(formatSlotRange('2026-12-21T17:30:00-03:00', '2026-12-21T19:00:00-03:00')).toBe(
      '17:30 – 19:00',
    );
  });
});
