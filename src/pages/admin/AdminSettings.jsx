import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSettings, updateSettings } from "../../services/api";
import "./AdminSettings.css";

const initialSettings = {
  companyName: "Sharma Developers",
  contactEmail: "",
  contactPhone: "",
  address: "",
  website: "",
  description: "",
  activeDesign: "design1",
};

const websiteDesigns = [
  {
    id: "design1",
    number: "01",
    name: "Classic Signature",
    description: "Your current Sharma Developers website.",
    label: "Current website",
    artworkTitle: "SHARMA",
    artworkSub: "DEVELOPERS",
    artworkCaption: "Thoughtfully designed spaces",
  },
  {
    id: "design2",
    number: "02",
    name: "Luxury Premium",
    description: "A bold black-and-gold luxury experience.",
    label: "Luxury concept",
    artworkTitle: "THE ART OF",
    artworkSub: "LIVING",
    artworkCaption: "Exceptional homes. Timeless living.",
  },
  {
    id: "design3",
    number: "03",
    name: "Modern Minimal",
    description: "A clean, light and contemporary experience.",
    label: "Modern concept",
    artworkTitle: "FIND YOUR",
    artworkSub: "SPACE",
    artworkCaption: "A better way to find home",
  },
];

function DesignArtwork({ design }) {
  return (
    <div
      className={`sd-design-art sd-design-art--${design.id}`}
      aria-hidden="true"
    >
      <div className="sd-design-art__nav">
        <span className="sd-design-art__mark">SD</span>
        <span className="sd-design-art__nav-lines">
          <i />
          <i />
          <i />
        </span>
      </div>

      <div className="sd-design-art__copy">
        <span>{design.artworkTitle}</span>
        <strong>{design.artworkSub}</strong>
        <small>{design.artworkCaption}</small>
      </div>

      <div className="sd-design-art__architecture">
        <span className="sd-building sd-building--one" />
        <span className="sd-building sd-building--two" />
        <span className="sd-building sd-building--three" />
        <span className="sd-design-art__sun" />
      </div>

      <span className="sd-design-art__index">{design.number}</span>
    </div>
  );
}

