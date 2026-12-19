import { describe, expect, it } from 'vitest';
import { bookingReducer, initialBookingState } from '@/booking/bookingReducer';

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
});
