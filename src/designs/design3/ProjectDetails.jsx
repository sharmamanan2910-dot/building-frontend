import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSettings, createSiteVisitRequest } from "../../services/api";
import "./Design3ProjectDetails.css";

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
  if (price === null || price === undefined || price === "") return "Price on request";
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) return "Price on request";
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

        if (!response.ok) throw new Error(data.message || "Project not found.");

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
          response?.settings || response?.data?.settings || response?.data || response;
        if (isMounted) setSettings(companyData || null);
      } catch (err) {
        console.warn("Company contact details are unavailable:", err.message);
      }
    };

    loadCompanySettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const images = useMemo(
    () => (Array.isArray(project?.images) ? project.images : []).map(getImageUrl).filter(Boolean),
    [project]
  );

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

  const activeImage = images[activeImageIndex] || images[0] || "";
  const companyName = settings?.companyName || "Sharma Developers";
  const companyPhone = settings?.contactPhone || project?.contactPhone || "";
  const companyEmail = settings?.contactEmail || "";
  const whatsappNumber = companyPhone.replace(/\D/g, "");
  const todayInIndia = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const amenities = Array.isArray(project?.amenities) ? project.amenities.filter(Boolean) : [];
  const floorPlans = Array.isArray(project?.floorPlans) ? project.floorPlans : [];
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
  const mapEmbedUrl =
    project?.mapEmbedUrl ||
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
        if (!response.ok) throw new Error(data.message || "Unable to submit your enquiry.");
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
      <main className="lux-detail-state">
        <span className="lux-detail-state-mark">SD</span>
        <p>Preparing your property experience…</p>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="lux-detail-state">
        <span className="lux-detail-state-mark">SD</span>
        <p className="lux-detail-kicker">SHARMA DEVELOPERS</p>
        <h1>Property not found</h1>
        <p>{error || "This property is not available."}</p>
        <Link to="/" className="lux-detail-button lux-detail-button-dark">Return to collection</Link>
      </main>
    );
  }

  return (
    <div className="lux-detail-page">
      <div className="lux-detail-topbar">
        <span>Distinctive spaces. Thoughtfully developed.</span>
        <div>
          {companyPhone && <a href={`tel:${companyPhone}`}>{companyPhone}</a>}
          {companyEmail && <a href={`mailto:${companyEmail}`}>{companyEmail}</a>}
        </div>
      </div>

      <header className="lux-detail-header">
        <Link to="/" className="lux-detail-brand" aria-label={`${companyName} home`}>
          <span className="lux-detail-monogram">SD</span>
          <span><strong>{companyName}</strong><small>REAL ESTATE · DEVELOPMENTS</small></span>
        </Link>
        <nav aria-label="Property navigation">
          <Link to="/#lux-projects">The collection</Link>
          <Link to="/#lux-story">Our philosophy</Link>
          <Link to="/#lux-contact">Contact</Link>
        </nav>
        <a className="lux-detail-header-cta" href="#lux-enquiry">Enquire about this property <span>↗</span></a>
      </header>

      <main className="lux-detail-shell">
        <nav className="lux-detail-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span><Link to="/#lux-projects">The collection</Link><span>/</span><span>{project.title}</span>
        </nav>

        <section className="lux-detail-intro">
          <div>
            <p className="lux-detail-kicker">THE SHARMA DEVELOPERS COLLECTION</p>
            <h1>{project.title}</h1>
            <p className="lux-detail-location">⌖ <span>{project.location || "Location available on request"}</span></p>
          </div>
          <div className="lux-detail-badges">
            {project.featured && <span className="lux-detail-badge lux-detail-badge-gold">Signature property</span>}
            {project.propertyType && <span className="lux-detail-badge">{project.propertyType}</span>}
            {project.status && <span className="lux-detail-badge">{project.status}</span>}
          </div>
        </section>

        <section className="lux-detail-gallery" aria-label="Property photography">
          <div className="lux-detail-gallery-main">
            {activeImage ? (
              <img src={activeImage} alt={`${project.title} property view`} />
            ) : (
              <div className="lux-detail-image-placeholder"><span>SHARMA DEVELOPERS</span><strong>Property photography coming soon</strong></div>
            )}
            <span className="lux-detail-gallery-caption">{project.title}</span>
            {images.length > 1 && (
              <div className="lux-detail-gallery-controls">
                <button type="button" onClick={showPreviousImage} aria-label="Previous image">‹</button>
                <span>{activeImageIndex + 1} / {images.length}</span>
                <button type="button" onClick={showNextImage} aria-label="Next image">›</button>
              </div>
            )}
          </div>
          <div className="lux-detail-gallery-side">
            {images.slice(0, 2).map((image, index) => (
              <button
                type="button"
                className={activeImageIndex === index ? "is-active" : ""}
                key={`${image}-${index}`}
                onClick={() => setActiveImageIndex(index)}
                aria-label={`View property image ${index + 1}`}
              >
                <img src={image} alt={`${project.title} view ${index + 1}`} loading="lazy" />
              </button>
            ))}
            {images.length <= 1 && <div className="lux-detail-gallery-side-note">A closer look at the details</div>}
            {images.length > 2 && (
              <button type="button" className="lux-detail-gallery-all" onClick={() => setActiveImageIndex(2)}>
                View all {images.length} photographs <span>↗</span>
              </button>
            )}
          </div>
        </section>

        {images.length > 1 && (
          <div className="lux-detail-thumbnails" aria-label="Choose property photograph">
            {images.map((image, index) => (
              <button
                type="button"
                key={`${image}-thumb-${index}`}
                className={activeImageIndex === index ? "is-active" : ""}
                onClick={() => setActiveImageIndex(index)}
                aria-label={`Select image ${index + 1}`}
                aria-pressed={activeImageIndex === index}
              >
                <img src={image} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}

        <section className="lux-detail-quickfacts" aria-label="Property summary">
          <div><span>INDICATIVE PRICE</span><strong>{formatPrice(project.price)}</strong></div>
          <div><span>PROPERTY TYPE</span><strong>{project.propertyType || "Not specified"}</strong></div>
          <div><span>PROJECT STATUS</span><strong>{project.status || "Enquire for details"}</strong></div>
          <div><span>LOCATION</span><strong>{project.location || "Available on enquiry"}</strong></div>
        </section>

        <div className="lux-detail-columns">
          <div className="lux-detail-main-content">
            <section className="lux-detail-section lux-detail-overview">
              <p className="lux-detail-kicker">A SENSE OF PLACE</p>
              <h2>Discover <em>{project.title}</em></h2>
              <p>{project.description || "Contact our team to learn more about this property and its available details."}</p>
            </section>

            <section className="lux-detail-section">
              <p className="lux-detail-kicker">THE DETAILS</p>
              <h2>Property <em>specifications</em></h2>
              <div className="lux-detail-spec-grid">
                <div><span>Property type</span><strong>{project.propertyType || "Not specified"}</strong></div>
                <div><span>Project status</span><strong>{project.status || "Not specified"}</strong></div>
                <div><span>Location</span><strong>{project.location || "Contact our team"}</strong></div>
                {optionalSpecifications.map(([label, value]) => (
                  <div key={label}><span>{label}</span><strong>{value}</strong></div>
                ))}
              </div>
              {optionalSpecifications.length === 0 && (
                <p className="lux-detail-note">Additional specifications will appear here when they are added to this project's details.</p>
              )}
            </section>

            {amenities.length > 0 && (
              <section className="lux-detail-section">
                <p className="lux-detail-kicker">COMFORT & CONVENIENCE</p>
                <h2>Considered <em>amenities</em></h2>
                <ul className="lux-detail-amenities">
                  {amenities.map((amenity, index) => <li key={`${amenity}-${index}`}><span>✦</span>{amenity}</li>)}
                </ul>
              </section>
            )}

            {floorPlans.length > 0 && (
              <section className="lux-detail-section">
                <p className="lux-detail-kicker">LAYOUT & DESIGN</p>
                <h2>Floor <em>plans</em></h2>
                <div className="lux-detail-floorplans">
                  {floorPlans.map((plan, index) => {
                    const planImage = getImageUrl(plan?.image || plan?.url || plan);
                    const planTitle = plan?.title || plan?.name || `Floor plan ${index + 1}`;
                    const planHref = plan?.fileUrl || plan?.url || planImage;
                    return (
                      <a className="lux-detail-floorplan" href={planHref || undefined} target="_blank" rel="noreferrer" key={`${planTitle}-${index}`}>
                        {planImage ? <img src={planImage} alt={planTitle} loading="lazy" /> : <div className="lux-detail-floorplan-placeholder">SD</div>}
                        <span><strong>{planTitle}</strong><small>Open floor plan ↗</small></span>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {brochureUrl && (
              <section className="lux-detail-brochure">
                <div><p className="lux-detail-kicker">PROJECT INFORMATION</p><h2>The story, in <em>detail.</em></h2><p>Explore the available project brochure for further information.</p></div>
                <a href={brochureUrl} target="_blank" rel="noreferrer" className="lux-detail-button lux-detail-button-gold">View brochure <span>↗</span></a>
              </section>
            )}

            {project.location && (
              <section className="lux-detail-section lux-detail-location-section">
                <p className="lux-detail-kicker">THE NEIGHBOURHOOD</p>
                <h2>Find your <em>way here.</em></h2>
                <p className="lux-detail-map-address">{project.location}</p>
                {mapEmbedUrl && (
                  <div className="lux-detail-map-frame">
                    <iframe
                      title={`Map showing ${project.title}`}
                      src={mapEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                )}
                {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer" className="lux-detail-map-link">Open location in Google Maps ↗</a>}
                <p className="lux-detail-note">Map results use the location saved for this project. Please confirm the exact site pin with our team before travelling.</p>
              </section>
            )}
          </div>

          <aside className="lux-detail-aside">
            <section className="lux-detail-enquiry" id="lux-enquiry">
              <p className="lux-detail-kicker">A PERSONAL INTRODUCTION</p>
              <h2>Let's begin a <em>conversation.</em></h2>
              <p className="lux-detail-enquiry-copy">Share a few details and our team will be in touch about {project.title}.</p>

              {success && <div className="lux-detail-form-success" role="status">{success}</div>}
              {submitError && <div className="lux-detail-form-error" role="alert">{submitError}</div>}

              <form onSubmit={handleSubmit}>
                <label htmlFor="lux-enquiry-type">I would like to</label>
                <select id="lux-enquiry-type" name="enquiryType" value={formData.enquiryType} onChange={handleChange}>
                  <option value="enquiry">Make a general enquiry</option>
                  <option value="site-visit">Request a private site visit</option>
                </select>

                {formData.enquiryType === "site-visit" && (
                  <>
                    <label htmlFor="lux-preferred-date">Preferred visit date</label>
                    <input id="lux-preferred-date" type="date" name="preferredDate" min={todayInIndia} value={formData.preferredDate} onChange={handleChange} required />
                    <label htmlFor="lux-preferred-time">Preferred time</label>
                    <select id="lux-preferred-time" name="preferredTimeSlot" value={formData.preferredTimeSlot} onChange={handleChange} required>
                      <option value="">Choose a preferred time</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="02:00 PM">02:00 PM</option>
                      <option value="03:00 PM">03:00 PM</option>
                      <option value="04:00 PM">04:00 PM</option>
                    </select>
                    <p className="lux-detail-date-note">Your selected slot is a preference. Our team will contact you to confirm availability.</p>
                  </>
                )}

                <label htmlFor="lux-customer-name">Full name</label>
                <input id="lux-customer-name" type="text" name="name" placeholder="Your full name" value={formData.name} onChange={handleChange} minLength={2} maxLength={80} autoComplete="name" required />
                <label htmlFor="lux-customer-email">Email address</label>
                <input id="lux-customer-email" type="email" name="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} maxLength={120} autoComplete="email" required />
                <label htmlFor="lux-customer-phone">Phone number</label>
                <input id="lux-customer-phone" type="tel" name="phone" placeholder="Your contact number" value={formData.phone} onChange={handleChange} maxLength={20} autoComplete="tel" required />
                <label htmlFor="lux-customer-message">Message</label>
                <textarea id="lux-customer-message" name="message" placeholder="Tell us what you would like to know…" value={formData.message} onChange={handleChange} minLength={formData.enquiryType === "site-visit" ? 0 : 5} maxLength={1000} rows={4} required={formData.enquiryType !== "site-visit"} />
                <button type="submit" className="lux-detail-submit" disabled={submitting}>
                  {submitting ? "Sending your request…" : formData.enquiryType === "site-visit" ? "Request a site visit" : "Send an enquiry"}<span>↗</span>
                </button>
              </form>

              <p className="lux-detail-privacy">Your details will only be used by our team to respond to this request.</p>
              {whatsappNumber && (
                <a className="lux-detail-whatsapp" href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I am interested in ${project.title}. Please share more details.`)}`} target="_blank" rel="noreferrer">Chat with us on WhatsApp ↗</a>
              )}
              {companyEmail && <a className="lux-detail-email" href={`mailto:${companyEmail}`}>{companyEmail}</a>}
            </section>
            <div className="lux-detail-aside-note"><span>SD</span><p>Thoughtful developments.<br />A more considered way forward.</p></div>
          </aside>
        </div>
      </main>

      <footer className="lux-detail-footer">
        <Link to="/" className="lux-detail-footer-brand"><span className="lux-detail-monogram">SD</span><strong>{companyName}</strong></Link>
        <p>Building trust. Creating legacies.</p>
        <span>© {new Date().getFullYear()} {companyName}. All rights reserved.</span>
        <Link to="/#lux-projects">Back to the collection ↑</Link>
      </footer>
    </div>
  );
}

export default ProjectDetails;
