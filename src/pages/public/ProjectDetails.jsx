import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSettings, createSiteVisitRequest } from "../../services/api";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  message: "",
  enquiryType: "enquiry",
  preferredDate: "",
  preferredTimeSlot: "",
};

function getImageUrl(image) {
  if (typeof image === "string") return image;
  return image?.secure_url || image?.secureUrl || image?.url || image?.src || "";
}

function getProjectFromResponse(data) {
  return data?.project || data?.data?.project || data?.data || data;
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Price on request";
  }

  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return "Price on request";
  }

  return `₹${numericPrice.toLocaleString("en-IN")}`;
}

function formatOptionalValue(value) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function ProjectDetails() {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [settings, setSettings] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const loadProject = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Project not found.");
        }

        const projectData = getProjectFromResponse(data);
        if (!projectData || !projectData._id) {
          throw new Error("The requested property could not be found.");
        }

        if (isMounted) {
          setProject(projectData);
          setActiveImageIndex(0);
        }
      } catch (err) {
        if (err.name !== "AbortError" && isMounted) {
          setError(err.message || "Unable to load property details.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProject();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    const loadCompanySettings = async () => {
      try {
        const response = await getSettings();
        const companyData =
          response?.settings ||
          response?.data?.settings ||
          response?.data ||
          response;

        if (isMounted) setSettings(companyData || null);
      } catch (err) {
        // Property details remain available even if optional company settings fail.
        console.warn("Company contact details are unavailable:", err.message);
      }
    };

    loadCompanySettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const images = useMemo(() => {
    return (Array.isArray(project?.images) ? project.images : [])
      .map(getImageUrl)
      .filter(Boolean);
  }, [project]);

  const activeImage = images[activeImageIndex] || images[0] || "";
  const companyName = settings?.companyName || "Sharma Developers";
  const companyPhone = settings?.contactPhone || project?.contactPhone || "";
  const companyEmail = settings?.contactEmail || "";
  const whatsappNumber = companyPhone.replace(/\D/g, "");
  const todayInIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  const optionalSpecifications = useMemo(() => {
    if (!project) return [];

    const candidates = [
      ["Built-up area", project.builtUpArea || project.area || project.superBuiltUpArea],
      ["Bedrooms", project.bedrooms],
      ["Bathrooms", project.bathrooms],
      ["Floors", project.floors],
      ["Possession", project.possessionDate],
      ["RERA number", project.reraNumber],
    ];

    return candidates
      .map(([label, value]) => [label, formatOptionalValue(value)])
      .filter(([, value]) => value);
  }, [project]);

  const amenities = Array.isArray(project?.amenities)
    ? project.amenities.filter(Boolean)
    : [];

  const floorPlans = Array.isArray(project?.floorPlans)
    ? project.floorPlans
    : [];

  const brochureUrl =
    typeof project?.brochureUrl === "string"
      ? project.brochureUrl
      : project?.brochure?.url || "";

  const mapUrl =
    project?.googleMapsUrl ||
    project?.mapUrl ||
    (project?.location
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(project.location)}`
      : "");

  const mapEmbedUrl = project?.mapEmbedUrl ||
    (project?.location
      ? `https://www.google.com/maps?q=${encodeURIComponent(project.location)}&output=embed`
      : "");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!project) return;

    setSubmitting(true);
    setSuccess("");
    setSubmitError("");

    try {
      if (formData.enquiryType === "site-visit") {
        const data = await createSiteVisitRequest({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          projectId: project._id,
          preferredDate: formData.preferredDate,
          preferredTimeSlot: formData.preferredTimeSlot,
          message: formData.message.trim(),
        });

        setSuccess(
          data.message ||
          "Your site visit request has been received. Our team will contact you to confirm the appointment."
        );
      } else {
        const messageParts = [
          "Request type: General enquiry",
          `Message: ${formData.message.trim()}`,
        ];

        const response = await fetch(`${API_BASE_URL}/inquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            message: messageParts.join("\n"),
            projectId: project._id,
            projectTitle: project.title,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.message || "Unable to submit your enquiry.");
        }

        setSuccess(data.message || "Your enquiry has been submitted successfully.");
      }

      setFormData(EMPTY_FORM);
    } catch (err) {
      setSubmitError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const showPreviousImage = () => {
    if (images.length < 2) return;
    setActiveImageIndex((current) => (current - 1 + images.length) % images.length);
  };

  const showNextImage = () => {
    if (images.length < 2) return;
    setActiveImageIndex((current) => (current + 1) % images.length);
  };

  if (loading) {
    return (
      <main className="property-page-state">
        <div className="property-state-mark">SD</div>
        <p>Preparing property details...</p>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="property-page-state">
        <div className="property-state-mark">SD</div>
        <p className="property-kicker">SHARMA DEVELOPERS</p>
        <h1>Property not found</h1>
        <p>{error || "This property is not available."}</p>
        <Link to="/" className="property-button property-button-primary">
          Back to homepage
        </Link>
      </main>
    );
  }

  return (
    <div className="property-details-page">
      <header className="property-site-header">
        <Link to="/" className="property-brand" aria-label={`${companyName} home`}>
          <span className="property-brand-monogram">SD</span>
          <span className="property-brand-copy">
            <strong>{companyName}</strong>
            <small>BUILDING TRUST. CREATING LEGACIES.</small>
          </span>
        </Link>

        <nav className="property-header-actions" aria-label="Main navigation">
          <Link to="/#projects" className="property-header-link">Explore projects</Link>
          <Link to="/#contact" className="property-header-cta">Contact us <span>↗</span></Link>
        </nav>
      </header>

      <div className="property-content-shell">
        <nav className="property-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/#projects">Projects</Link>
          <span>/</span>
          <span aria-current="page">{project.title}</span>
        </nav>

        <section className="property-intro">
          <div>
            <p className="property-kicker">PROPERTY COLLECTION</p>
            <h1>{project.title}</h1>
            <p className="property-intro-location">
              <span aria-hidden="true">⌖</span> {project.location || "Location available on request"}
            </p>
          </div>
          <div className="property-intro-badges">
            {project.featured && <span className="property-featured-badge">★ Featured</span>}
            {project.propertyType && <span className="property-type-badge">{project.propertyType}</span>}
            {project.status && <span className="property-status-badge">{project.status}</span>}
          </div>
        </section>

        <section className="property-gallery-layout" aria-label="Property photos">
          <div className="property-main-photo">
            {activeImage ? (
              <img src={activeImage} alt={`${project.title} - selected property view`} />
            ) : (
              <div className="property-photo-placeholder">
                <span>SHARMA DEVELOPERS</span>
                <strong>Property photography coming soon</strong>
              </div>
            )}
            {images.length > 1 && (
              <div className="property-gallery-controls">
                <button type="button" onClick={showPreviousImage} aria-label="Previous image">‹</button>
                <span>{activeImageIndex + 1} / {images.length}</span>
                <button type="button" onClick={showNextImage} aria-label="Next image">›</button>
              </div>
            )}
            <span className="property-photo-caption">{project.title}</span>
          </div>

          <div className="property-side-photos">
            {images.slice(0, 2).map((image, index) => (
              <button
                type="button"
                className={`property-side-photo ${activeImageIndex === index ? "is-selected" : ""}`}
                key={`${image}-${index}`}
                onClick={() => setActiveImageIndex(index)}
                aria-label={`View property image ${index + 1}`}
              >
                <img src={image} alt={`${project.title} view ${index + 1}`} loading="lazy" />
              </button>
            ))}
            {images.length === 0 && (
              <div className="property-side-photo-placeholder">More project views</div>
            )}
            {images.length > 2 && (
              <button
                type="button"
                className="property-more-photos"
                onClick={() => setActiveImageIndex(2)}
              >
                View all {images.length} photos <span>→</span>
              </button>
            )}
          </div>
        </section>

        {images.length > 1 && (
          <div className="property-thumbnail-strip" aria-label="Choose property photo">
            {images.map((image, index) => (
              <button
                type="button"
                key={`${image}-thumbnail-${index}`}
                className={`property-thumbnail-button ${activeImageIndex === index ? "active" : ""}`}
                onClick={() => setActiveImageIndex(index)}
                aria-label={`Select image ${index + 1}`}
                aria-pressed={activeImageIndex === index}
              >
                <img src={image} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}

        <div className="property-detail-columns">
          <main className="property-detail-main">
            <section className="property-summary-card">
              <div className="property-summary-price">
                <span>PROPERTY PRICE</span>
                <strong>{formatPrice(project.price)}</strong>
              </div>
              <div className="property-summary-divider" />
              <div className="property-summary-location">
                <span>PROJECT LOCATION</span>
                <strong>{project.location || "Contact us for details"}</strong>
              </div>
              {project.status && (
                <div className="property-summary-status">
                  <span>STATUS</span>
                  <strong>{project.status}</strong>
                </div>
              )}
            </section>

            <section className="property-section-card">
              <p className="property-kicker">THE PROPERTY</p>
              <h2>Overview</h2>
              <p className="property-description-text">
                {project.description || "Contact our team to learn more about this property and its available details."}
              </p>
            </section>

            <section className="property-section-card">
              <p className="property-kicker">AT A GLANCE</p>
              <h2>Property details</h2>
              <div className="property-specification-grid">
                <div className="property-specification-item">
                  <span>Property type</span>
                  <strong>{project.propertyType || "Not specified"}</strong>
                </div>
                <div className="property-specification-item">
                  <span>Project status</span>
                  <strong>{project.status || "Not specified"}</strong>
                </div>
                <div className="property-specification-item">
                  <span>Location</span>
                  <strong>{project.location || "Contact us"}</strong>
                </div>
                {optionalSpecifications.map(([label, value]) => (
                  <div className="property-specification-item" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              {optionalSpecifications.length === 0 && (
                <p className="property-data-note">
                  Additional specifications can be displayed here when they are added to this project's details in the admin system.
                </p>
              )}
            </section>

            {amenities.length > 0 && (
              <section className="property-section-card">
                <p className="property-kicker">COMFORT & CONVENIENCE</p>
                <h2>Amenities</h2>
                <ul className="property-amenities-list">
                  {amenities.map((amenity, index) => (
                    <li key={`${amenity}-${index}`}><span>✓</span>{amenity}</li>
                  ))}
                </ul>
              </section>
            )}

            {floorPlans.length > 0 && (
              <section className="property-section-card">
                <p className="property-kicker">LAYOUTS</p>
                <h2>Floor plans</h2>
                <div className="property-floorplan-grid">
                  {floorPlans.map((plan, index) => {
                    const planImage = getImageUrl(plan?.image || plan?.url || plan);
                    const planTitle = plan?.title || plan?.name || `Floor plan ${index + 1}`;
                    return (
                      <a
                        className="property-floorplan-card"
                        href={plan?.fileUrl || plan?.url || planImage || undefined}
                        target="_blank"
                        rel="noreferrer"
                        key={`${planTitle}-${index}`}
                      >
                        {planImage && <img src={planImage} alt={planTitle} loading="lazy" />}
                        <strong>{planTitle}</strong>
                        <span>Open floor plan ↗</span>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {brochureUrl && (
              <section className="property-brochure-card">
                <div>
                  <p className="property-kicker">PROJECT INFORMATION</p>
                  <h2>Explore the project brochure</h2>
                  <p>View or download the available project information.</p>
                </div>
                <a href={brochureUrl} target="_blank" rel="noreferrer" className="property-button property-button-dark">
                  View brochure <span>↗</span>
                </a>
              </section>
            )}

            {project.location && (
              <section className="property-section-card property-location-card">
                <p className="property-kicker">FIND THE PROJECT</p>
                <h2>Location</h2>
                <p className="property-description-text">{project.location}</p>
                {mapEmbedUrl && (
                  <div className="property-map-frame">
                    <iframe
                      title={`Map showing ${project.title}`}
                      src={mapEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                )}
                {mapUrl && (
                  <a href={mapUrl} target="_blank" rel="noreferrer" className="property-map-link">
                    Open location in Google Maps ↗
                  </a>
                )}
                <p className="property-data-note">
                  Map results use the location saved for this project. Please confirm the exact site pin with our team before travelling.
                </p>
              </section>
            )}
          </main>

          <aside className="property-enquiry-column">
            <section className="property-enquiry-card" id="property-enquiry">
              <p className="property-kicker">LET'S CONNECT</p>
              <h2>Make this property yours.</h2>
              <p className="property-enquiry-intro">
                Share your details and our team will get in touch about {project.title}.
              </p>

              {success && <div className="property-form-success" role="status">{success}</div>}
              {submitError && <div className="property-form-error" role="alert">{submitError}</div>}

              <form className="property-enquiry-form" onSubmit={handleSubmit}>
                <label htmlFor="property-enquiry-type">How can we help?</label>
                <select
                  id="property-enquiry-type"
                  name="enquiryType"
                  value={formData.enquiryType}
                  onChange={handleChange}
                >
                  <option value="enquiry">General enquiry</option>
                  <option value="site-visit">Schedule a site visit</option>
                </select>

                {formData.enquiryType === "site-visit" && (
                  <>
                    <label htmlFor="preferredDate">Preferred visit date</label>
                    <input
                      id="preferredDate"
                      type="date"
                      name="preferredDate"
                      min={todayInIndia}
                      value={formData.preferredDate}
                      onChange={handleChange}
                      required
                    />
                    <label htmlFor="preferredTimeSlot">Preferred time slot</label>
                    <select
                      id="preferredTimeSlot"
                      name="preferredTimeSlot"
                      value={formData.preferredTimeSlot}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Choose a preferred time</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="02:00 PM">02:00 PM</option>
                      <option value="03:00 PM">03:00 PM</option>
                      <option value="04:00 PM">04:00 PM</option>
                    </select>
                    <p className="property-date-note">This is your preferred slot. Our team will contact you to confirm availability.</p>
                  </>
                )}

                <label htmlFor="property-name">Full name</label>
                <input
                  id="property-name"
                  type="text"
                  name="name"
                  placeholder="Your full name"
                  value={formData.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  required
                />

                <label htmlFor="property-email">Email address</label>
                <input
                  id="property-email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength={120}
                  autoComplete="email"
                  required
                />

                <label htmlFor="property-phone">Phone number</label>
                <input
                  id="property-phone"
                  type="tel"
                  name="phone"
                  placeholder="Your contact number"
                  value={formData.phone}
                  onChange={handleChange}
                  maxLength={20}
                  autoComplete="tel"
                  required
                />

                <label htmlFor="property-message">Message</label>
                <textarea
                  id="property-message"
                  name="message"
                  placeholder="Tell us what you would like to know..."
                  value={formData.message}
                  onChange={handleChange}
                  minLength={formData.enquiryType === "site-visit" ? 0 : 5}
                  maxLength={1000}
                  rows={4}
                  required={formData.enquiryType !== "site-visit"}
                />

                <button type="submit" className="property-enquiry-submit" disabled={submitting}>
                  {submitting
                    ? "Submitting request..."
                    : formData.enquiryType === "site-visit"
                      ? "Request a site visit"
                      : "Send enquiry"}
                  <span>→</span>
                </button>
              </form>

              <p className="property-privacy-note">Your details will be used by our team to respond to this request.</p>

              {whatsappNumber && (
                <a
                  className="property-whatsapp-link"
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${project.title}. Please share more details.`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span aria-hidden="true">◉</span> Chat with us on WhatsApp
                </a>
              )}
              {companyEmail && (
                <a className="property-email-link" href={`mailto:${companyEmail}`}>
                  {companyEmail}
                </a>
              )}
            </section>
          </aside>
        </div>
      </div>

      <footer className="property-site-footer">
        <div>
          <strong>{companyName}</strong>
          <span>Building trust. Creating legacies.</span>
        </div>
        <p>© {new Date().getFullYear()} {companyName}. All rights reserved.</p>
        <Link to="/">Back to homepage ↑</Link>
      </footer>
    </div>
  );
}

export default ProjectDetails;
