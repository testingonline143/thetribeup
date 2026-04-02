import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function Refund() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F5F0E8" }}>
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16 w-full">
        <h1 className="text-4xl font-display font-black mb-2" style={{ color: "#1A1410" }}>Refund Policy</h1>
        <p className="text-sm mb-10" style={{ color: "#9B8E84" }}>Last updated: April 2, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed" style={{ color: "#4A3F35" }}>

          <section className="rounded-2xl p-5" style={{ background: "rgba(196,98,45,0.06)", border: "1px solid rgba(196,98,45,0.15)" }}>
            <p className="font-semibold" style={{ color: "#C4622D" }}>
              Please read this policy carefully before making any purchase on TribeUp.
              All sales are final. By completing a payment, you acknowledge and agree to this policy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>1. Event Tickets — No Refund, No Cancellation</h2>
            <p className="mb-3">
              All event ticket purchases on TribeUp are <strong>final and non-refundable</strong>. Once a ticket is booked
              and payment is confirmed, it cannot be cancelled, exchanged, or refunded under any circumstances initiated by the buyer.
            </p>
            <p>
              We do not offer a cancellation window for event tickets. This applies regardless of the reason —
              including change of plans, inability to attend, or any personal circumstances.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>2. Event Cancellation by the Organiser</h2>
            <p className="mb-3">
              If an event is <strong>cancelled entirely by the organiser</strong> and the event does not take place,
              affected ticket holders will receive a full refund of the ticket amount paid, credited to the original
              payment method within 7–10 business days.
            </p>
            <p>
              If an event is rescheduled to a new date, tickets remain valid for the rescheduled event and
              no refund will be issued for the rescheduling alone.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>3. Club Membership Fees</h2>
            <p className="mb-3">
              Club membership fees are <strong>non-refundable</strong> once the membership has been activated and
              access to the club has been granted.
            </p>
            <p>
              If your join request is declined by the organiser after payment, or if you were charged in error,
              a full refund will be processed within 7–10 business days to the original payment method.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>4. Erroneous or Duplicate Payments</h2>
            <p>
              If you were charged more than once for the same transaction, or if a payment was debited from your
              account without a corresponding booking confirmation, please contact us immediately at{" "}
              <a href="mailto:tribeuphustler@gmail.com" className="underline" style={{ color: "#C4622D" }}>
                tribeuphustler@gmail.com
              </a>{" "}
              with your transaction details. Such cases will be reviewed and resolved within 5–7 business days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>5. Non-Refundable in All Cases</h2>
            <p>The following are never eligible for refunds:</p>
            <ul className="list-disc pl-5 mt-3 space-y-1">
              <li>Event tickets cancelled at the buyer's request for any reason</li>
              <li>Platform or payment gateway convenience fees</li>
              <li>Membership fees once access has been activated</li>
              <li>Any purchase where the buyer did not attend but the event took place as scheduled</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>6. Refund Processing</h2>
            <p>
              Eligible refunds (as defined above) are processed within <strong>7–10 business days</strong> from
              the date of approval. Refunds are credited to the original payment method. Processing time may vary
              depending on your bank or payment provider and is beyond our control.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>7. Contact for Refund Queries</h2>
            <p>
              For refund-related queries or to report an erroneous charge, contact us at:{" "}
              <a href="mailto:tribeuphustler@gmail.com" className="underline" style={{ color: "#C4622D" }}>
                tribeuphustler@gmail.com
              </a>
            </p>
            <p className="mt-2">
              Please include your registered email address, transaction ID, and a brief description of the issue.
              We respond within 48 business hours.
            </p>
          </section>

        </div>
      </main>
      <Footer />
    </div>
  );
}
