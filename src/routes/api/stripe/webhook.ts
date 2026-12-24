import { createFileRoute } from '@tanstack/react-router';
import { annualExpiry, constructStripeWebhookEvent, isAnnualPayment } from '@/lib/stripe.server';
import { recordStripeGrant } from '@/lib/entitlement-store.server';

export const Route = createFileRoute('/api/stripe/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get('stripe-signature');
        if (!signature) {
          return new Response('Missing stripe-signature header', { status: 400 });
        }

        const payload = await request.text();

        let event;
        try {
          event = await constructStripeWebhookEvent(payload, signature);
        } catch (err) {
          console.error('[stripe] webhook error:', err);
          return new Response('Webhook signature verification failed', { status: 400 });
        }

        try {
          if (event.type === 'checkout.session.completed') {
            const session = event.data.object;
            if (session.id && isAnnualPayment(session)) {
              await recordStripeGrant(
                session.id,
                annualExpiry(session),
                session.customer_details?.email?.trim().toLowerCase() ?? null,
              );
              console.info('[stripe] recorded grant', session.id);
            }
          }

          return Response.json({ received: true });
        } catch (err) {
          // Stripe tries again later when it sees an error, so nothing is lost.
          console.error('[stripe] could not record the grant:', err);
          return new Response('Could not record the grant', { status: 500 });
        }
      },
    },
  },
});
