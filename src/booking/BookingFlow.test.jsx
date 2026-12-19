import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookingApiError } from '@/booking/bookingApi';
import BookingFlow from '@/booking/BookingFlow.jsx';

const service = {
  id: 1,
  name: 'Alongamento',
  duration: '1h 30min',
  price: 'R$ 150,00',
};

const slot = {
  starts_at: '2026-12-21T09:00:00-03:00',
  ends_at: '2026-12-21T10:30:00-03:00',
};

function mockApi(overrides = {}) {
  return {
    fetchServices: vi.fn().mockResolvedValue([service]),
    fetchAvailability: vi.fn().mockResolvedValue([slot]),
    createBookingRequest: vi.fn().mockResolvedValue({
      data: { id: 10, status: 'pending' },
    }),
    ...overrides,
  };
}

describe('BookingFlow', () => {
  afterEach(() => {
    cleanup();
  });

  async function chooseServiceAndDate(user, api, date = '2026-12-21') {
    render(<BookingFlow api={api} />);
    await user.click(await screen.findByRole('button', { name: /Alongamento/i }));
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: date } });
  }

  it('completes the happy path until the confirmation screen', async () => {
    const user = userEvent.setup();
    const api = mockApi();

    await chooseServiceAndDate(user, api);

    await user.click(await screen.findByRole('button', { name: /09:00 – 10:30/ }));
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva');
    await user.type(screen.getByLabelText('WhatsApp'), '11999999999');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitação' }));

    expect(await screen.findByRole('heading', { name: 'Pedido enviado' })).toBeInTheDocument();
    expect(api.createBookingRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceId: 1,
        startsAt: slot.starts_at,
        clientName: 'Ana Silva',
        clientPhone: '11999999999',
      }),
    );
  });

  it('shows an empty state when the day has no slots', async () => {
    const user = userEvent.setup();
    const api = mockApi({
      fetchAvailability: vi.fn().mockResolvedValue([]),
    });

    await chooseServiceAndDate(user, api, '2026-12-22');

    expect(await screen.findByText('Não há horários livres neste dia.')).toBeInTheDocument();
  });

  it('shows a friendly message when the API returns 429', async () => {
    const user = userEvent.setup();
    const api = mockApi({
      createBookingRequest: vi.fn().mockRejectedValue(
        new BookingApiError('Muitas tentativas. Espere um minuto e tente de novo.', 429),
      ),
    });

    await chooseServiceAndDate(user, api);
    await user.click(await screen.findByRole('button', { name: /09:00 – 10:30/ }));
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva');
    await user.type(screen.getByLabelText('WhatsApp'), '11999999999');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitação' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Espere um minuto e tente de novo.',
    );
  });

  it('shows a validation error from the API', async () => {
    const user = userEvent.setup();
    const api = mockApi({
      createBookingRequest: vi.fn().mockRejectedValue(
        new BookingApiError('Este horário não está disponível.', 422),
      ),
    });

    await chooseServiceAndDate(user, api);
    await user.click(await screen.findByRole('button', { name: /09:00 – 10:30/ }));
    await user.type(screen.getByLabelText('Nome'), 'Ana');
    await user.type(screen.getByLabelText('WhatsApp'), '11999999999');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitação' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Este horário não está disponível.');
    });
  });
});
