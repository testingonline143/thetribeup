import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Mail, MapPin, Clock, Phone } from "lucide-react";

export default function Contact() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F5F0E8" }}>
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16 w-full">
        <h1 className="text-4xl font-display font-black mb-2" style={{ color: "#1A1410" }}>Contact Us</h1>
        <p className="text-base mb-10" style={{ color: "#6B5E52" }}>
          Have a question, feedback, or need help? We're here for you.
        </p>

        <div className="space-y-6">
          <div className="rounded-2xl p-6" style={{ background: "#FDFAF5", border: "1px solid rgba(26,20,16,0.1)" }}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#F0E8E0" }}>
                <Mail className="w-5 h-5" style={{ color: "#C4622D" }} />
              </div>
              <div>
                <h2 className="font-semibold text-base mb-1" style={{ color: "#1A1410" }}>Email</h2>
                <a
                  href="mailto:tribeuphustler@gmail.com"
                  className="text-sm hover:underline"
                  style={{ color: "#C4622D" }}
                >
                  tribeuphustler@gmail.com
                </a>
                <p className="text-xs mt-1" style={{ color: "#9B8E84" }}>For general inquiries, support, and feedback</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "#FDFAF5", border: "1px solid rgba(26,20,16,0.1)" }}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#F0E8E0" }}>
                <MapPin className="w-5 h-5" style={{ color: "#C4622D" }} />
              </div>
              <div>
                <h2 className="font-semibold text-base mb-1" style={{ color: "#1A1410" }}>Business Address</h2>
                <p className="text-sm" style={{ color: "#6B5E52" }}>
                  Padamati Kona Govardhan Reddy<br />
                  13660035 7A3RD RD PK, Layoutmallaiah Gunta,<br />
                  Tirupati Mallaiah Gunta Katta,<br />
                  Chittoor, Andhra Pradesh - 517501
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "#FDFAF5", border: "1px solid rgba(26,20,16,0.1)" }}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#F0E8E0" }}>
                <Phone className="w-5 h-5" style={{ color: "#C4622D" }} />
              </div>
              <div>
                <h2 className="font-semibold text-base mb-1" style={{ color: "#1A1410" }}>Phone</h2>
                <a
                  href="tel:+918885718844"
                  className="text-sm hover:underline"
                  style={{ color: "#C4622D" }}
                >
                  +91 88857 18844
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "#FDFAF5", border: "1px solid rgba(26,20,16,0.1)" }}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "#F0E8E0" }}>
                <Clock className="w-5 h-5" style={{ color: "#C4622D" }} />
              </div>
              <div>
                <h2 className="font-semibold text-base mb-1" style={{ color: "#1A1410" }}>Response Time</h2>
                <p className="text-sm" style={{ color: "#6B5E52" }}>
                  We typically respond within 24–48 hours on business days.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
