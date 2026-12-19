function apiConfig() {
  const base = String(import.meta.env.VITE_NAILADMIN_API_URL ?? '').replace(/\/$/, '');
  const slug = String(import.meta.env.VITE_PROFESSIONAL_SLUG ?? '').trim();

  if (!base || !slug) {
    throw new Error('Configure VITE_NAILADMIN_API_URL e VITE_PROFESSIONAL_SLUG.');
  }

  return { base, slug };
}

export class BookingApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.name = 'BookingApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    throw new BookingApiError(
      'Não foi possível conectar ao agendamento. Tente de novo em instantes.',
      0,
    );
  }
}

async function parseResponse(response) {
  const body = await response.json().catch(() => ({}));

  if (response.status === 429) {
    throw new BookingApiError(
      'Muitas tentativas. Espere um minuto e tente de novo.',
      429,
    );
  }

  if (response.status === 409) {
    throw new BookingApiError(
      'Este horário acabou de ser ocupado. Escolha outro.',
      409,
    );
  }

  if (!response.ok) {
    const fieldErrors = body.errors ?? {};
    const firstFieldMessage = Object.values(fieldErrors).flat()[0];
    throw new BookingApiError(
      firstFieldMessage || body.message || 'Não foi possível concluir a solicitação.',
      response.status,
      fieldErrors,
    );
  }

  return body;
}

export async function fetchServices() {
  const { base, slug } = apiConfig();
  const response = await request(`${base}/api/v1/public/${slug}/services`);
  const body = await parseResponse(response);

  return body.data ?? [];
}

export async function fetchAvailability(serviceId, date) {
  const { base, slug } = apiConfig();
  const params = new URLSearchParams({
    service_id: String(serviceId),
    date,
  });
  const response = await request(`${base}/api/v1/public/${slug}/availability?${params}`);
  const body = await parseResponse(response);

  return body.data ?? [];
}

export async function createBookingRequest(payload) {
  const { base, slug } = apiConfig();
  const response = await request(`${base}/api/v1/public/${slug}/booking-requests`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Idempotency-Key': payload.idempotencyKey,
    },
    body: JSON.stringify({
      service_id: payload.serviceId,
      starts_at: payload.startsAt,
      client_name: payload.clientName,
      client_phone: payload.clientPhone,
      notes: payload.notes || undefined,
    }),
  });

  return parseResponse(response);
}

export const bookingApi = {
  fetchServices,
  fetchAvailability,
  createBookingRequest,
};
