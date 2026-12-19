import React from 'react';
import { Helmet } from 'react-helmet';
import BookingFlow from '@/booking/BookingFlow.jsx';
import Footer from '@/components/Footer.jsx';
import Header from '@/components/Header.jsx';

function BookingPage() {
  return (
    <>
      <Helmet>
        <title>Agendar - Beleza em cada detalhe</title>
        <meta
          name="description"
          content="Escolha o serviço, a data e o horário para solicitar um agendamento com Nicolly."
        />
      </Helmet>

      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-grow">
          <section className="bg-gradient-to-b from-secondary/30 to-background py-16">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <h1 className="mb-4 text-foreground">Agendar horário</h1>
              <p className="mb-10 text-lg text-foreground/70">
                A solicitação fica pendente até Nicolly confirmar. Você recebe o retorno pelo WhatsApp.
              </p>
              <BookingFlow />
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}

export default BookingPage;
