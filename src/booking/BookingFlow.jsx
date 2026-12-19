import React, { useEffect, useReducer } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { bookingApi } from '@/booking/bookingApi';
import { bookingReducer, formatSlotRange, initialBookingState } from '@/booking/bookingReducer';

export default function BookingFlow({ api = bookingApi }) {
  const [state, dispatch] = useReducer(bookingReducer, initialBookingState);

  useEffect(() => {
    let cancelled = false;

    async function loadServices() {
      dispatch({ type: 'services/loading' });
      try {
        const services = await api.fetchServices();
        if (!cancelled) {
          dispatch({ type: 'services/success', services });
        }
      } catch (error) {
        if (!cancelled) {
          dispatch({
            type: 'services/error',
            error: error.message || 'Não foi possível carregar os serviços.',
          });
        }
      }
    }

    loadServices();

    return () => {
      cancelled = true;
    };
  }, [api]);

  useEffect(() => {
    if (!state.date || !state.selectedService) {
      return undefined;
    }

    let cancelled = false;

    async function loadSlots() {
      try {
        const slots = await api.fetchAvailability(state.selectedService.id, state.date);
        if (!cancelled) {
          dispatch({ type: 'slots/success', slots });
        }
      } catch (error) {
        if (!cancelled) {
          dispatch({
            type: 'slots/error',
            error: error.message || 'Não foi possível carregar os horários.',
          });
        }
      }
    }

    loadSlots();

    return () => {
      cancelled = true;
    };
  }, [api, state.date, state.selectedService]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!state.selectedService || !state.selectedSlot) {
      return;
    }

    dispatch({ type: 'submit/loading' });

    try {
      const result = await api.createBookingRequest({
        serviceId: state.selectedService.id,
        startsAt: state.selectedSlot.starts_at,
        clientName: state.clientName,
        clientPhone: state.clientPhone,
        notes: state.notes,
        idempotencyKey: crypto.randomUUID(),
      });

      dispatch({
        type: 'submit/success',
        confirmation: result.data ?? result,
      });
    } catch (error) {
      dispatch({
        type: 'submit/error',
        error: error.message || 'Não foi possível enviar a solicitação.',
      });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <ol className="flex flex-wrap gap-3 text-sm text-foreground/60" aria-label="Etapas">
        <li className={state.step === 'service' ? 'font-semibold text-primary' : ''}>1. Serviço</li>
        <li className={state.step === 'slot' ? 'font-semibold text-primary' : ''}>2. Data e horário</li>
        <li className={state.step === 'details' ? 'font-semibold text-primary' : ''}>3. Seus dados</li>
      </ol>

      {state.error ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive">
          {state.error}
        </p>
      ) : null}

      {state.step === 'service' ? (
        <section className="flex flex-col gap-4" aria-labelledby="booking-service-heading">
          <h2 id="booking-service-heading" className="text-2xl font-semibold text-foreground">
            Escolha o serviço
          </h2>
          {state.servicesStatus === 'loading' ? <p>Carregando serviços…</p> : null}
          {state.servicesStatus === 'success' && state.services.length === 0 ? (
            <p>Nenhum serviço disponível no momento.</p>
          ) : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.services.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => dispatch({ type: 'service/select', service })}
                className="rounded-2xl border border-border bg-secondary p-6 text-left transition hover:-translate-y-0.5"
              >
                <span className="block text-xl font-semibold text-foreground">{service.name}</span>
                <span className="mt-2 block text-foreground/70">
                  {service.duration} · {service.price}
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {state.step === 'slot' ? (
        <section className="flex flex-col gap-6" aria-labelledby="booking-slot-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="booking-slot-heading" className="text-2xl font-semibold text-foreground">
              {state.selectedService?.name}
            </h2>
            <Button type="button" variant="outline" onClick={() => dispatch({ type: 'step/back' })}>
              Voltar
            </Button>
          </div>
          <div className="flex max-w-xs flex-col gap-2">
            <Label htmlFor="booking-date">Data</Label>
            <Input
              id="booking-date"
              type="date"
              value={state.date}
              onChange={(event) => dispatch({ type: 'date/set', date: event.target.value })}
            />
          </div>
          {state.slotsStatus === 'loading' ? <p>Carregando horários…</p> : null}
          {state.slotsStatus === 'empty' ? (
            <p>Não há horários livres neste dia.</p>
          ) : null}
          {state.slotsStatus === 'success' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {state.slots.map((slot) => (
                <Button
                  key={slot.starts_at}
                  type="button"
                  variant="secondary"
                  onClick={() => dispatch({ type: 'slot/select', slot })}
                >
                  {formatSlotRange(slot.starts_at, slot.ends_at)}
                </Button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {state.step === 'details' ? (
        <section className="flex flex-col gap-6" aria-labelledby="booking-details-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="booking-details-heading" className="text-2xl font-semibold text-foreground">
              Confirme seus dados
            </h2>
            <Button type="button" variant="outline" onClick={() => dispatch({ type: 'step/back' })}>
              Voltar
            </Button>
          </div>
          <p className="text-foreground/70">
            {state.selectedService?.name} em {formatSlotRange(state.selectedSlot?.starts_at, state.selectedSlot?.ends_at)}
          </p>
          <form className="flex max-w-lg flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="client-name">Nome</Label>
              <Input
                id="client-name"
                name="client_name"
                required
                value={state.clientName}
                onChange={(event) => dispatch({
                  type: 'details/change',
                  field: 'clientName',
                  value: event.target.value,
                })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="client-phone">WhatsApp</Label>
              <Input
                id="client-phone"
                name="client_phone"
                required
                inputMode="tel"
                value={state.clientPhone}
                onChange={(event) => dispatch({
                  type: 'details/change',
                  field: 'clientPhone',
                  value: event.target.value,
                })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="client-notes">Observações (opcional)</Label>
              <Textarea
                id="client-notes"
                name="notes"
                value={state.notes}
                onChange={(event) => dispatch({
                  type: 'details/change',
                  field: 'notes',
                  value: event.target.value,
                })}
              />
            </div>
            <Button type="submit" disabled={state.submitStatus === 'loading'}>
              {state.submitStatus === 'loading' ? 'Enviando…' : 'Enviar solicitação'}
            </Button>
          </form>
        </section>
      ) : null}

      {state.step === 'confirmation' ? (
        <section className="flex flex-col gap-4" aria-labelledby="booking-confirmation-heading">
          <h2 id="booking-confirmation-heading" className="text-2xl font-semibold text-foreground">
            Pedido enviado
          </h2>
          <p className="text-foreground/80">
            Sua solicitação de {state.selectedService?.name} está pendente. Nicolly confirma o horário pelo WhatsApp.
          </p>
        </section>
      ) : null}
    </div>
  );
}
