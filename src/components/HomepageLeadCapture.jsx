import { useEffect, useState } from "react";
import "./HomepageLeadCapture.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const EMPTY_CALLBACK = {
  name: "",
  phone: "",
  email: "",
  budget: "",
};

async function submitHomepageInquiry(payload) {
  const response = await fetch(`${API_URL}/inquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "We could not submit your request. Please try again.");
  }

  return data;
}

function HomepageLeadCapture({ settings }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [alertEmail, setAlertEmail] = useState("");
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertError, setAlertError] = useState("");

  const [callback, setCallback] = useState(EMPTY_CALLBACK);
  const [callbackSubmitting, setCallbackSubmitting] = useState(false);
  const [callbackMessage, setCallbackMessage] = useState("");
  const [callbackError, setCallbackError] = useState("");

  const companyName = settings?.companyName || "Sharma Developers";
  const phone = settings?.contactPhone || "";
  const email = settings?.contactEmail || "";
  const address = settings?.address || "";

  useEffect(() => {
    if (!isDrawerOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsDrawerOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen]);

  const handleCallbackChange = (event) => {
    const { name, value } = event.target;
    setCallback((current) => ({ ...current, [name]: value }));
  };

  const handleCallbackSubmit = async (event) => {
    event.preventDefault();
    setCallbackSubmitting(true);
    setCallbackMessage("");
    setCallbackError("");

    try {
      const message = [
        "Request type: Homepage callback request",
        `Selected budget: ${callback.budget || "Not specified"}`,
        "Customer requested a call back from Sharma Developers.",
      ].join("\n");

      const data = await submitHomepageInquiry({
        name: callback.name.trim(),
        email: callback.email.trim(),
        phone: callback.phone.trim(),
        message,
        projectTitle: "Homepage callback request",
      });

      setCallbackMessage(
        data.message || "Thank you. Your callback request has been received."
      );
      setCallback(EMPTY_CALLBACK);
    } catch (error) {
      setCallbackError(error.message || "Unable to submit your callback request.");
    } finally {
      setCallbackSubmitting(false);
    }
  };

  const handleAlertSubmit = async (event) => {
    event.preventDefault();
    setAlertSubmitting(true);
    setAlertMessage("");
    setAlertError("");

    try {
      const data = await submitHomepageInquiry({
        name: "Property Alerts Subscriber",
        email: alertEmail.trim(),
        // The current enquiry endpoint expects a phone field. This is clearly
        // marked as not supplied rather than inventing a customer phone number.
        phone: "Not provided",
        message:
          "Request type: Property alerts subscription\nCustomer asked to receive property updates by email.",
        projectTitle: "Property alerts subscription",
      });

      setAlertMessage(
        data.message || "Thanks. Your property alert request has been received."
      );
      setAlertEmail("");
    } catch (error) {
      setAlertError(error.message || "Unable to submit your property alert request.");
    } finally {
      setAlertSubmitting(false);
    }
  };

  return (
    <>
      <section className="sd-lead-callback" aria-labelledby="sd-lead-callback-title">
        <div className="sd-lead-callback-inner">
          <p className="sd-lead-eyebrow">PERSONAL PROPERTY ASSISTANCE</p>
          <h2 id="sd-lead-callback-title">
            Find the right property for your next chapter.
          </h2>
          <p className="sd-lead-callback-copy">
            Share your details and preferred budget. Our team will get in touch
            to help you explore the available properties.
          </p>

          <div className="sd-lead-callback-label">REQUEST A CALL BACK</div>

          <form className="sd-lead-callback-form" onSubmit={handleCallbackSubmit}>
            <label>
              <span>FULL NAME *</span>
              <input
                type="text"
                name="name"
                placeholder="Your full name"
                value={callback.name}
                onChange={handleCallbackChange}
                minLength={2}
                maxLength={80}
                autoComplete="name"
                required
              />
            </label>

            <label>
              <span>MOBILE NO. *</span>
              <input
                type="tel"
                name="phone"
                placeholder="Your mobile number"
                value={callback.phone}
                onChange={handleCallbackChange}
                minLength={7}
                maxLength={20}
                autoComplete="tel"
                required
              />
            </label>

            <label>
              <span>EMAIL ID *</span>
              <input
                type="email"
                name="email"
                placeholder="Your email address"
                value={callback.email}
                onChange={handleCallbackChange}
                maxLength={120}
                autoComplete="email"
                required
              />
            </label>

            <label>
              <span>SELECT BUDGET</span>
              <select
                name="budget"
                value={callback.budget}
                onChange={handleCallbackChange}
              >
                <option value="">Choose your budget</option>
                <option value="Below ₹50 lakh">Below ₹50 lakh</option>
                <option value="₹50 lakh – ₹75 lakh">₹50 lakh – ₹75 lakh</option>
                <option value="₹75 lakh – ₹1 crore">₹75 lakh – ₹1 crore</option>
                <option value="₹1 crore – ₹2 crore">₹1 crore – ₹2 crore</option>
                <option value="Above ₹2 crore">Above ₹2 crore</option>
                <option value="Not decided yet">Not decided yet</option>
              </select>
            </label>

            <button type="submit" disabled={callbackSubmitting}>
              {callbackSubmitting ? "SENDING..." : "SUBMIT"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          {callbackMessage && (
            <p className="sd-lead-form-feedback is-success" role="status">
              {callbackMessage}
            </p>
          )}
          {callbackError && (
            <p className="sd-lead-form-feedback is-error" role="alert">
              {callbackError}
            </p>
          )}
        </div>
      </section>

      <button
        type="button"
        className="sd-lead-drawer-trigger"
        onClick={() => setIsDrawerOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={isDrawerOpen}
      >
        <span className="sd-lead-trigger-icon" aria-hidden="true">✦</span>
        <span>Get in touch</span>
      </button>

      {isDrawerOpen && (
        <div className="sd-lead-drawer-layer">
          <button
            className="sd-lead-drawer-backdrop"
            type="button"
            aria-label="Close contact panel"
            onClick={() => setIsDrawerOpen(false)}
          />

          <aside
            className="sd-lead-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sd-lead-drawer-title"
          >
            <button
              type="button"
              className="sd-lead-drawer-close"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Close contact panel"
            >
              ×
            </button>

            <div className="sd-lead-drawer-content">
              <p className="sd-lead-drawer-kicker">{companyName}</p>
              <h2 id="sd-lead-drawer-title">Get In Touch</h2>
              <div className="sd-lead-drawer-rule" />

              <div className="sd-lead-contact-list">
                {address && (
                  <div className="sd-lead-contact-row">
                    <span className="sd-lead-contact-icon" aria-hidden="true">⌖</span>
                    <p>{address}</p>
                  </div>
                )}

                {phone && (
                  <div className="sd-lead-contact-row">
                    <span className="sd-lead-contact-icon" aria-hidden="true">☎</span>
                    <a href={`tel:${phone}`}>{phone}</a>
                  </div>
                )}

                {email && (
                  <div className="sd-lead-contact-row">
                    <span className="sd-lead-contact-icon" aria-hidden="true">✉</span>
                    <a href={`mailto:${email}`}>{email}</a>
                  </div>
                )}

                {!address && !phone && !email && (
                  <p className="sd-lead-contact-empty">
                    Add your company address, phone and email in Admin Settings
                    to display them here.
                  </p>
                )}
              </div>

              <div className="sd-lead-alerts">
                <h3>Get Property Alerts</h3>
                <div className="sd-lead-drawer-rule" />
                <p>
                  Leave your email and our team can follow up with property
                  information and updates.
                </p>

                <form className="sd-lead-alert-form" onSubmit={handleAlertSubmit}>
                  <label className="sd-lead-sr-only" htmlFor="sd-lead-alert-email">
                    Your email address
                  </label>
                  <input
                    id="sd-lead-alert-email"
                    type="email"
                    placeholder="Your Email Address"
                    value={alertEmail}
                    onChange={(event) => setAlertEmail(event.target.value)}
                    maxLength={120}
                    required
                  />
                  <button type="submit" disabled={alertSubmitting} aria-label="Request property alerts">
                    {alertSubmitting ? "…" : "➤"}
                  </button>
                </form>

                {alertMessage && (
                  <p className="sd-lead-form-feedback is-success" role="status">
                    {alertMessage}
                  </p>
                )}
                {alertError && (
                  <p className="sd-lead-form-feedback is-error" role="alert">
                    {alertError}
                  </p>
                )}
              </div>

              <p className="sd-lead-drawer-note">
                Your details are shared with {companyName} so the team can
                respond to your request.
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export default HomepageLeadCapture;
