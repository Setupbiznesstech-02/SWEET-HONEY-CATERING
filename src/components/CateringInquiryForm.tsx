import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xnpdkznp';

export const CateringInquiryForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [eventType, setEventType] = useState('Wedding / Celebration');
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          brand: 'SWEET AND HONEY CATERING',
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          eventType,
          eventDate,
          guestCount: guestCount.trim(),
          message: message.trim(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        errors?: Array<{ message?: string }>;
      };

      if (!response.ok) {
        const detail = data.errors?.map((err) => err.message).filter(Boolean).join(', ');
        throw new Error(detail || 'Unable to submit your inquiry right now. Please try again.');
      }

      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setEventDate('');
      setGuestCount('');
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Network error while sending your inquiry. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-[#FFF8ED] text-[#171313] rounded-xl border border-[#D4AF37]/60 p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#650D1B] text-[#D4AF37] flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-serif text-2xl font-bold text-[#650D1B]">
          Inquiry Received
        </h3>
        <p className="text-sm text-[#171313]/80 leading-relaxed max-w-md mx-auto">
          Thank you for contacting <strong>SWEET AND HONEY CATERING</strong>. Our events and
          hospitality team will respond shortly with a bespoke menu proposal.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="px-5 py-2.5 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      action={FORMSPREE_ENDPOINT}
      method="POST"
      onSubmit={handleSubmit}
      className="bg-[#FFF8ED] text-[#171313] rounded-xl border border-[#D4AF37]/60 p-6 sm:p-8 space-y-4 shadow-sm"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#650D1B]">
          Event &amp; Contact Form
        </p>
        <h3 className="font-serif text-2xl font-bold text-[#171313]">
          Request Event Catering or Contact Us
        </h3>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-[#650D1B]/10 border border-[#650D1B]/30 text-xs font-medium text-[#650D1B]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <label htmlFor="inq-name" className="block text-xs font-semibold text-[#171313]/80">
            Full Name *
          </label>
          <input
            id="inq-name"
            name="name"
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="inq-phone" className="block text-xs font-semibold text-[#171313]/80">
            Phone Number *
          </label>
          <input
            id="inq-phone"
            name="phone"
            type="tel"
            required
            maxLength={40}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 800 000 0000"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="inq-email" className="block text-xs font-semibold text-[#171313]/80">
            Email Address *
          </label>
          <input
            id="inq-email"
            name="email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="inq-type" className="block text-xs font-semibold text-[#171313]/80">
            Occasion / Inquiry Type
          </label>
          <select
            id="inq-type"
            name="eventType"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          >
            <option value="Wedding / Celebration">Wedding / Celebration</option>
            <option value="Corporate & Boardroom">Corporate &amp; Boardroom</option>
            <option value="Birthday / Private Dinner">Birthday / Private Dinner</option>
            <option value="Custom Cake / Bulk Pastries">Custom Cake / Bulk Pastries</option>
            <option value="General Inquiry">General Inquiry</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="inq-date" className="block text-xs font-semibold text-[#171313]/80">
            Event Date (Optional)
          </label>
          <input
            id="inq-date"
            name="eventDate"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="inq-guests" className="block text-xs font-semibold text-[#171313]/80">
            Estimated Guests (Optional)
          </label>
          <input
            id="inq-guests"
            name="guestCount"
            type="text"
            maxLength={40}
            value={guestCount}
            onChange={(e) => setGuestCount(e.target.value)}
            placeholder="e.g. 50 guests"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="inq-message" className="block text-xs font-semibold text-[#171313]/80">
          Your Message / Catering Details *
        </label>
        <textarea
          id="inq-message"
          name="message"
          required
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about the dishes, quantities, cake design, or delivery details you have in mind..."
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/40 rounded-md transition-colors disabled:opacity-60 min-h-[46px]"
      >
        <Send className="w-4 h-4 text-[#D4AF37]" />
        <span>{submitting ? 'Sending Inquiry...' : 'Send Catering Inquiry'}</span>
      </button>
    </form>
  );
};
