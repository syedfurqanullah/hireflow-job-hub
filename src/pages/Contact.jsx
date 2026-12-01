
import { useState } from "react";
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  Send,
} from "lucide-react";
import { Link } from "react-router-dom";

// Contact information
const CONTACT_EMAIL = "syedfurqanullahh@gmail.com";
const LINKEDIN_URL = "https://www.linkedin.com/in/syed-furqan-ullah/";
const LOCATION = "Karachi, Pakistan";

// Reusable form styles
const INPUT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100";

const LABEL_CLASS =
  "mb-2 block text-sm font-semibold text-slate-700";

// Default form values
const INITIAL_FORM_DATA = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

// Contact page hero section
const ContactHero = () => {
  return (
    <section className="bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
            Get In Touch
          </p>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            We&apos;d Love to Hear From You
          </h1>

          <p className="mt-5 text-lg leading-8 text-slate-300">
            Have a question, suggestion, or need help? Send us a message and
            our team will get back to you.
          </p>
        </div>
      </div>
    </section>
  );
};

// Individual contact information item
const ContactInfoItem = ({ icon: Icon, label, children }) => {
  return (
    <div className="flex gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <Icon size={20} className="text-blue-400" />
      </div>

      <div className="min-w-0">
        <p className="text-sm text-slate-400">{label}</p>
        {children}
      </div>
    </div>
  );
};

// Contact information sidebar
const ContactInformation = () => {
  return (
    <aside className="h-fit rounded-3xl bg-slate-900 p-7 text-white sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
        Contact Information
      </p>

      <h2 className="mt-3 text-2xl font-bold">
        Let&apos;s start a conversation
      </h2>

      <p className="mt-4 leading-7 text-slate-300">
        Whether you are a job seeker or an employer, we are here to help you
        get the most out of HireFlow.
      </p>

      <div className="mt-8 space-y-6">
        <ContactInfoItem icon={Mail} label="Email">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-1 block break-all font-medium text-white transition hover:text-blue-400"
          >
            {CONTACT_EMAIL}
          </a>
        </ContactInfoItem>

        <ContactInfoItem icon={() => (
          <span className="text-base font-bold" aria-hidden="true">
            in
          </span>
        )} label="LinkedIn">
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block font-medium text-white transition hover:text-blue-400"
          >
            Syed Furqan Ullah
          </a>
        </ContactInfoItem>

        <ContactInfoItem icon={MapPin} label="Location">
          <p className="mt-1 font-medium text-white">{LOCATION}</p>
        </ContactInfoItem>
      </div>

      <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="flex gap-3">
          <MessageSquare
            size={20}
            className="mt-0.5 shrink-0 text-blue-400"
          />

          <div>
            <h3 className="font-semibold text-white">Quick Response</h3>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              Our team aims to respond to messages as quickly as possible.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

// Reusable form input
const FormInput = ({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
}) => {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>

      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required
        className={INPUT_CLASS}
      />
    </div>
  );
};

// Message textarea
const MessageField = ({ value, onChange }) => {
  return (
    <div>
      <label htmlFor="message" className={LABEL_CLASS}>
        Message
      </label>

      <textarea
        id="message"
        name="message"
        value={value}
        onChange={onChange}
        placeholder="Write your message..."
        rows={7}
        required
        className={`${INPUT_CLASS} resize-none`}
      />
    </div>
  );
};

// Form submission confirmation
const SubmissionMessage = () => {
  return (
    <div className="mt-6 flex gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
      <CheckCircle2 className="mt-0.5 shrink-0" size={20} />

      <div>
        <p className="font-semibold">Your email draft is ready.</p>

        <p className="mt-1 text-sm">
          Your default email app should open with your message details.
          Review and send the email to contact HireFlow.
        </p>
      </div>
    </div>
  );
};

// Contact message form
const ContactForm = () => {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitted, setSubmitted] = useState(false);

  // Update the corresponding form field.
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setSubmitted(false);
  };

  // Prepare an email draft using the user's default email application.
  const handleSubmit = (event) => {
    event.preventDefault();

    const subject =
      formData.subject.trim() || "HireFlow contact request";

    const body = [
      `Name: ${formData.name.trim()}`,
      `Email: ${formData.email.trim()}`,
      "",
      formData.message.trim(),
    ].join("\n");

    const mailtoLink =
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoLink;

    setSubmitted(true);
    setFormData(INITIAL_FORM_DATA);
  };

  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8 lg:p-10">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
          Send a Message
        </p>

        <h2 className="mt-2 text-3xl font-bold text-slate-900">
          How can we help?
        </h2>

        <p className="mt-3 text-slate-600">
          Fill out the form below and we&apos;ll get back to you.
        </p>
      </div>

      {submitted && <SubmissionMessage />}

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <FormInput
            id="name"
            label="Full Name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your name"
          />

          <FormInput
            id="email"
            label="Email Address"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
          />
        </div>

        <FormInput
          id="subject"
          label="Subject"
          value={formData.subject}
          onChange={handleChange}
          placeholder="How can we help?"
        />

        <MessageField
          value={formData.message}
          onChange={handleChange}
        />

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 sm:w-auto"
        >
          <Send size={18} />
          Send Message
        </button>

        <p className="text-sm text-slate-500">
          This opens your default email app so you can review and send
          the message.
        </p>
      </form>
    </div>
  );
};

// Bottom call-to-action section
const ContactCTA = () => {
  return (
    <section className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-slate-900">
          Looking for your next opportunity?
        </h2>

        <p className="mx-auto mt-3 max-w-2xl text-slate-600">
          Explore the latest jobs and find an opportunity that matches your
          career goals.
        </p>

        <Link
          to="/jobs"
          className="mt-7 inline-flex rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-800"
        >
          Explore Jobs
        </Link>
      </div>
    </section>
  );
};

// Main contact page
const Contact = () => {
  return (
    <main className="bg-slate-50">
      <ContactHero />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <ContactInformation />

          <ContactForm />
        </div>
      </section>

      <ContactCTA />
    </main>
  );
};

export default Contact;