function AdminSettings() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        navigate("/admin");
        return;
      }

      try {
        const settings = await getSettings();

        if (isMounted) {
          setForm({
            ...initialSettings,
            ...settings,
            activeDesign: settings?.activeDesign || "design1",
          });
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load company settings.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const handleDesignChange = (designId) => {
    setForm((previous) => ({
      ...previous,
      activeDesign: designId,
    }));
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const updatedSettings = await updateSettings(form);

      setForm({
        ...initialSettings,
        ...updatedSettings,
        activeDesign: updatedSettings?.activeDesign || form.activeDesign,
      });

      setMessage("Your settings have been saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const selectedDesign =
    websiteDesigns.find((design) => design.id === form.activeDesign) ||
    websiteDesigns[0];

  if (loading) {
    return (
      <div className="sd-settings-loading">
        <span className="sd-settings-spinner" />
        <p>Loading your settings...</p>
      </div>
    );
  }

  return (
    <div className="sd-settings-page">
      <div className="sd-settings-shell">
        <header className="sd-settings-header">
          <div className="sd-settings-heading">
            <div className="sd-settings-eyebrow">
              <span className="sd-settings-eyebrow-dot" />
              SHARMA DEVELOPERS <span>/</span> CONFIGURATION
            </div>
            <h1>Settings &amp; appearance</h1>
            <p>
              Manage your company profile and choose the experience your
              visitors see.
            </p>
          </div>

          <div className="sd-settings-header-actions">
            <Link to="/" className="sd-settings-visit-link">
              <span aria-hidden="true">↗</span>
              View website
            </Link>
            <Link
              to="/admin/dashboard"
              className="sd-settings-back-link"
            >
              ← Dashboard
            </Link>
          </div>
        </header>

        {(error || message) && (
          <div
            className={`sd-settings-alert ${error ? "sd-settings-alert--error" : "sd-settings-alert--success"
              }`}
            role={error ? "alert" : "status"}
          >
            <span className="sd-settings-alert-icon">
              {error ? "!" : "✓"}
            </span>
            <span>{error || message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="sd-settings-form">
          <section className="sd-settings-panel sd-settings-appearance">
            <div className="sd-settings-section-heading">
              <div className="sd-settings-section-icon" aria-hidden="true">
                ◈
              </div>
              <div>
                <div className="sd-settings-overline">PUBLIC WEBSITE</div>
                <h2>Website appearance</h2>
                <p>
                  Select a design. Your projects, images and enquiries stay
                  connected to the same backend.
                </p>
              </div>
            </div>

            <div className="sd-design-grid" role="radiogroup" aria-label="Website design">
              {websiteDesigns.map((design) => {
                const isSelected = form.activeDesign === design.id;

                return (
                  <button
                    type="button"
                    key={design.id}
                    role="radio"
                    aria-checked={isSelected}
                    className={`sd-design-card ${isSelected ? "sd-design-card--selected" : ""
                      }`}
                    onClick={() => handleDesignChange(design.id)}
                  >
                    <div className="sd-design-card__preview-wrap">
                      <DesignArtwork design={design} />
                      {isSelected && (
                        <span className="sd-design-card__selected-badge">
                          <span>✓</span> Selected
                        </span>
                      )}
                    </div>

                    <div className="sd-design-card__details">
                      <div className="sd-design-card__title-row">
                        <span className="sd-design-card__number">
                          DESIGN {design.number}
                        </span>
                        <span
                          className={`sd-design-card__radio ${isSelected ? "is-selected" : ""
                            }`}
                          aria-hidden="true"
                        >
                          {isSelected ? "✓" : ""}
                        </span>
                      </div>
                      <h3>{design.name}</h3>
                      <p>{design.description}</p>
                      <span className="sd-design-card__label">
                        {design.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="sd-settings-selection-note">
              <span className="sd-settings-selection-note__icon">✓</span>
              <span>
                <strong>{selectedDesign.name}</strong> is selected.
                Save your settings to apply this choice to the website.
              </span>
            </div>
          </section>

          <section className="sd-settings-panel">
            <div className="sd-settings-section-heading">
              <div className="sd-settings-section-icon" aria-hidden="true">
                ◉
              </div>
              <div>
                <div className="sd-settings-overline">BUSINESS DETAILS</div>
                <h2>Company information</h2>
                <p>
                  Keep your contact details and company profile up to date.
                </p>
              </div>
            </div>

            <div className="sd-settings-fields">
              <div className="sd-settings-field">
                <label htmlFor="companyName">
                  Company name <span className="sd-required">*</span>
                </label>
                <input
                  id="companyName"
                  type="text"
                  name="companyName"
                  value={form.companyName}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Enter company name"
                  required
                />
              </div>

              <div className="sd-settings-field">
                <label htmlFor="contactEmail">Contact email</label>
                <input
                  id="contactEmail"
                  type="email"
                  name="contactEmail"
                  placeholder="name@company.com"
                  value={form.contactEmail}
                  onChange={handleChange}
                />
              </div>

              <div className="sd-settings-field">
                <label htmlFor="contactPhone">Phone number</label>
                <input
                  id="contactPhone"
                  type="tel"
                  name="contactPhone"
                  placeholder="+91 00000 00000"
                  value={form.contactPhone}
                  onChange={handleChange}
                />
              </div>

              <div className="sd-settings-field">
                <label htmlFor="website">Website URL</label>
                <input
                  id="website"
                  type="url"
                  name="website"
                  placeholder="https://yourwebsite.com"
                  value={form.website}
                  onChange={handleChange}
                />
              </div>

              <div className="sd-settings-field sd-settings-field--full">
                <label htmlFor="address">Company address</label>
                <textarea
                  id="address"
                  name="address"
                  placeholder="Enter your registered or office address"
                  value={form.address}
                  onChange={handleChange}
                  rows={3}
                />
              </div>

              <div className="sd-settings-field sd-settings-field--full">
                <div className="sd-settings-label-row">
                  <label htmlFor="description">Company description</label>
                  <span className="sd-settings-character-count">
                    {form.description.length}/1000
                  </span>
                </div>
                <textarea
                  id="description"
                  name="description"
                  placeholder="Write a short introduction to Sharma Developers..."
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                  maxLength={1000}
                />
                <small>
                  This description may be displayed in public-facing website
                  sections that use your company settings.
                </small>
              </div>
            </div>
          </section>

          <div className="sd-settings-savebar">
            <div className="sd-settings-savebar-copy">
              <strong>Ready to save your changes?</strong>
              <span>
                Your selected website design is <b>{selectedDesign.name}</b>.
              </span>
            </div>
            <button
              type="submit"
              className="sd-settings-save-button"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="sd-settings-button-spinner" />
                  Saving changes...
                </>
              ) : (
                <>
                  Save changes <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>
        </form>

        <footer className="sd-settings-footer">
          <span>SHARMA DEVELOPERS</span>
          <span>Website administration</span>
        </footer>
      </div>
    </div>
  );
}

export default AdminSettings;
