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
          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>1. Event Tickets</h2>
            <p>
              Refund eligibility for event tickets is determined by the club organiser at the time of purchase.
              The refund policy for each event is displayed on the event page before payment.
            </p>
            <ul className="list-disc pl-5 mt-3 space-y-1">
              <li>If an event is cancelled by the organiser, a full refund will be issued within 5–7 business days.</li>
              <li>If an event is rescheduled, you may request a refund within 48 hours of the rescheduling notice.</li>
              <li>For member-initiated cancellations, refunds depend on the organiser's stated policy for that event.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>2. Club Membership Fees</h2>
            <p>
              Club membership fees are generally non-refundable once a membership has been activated.
              If you were charged in error or your join request was declined after payment, a full refund
              will be issued within 5–7 business days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>3. How to Request a Refund</h2>
            <p>To request a refund, contact us with the following details:</p>
            <ul className="list-disc pl-5 mt-3 space-y-1">
              <li>Your registered email address</li>
              <li>Transaction ID or order ID</li>
              <li>Reason for the refund request</li>
            </ul>
            <p className="mt-3">
              Email:{" "}
              <a href="mailto:support@tribeup.in" className="underline" style={{ color: "#C4622D" }}>
                support@tribeup.in
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>4. Refund Processing Time</h2>
            <p>
              Approved refunds are processed within 5–7 business days and credited to the original payment method.
              Processing time may vary depending on your bank or payment provider.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>5. Non-Refundable Items</h2>
            <p>The following are not eligible for refunds:</p>
            <ul className="list-disc pl-5 mt-3 space-y-1">
              <li>Platform convenience fees</li>
              <li>Membership fees for clubs where the member has already attended events</li>
              <li>Donations made through the platform</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>6. Contact</h2>
            <p>
              For refund-related queries, reach us at{" "}
              <a href="mailto:support@tribeup.in" className="underline" style={{ color: "#C4622D" }}>
                support@tribeup.in
              </a>{" "}
              or visit our{" "}
              <a href="/contact" className="underline" style={{ color: "#C4622D" }}>
                Contact page
              </a>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
