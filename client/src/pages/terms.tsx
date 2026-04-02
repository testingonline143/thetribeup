import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function Terms() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F5F0E8" }}>
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16 w-full">
        <h1 className="text-4xl font-display font-black mb-2" style={{ color: "#1A1410" }}>Terms and Conditions</h1>
        <p className="text-sm mb-10" style={{ color: "#9B8E84" }}>Last updated: April 2, 2026</p>

        <div className="space-y-8 text-sm leading-relaxed" style={{ color: "#4A3F35" }}>
          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>1. About TribeUp</h2>
            <p>
              TribeUp is a hobby club discovery and management platform operated by Padamati Kona Govardhan Reddy,
              based in Tirupati, Andhra Pradesh, India. By using TribeUp at www.tribeup.in, you agree to these terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>2. User Accounts</h2>
            <p>
              You must provide accurate information when creating an account. You are responsible for maintaining
              the confidentiality of your account credentials. You must be at least 13 years old to use TribeUp.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>3. Club Memberships and Events</h2>
            <p>
              Club organisers set their own membership fees, event ticket prices, and rules. TribeUp facilitates
              payments between members and organisers but is not responsible for the conduct of individual clubs or events.
              Attendance at events is at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>4. Payments</h2>
            <p>
              Payments on TribeUp are processed securely through Razorpay and Cashfree. By making a payment,
              you authorise TribeUp to charge the specified amount. All prices are in Indian Rupees (INR) and
              inclusive of applicable taxes unless stated otherwise.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>5. Prohibited Conduct</h2>
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Post false, misleading, or harmful content</li>
              <li>Harass, abuse, or threaten other users</li>
              <li>Attempt to gain unauthorised access to any part of the platform</li>
              <li>Use TribeUp for any unlawful purpose</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>6. Intellectual Property</h2>
            <p>
              All content on TribeUp — including the logo, design, and software — is the property of
              Padamati Kona Govardhan Reddy. You may not copy, reproduce, or distribute any part of TribeUp
              without written permission.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>7. Limitation of Liability</h2>
            <p>
              TribeUp is provided "as is" without warranties of any kind. We are not liable for any indirect,
              incidental, or consequential damages arising from your use of the platform.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>8. Changes to Terms</h2>
            <p>
              We may update these terms from time to time. Continued use of TribeUp after changes constitutes
              your acceptance of the updated terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3" style={{ color: "#1A1410" }}>9. Contact</h2>
            <p>
              For any questions regarding these terms, contact us at{" "}
              <a href="mailto:tribeuphustler@gmail.com" className="underline" style={{ color: "#C4622D" }}>
                tribeuphustler@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
