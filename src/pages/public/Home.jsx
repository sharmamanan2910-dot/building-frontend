import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getProjects, getSettings } from "../../services/api";
import heroImage from "../../assets/hero.png";
import HomepageLeadCapture from "../../components/HomepageLeadCapture";

const PROJECTS_PER_PAGE = 6;

function getProjectList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.projects)) return response.projects;
  if (Array.isArray(response?.data?.projects)) return response.data.projects;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function getProjectImage(project) {
  const firstImage = project?.images?.[0];
  if (typeof firstImage === "string") return firstImage;
  return firstImage?.secure_url || firstImage?.url || firstImage?.src || "";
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

function Home() {
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settingsError, setSettingsError] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");
  const [showcaseIndex, setShowcaseIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadProjects = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await getProjects();
        if (isMounted) setProjects(getProjectList(response));
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load projects right now.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProjects();
    return () => {
      isMounted = false;
    };
  }, []);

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
        console.error("Company settings could not be loaded:", err.message);
        if (isMounted) setSettingsError(true);
      }
    };

    loadCompanySettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const companyName = settings?.companyName || "Sharma Developers";
  const companyDescription =
    settings?.description ||
    "Explore residential and commercial developments, compare project details, and connect with our team to learn more about a property.";

  const filteredProjects = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    const result = projects.filter((project) => {
      const searchableText = [
        project.title,
        project.location,
        project.propertyType,
        project.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !search || searchableText.includes(search);
      const matchesType =
        selectedType === "All" || project.propertyType === selectedType;
      const matchesStatus =
        selectedStatus === "All" || project.status === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;
    });

    if (sortOrder === "low-high") {
      result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortOrder === "high-low") {
      result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else {
      result.sort(
        (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      );
    }

    return result;
  }, [projects, searchTerm, selectedType, selectedStatus, sortOrder]);

  const showcaseProjects = useMemo(() => {
    const featured = projects.filter((project) => Boolean(project.featured));
    return (featured.length > 0 ? featured : projects).slice(0, 5);
  }, [projects]);

  useEffect(() => {
    setShowcaseIndex((current) => {
      if (showcaseProjects.length === 0) return 0;
      return current % showcaseProjects.length;
    });
  }, [showcaseProjects.length]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedType, selectedStatus, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / PROJECTS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * PROJECTS_PER_PAGE;
  const currentProjects = filteredProjects.slice(
    startIndex,
    startIndex + PROJECTS_PER_PAGE
  );

  const totalProjects = projects.length;
  const ongoingProjects = projects.filter(
    (project) => project.status === "Ongoing"
  ).length;
  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;
  const featuredProjectsCount = projects.filter(
    (project) => Boolean(project.featured)
  ).length;

  const activeShowcase = showcaseProjects[showcaseIndex] || null;
  const activeShowcaseImage = getProjectImage(activeShowcase);

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedType("All");
    setSelectedStatus("All");
    setSortOrder("default");
    setCurrentPage(1);
  };

  const showPreviousProject = () => {
    setShowcaseIndex((current) =>
      showcaseProjects.length > 0
        ? (current - 1 + showcaseProjects.length) % showcaseProjects.length
        : 0
    );
  };

  const showNextProject = () => {
    setShowcaseIndex((current) =>
      showcaseProjects.length > 0 ? (current + 1) % showcaseProjects.length : 0
    );
  };

  return (
    <div className="sd-home-page">
      <div className="sd-topline">
        <span>Thoughtful spaces. Clear property information.</span>
        <div className="sd-topline-contact">
          {settings?.contactPhone && (
            <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a>
          )}
          {settings?.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
          )}
        </div>
      </div>

      <header className="sd-navbar">
        <Link to="/" className="sd-brand" aria-label={`${companyName} home`}>
          <span className="sd-brand-mark">SD</span>
          <span className="sd-brand-copy">
            <strong>{companyName}</strong>
            <small>REAL ESTATE & DEVELOPMENTS</small>
          </span>
        </Link>

        <nav className="sd-nav-links" aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#featured">Featured</a>
          <a href="#projects">Projects</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>

        <Link to="/admin" className="sd-admin-link">
          Admin Login <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <main>
        <section
          className="sd-hero"
          id="home"
          style={{ "--sd-hero-image": `url(${heroImage})` }}
        >
          <div className="sd-hero-overlay" />
          <div className="sd-hero-inner">
            <p className="sd-eyebrow sd-eyebrow-light">
              WELCOME TO {companyName.toUpperCase()}
            </p>
            <h1>
              Find a place
              <br />
              <em>to call your own.</em>
            </h1>
            <p className="sd-hero-description">
              Explore residential and commercial properties, discover project
              details, and take the next step with confidence.
            </p>
            <div className="sd-hero-actions">
              <a href="#projects" className="sd-button sd-button-gold">
                Explore Projects <span aria-hidden="true">→</span>
              </a>
              <a href="#contact" className="sd-button sd-button-outline">
                Talk to Our Team
              </a>
            </div>
            <div className="sd-hero-note">
              <span className="sd-hero-note-line" />
              <span>Discover your next address</span>
            </div>
          </div>
          <div className="sd-hero-side-label">SHARMA DEVELOPERS</div>
        </section>

        <section className="sd-stat-band" aria-label="Project overview">
          <div className="sd-stat-item">
            <strong>{loading ? "—" : totalProjects}</strong>
            <span>Projects listed</span>
          </div>
          <div className="sd-stat-item">
            <strong>{loading ? "—" : ongoingProjects}</strong>
            <span>Ongoing projects</span>
          </div>
          <div className="sd-stat-item">
            <strong>{loading ? "—" : completedProjects}</strong>
            <span>Completed projects</span>
          </div>
          <div className="sd-stat-item">
            <strong>{loading ? "—" : featuredProjectsCount}</strong>
            <span>Featured projects</span>
          </div>
        </section>

        <section className="sd-featured-section" id="featured">
          <div className="sd-section-heading sd-section-heading-row">
            <div>
              <p className="sd-eyebrow">A CLOSER LOOK</p>
              <h2>{projects.some((project) => project.featured) ? "Featured Developments" : "Explore Our Developments"}</h2>
              <p className="sd-section-intro">
                A selection from the Sharma Developers property portfolio.
              </p>
            </div>
            {activeShowcase && showcaseProjects.length > 1 && (
              <div className="sd-carousel-controls">
                <button
                  type="button"
                  onClick={showPreviousProject}
                  aria-label="Previous featured project"
                >
                  ←
                </button>
                <span>
                  {String(showcaseIndex + 1).padStart(2, "0")} / {String(showcaseProjects.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={showNextProject}
                  aria-label="Next featured project"
                >
                  →
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="sd-featured-empty">Loading featured projects...</div>
          ) : error ? (
            <div className="sd-featured-empty">Featured projects are temporarily unavailable.</div>
          ) : activeShowcase ? (
            <article className="sd-featured-card">
              <div className="sd-featured-image-wrap">
                {activeShowcaseImage ? (
                  <img
                    key={activeShowcaseImage}
                    src={activeShowcaseImage}
                    alt={activeShowcase.title || "Featured property"}
                  />
                ) : (
                  <div className="sd-featured-image-placeholder">
                    <span>{companyName}</span>
                  </div>
                )}
                <span className="sd-featured-image-tag">
                  {activeShowcase.featured ? "FEATURED PROPERTY" : "FROM OUR PORTFOLIO"}
                </span>
              </div>
              <div className="sd-featured-content">
                <p className="sd-eyebrow">{activeShowcase.propertyType || "PROPERTY"}</p>
                <h3>{activeShowcase.title}</h3>
                <p className="sd-featured-location">
                  <span aria-hidden="true">⌖</span> {activeShowcase.location || "Location details available on enquiry"}
                </p>
                <p className="sd-featured-description">
                  {activeShowcase.description || "Explore the project details, location, and available information."}
                </p>
                <div className="sd-featured-meta">
                  <div>
                    <small>PROJECT STATUS</small>
                    <strong>{activeShowcase.status || "Contact for details"}</strong>
                  </div>
                  <div>
                    <small>PRICE</small>
                    <strong>{formatPrice(activeShowcase.price)}</strong>
                  </div>
                </div>
                <Link
                  to={`/projects/${activeShowcase._id}`}
                  className="sd-text-link"
                >
                  Explore this project <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ) : (
            <div className="sd-featured-empty">
              <h3>Your next property could be here.</h3>
              <p>Projects will appear here once they are added to the portfolio.</p>
              <Link to="/admin" className="sd-text-link">Admin Login <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </section>

        <section className="sd-projects-section" id="projects">
          <div className="sd-section-heading">
            <p className="sd-eyebrow">THE PORTFOLIO</p>
            <h2>Find the right space for your next chapter.</h2>
            <p className="sd-section-intro">
              Browse our listed projects and narrow your search by location,
              property type, status, or price.
            </p>
          </div>

          <div className="sd-filter-panel">
            <div className="sd-filter-search">
              <label htmlFor="sd-project-search">Search projects</label>
              <input
                id="sd-project-search"
                type="search"
                placeholder="Project name, location, or keyword"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="sd-filter-field">
              <label htmlFor="sd-property-type">Property type</label>
              <select
                id="sd-property-type"
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
              >
                <option value="All">All types</option>
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
            <div className="sd-filter-field">
              <label htmlFor="sd-property-status">Project status</label>
              <select
                id="sd-property-status"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
              >
                <option value="All">All statuses</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="sd-filter-field">
              <label htmlFor="sd-project-sort">Sort by price</label>
              <select
                id="sd-project-sort"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              >
                <option value="default">Featured first</option>
                <option value="low-high">Price: low to high</option>
                <option value="high-low">Price: high to low</option>
              </select>
            </div>
            <button type="button" className="sd-reset-button" onClick={resetFilters}>
              Reset filters
            </button>
          </div>

          {!loading && !error && (
            <div className="sd-results-line">
              <span>Showing <strong>{filteredProjects.length}</strong> of <strong>{projects.length}</strong> projects</span>
              {(searchTerm || selectedType !== "All" || selectedStatus !== "All" || sortOrder !== "default") && (
                <button type="button" onClick={resetFilters}>Clear all filters ×</button>
              )}
            </div>
          )}

          {loading && <div className="sd-project-state">Loading projects...</div>}
          {!loading && error && (
            <div className="sd-project-state sd-project-state-error">
              <h3>We couldn't load the projects.</h3>
              <p>{error}</p>
              <button type="button" onClick={() => window.location.reload()}>Try again</button>
            </div>
          )}
          {!loading && !error && projects.length === 0 && (
            <div className="sd-project-state">
              <h3>Our portfolio is taking shape.</h3>
              <p>New project information will be listed here.</p>
            </div>
          )}
          {!loading && !error && projects.length > 0 && filteredProjects.length === 0 && (
            <div className="sd-project-state">
              <h3>No matching projects found.</h3>
              <p>Try another location or adjust the filters.</p>
              <button type="button" onClick={resetFilters}>Clear filters</button>
            </div>
          )}

          {!loading && !error && currentProjects.length > 0 && (
            <>
              <div className="sd-project-grid">
                {currentProjects.map((project) => {
                  const image = getProjectImage(project);
                  return (
                    <article className="sd-project-card" key={project._id}>
                      <Link
                        to={`/projects/${project._id}`}
                        className="sd-project-card-image"
                        aria-label={`View ${project.title || "project"}`}
                      >
                        {image ? (
                          <img src={image} alt={project.title || "Property"} loading="lazy" />
                        ) : (
                          <div className="sd-card-image-placeholder">{companyName}</div>
                        )}
                        <span className="sd-project-status-tag">{project.status || "Enquire"}</span>
                        {project.featured && <span className="sd-project-featured-tag">★ Featured</span>}
                      </Link>
                      <div className="sd-project-card-body">
                        <p className="sd-project-type">{project.propertyType || "Property"}</p>
                        <h3>{project.title || "Untitled project"}</h3>
                        <p className="sd-project-location"><span aria-hidden="true">⌖</span> {project.location || "Location on request"}</p>
                        <div className="sd-project-card-bottom">
                          <div>
                            <small>STARTING PRICE</small>
                            <strong>{formatPrice(project.price)}</strong>
                          </div>
                          <Link to={`/projects/${project._id}`} className="sd-card-arrow" aria-label={`View details for ${project.title || "project"}`}>
                            ↗
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="sd-pagination">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                    disabled={safeCurrentPage === 1}
                  >
                    ← Previous
                  </button>
                  <span>Page <strong>{safeCurrentPage}</strong> of {totalPages}</span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                    disabled={safeCurrentPage === totalPages}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <section className="sd-about-section" id="about">
          <div className="sd-about-heading">
            <p className="sd-eyebrow">ABOUT {companyName.toUpperCase()}</p>
            <h2>Spaces are more than places. They are where life happens.</h2>
          </div>
          <div className="sd-about-copy">
            <p>{companyDescription}</p>
            <a href="#contact" className="sd-text-link">Start a conversation <span aria-hidden="true">→</span></a>
          </div>
        </section>

        <section className="sd-approach-section">
          <div className="sd-section-heading">
            <p className="sd-eyebrow">A CLEARER WAY TO EXPLORE</p>
            <h2>Everything you need to take a closer look.</h2>
          </div>
          <div className="sd-approach-grid">
            <article className="sd-approach-card">
              <span className="sd-approach-number">01</span>
              <h3>Explore the portfolio</h3>
              <p>View available project information, compare property types, and browse by project status.</p>
            </article>
            <article className="sd-approach-card">
              <span className="sd-approach-number">02</span>
              <h3>Understand the details</h3>
              <p>Review project images, location, pricing information, and the details listed for each development.</p>
            </article>
            <article className="sd-approach-card">
              <span className="sd-approach-number">03</span>
              <h3>Connect with the team</h3>
              <p>Use the contact details on this website to ask questions or request more information about a project.</p>
            </article>
          </div>
        </section>

        <section className="sd-contact-section" id="contact">
          <div className="sd-contact-copy">
            <p className="sd-eyebrow sd-eyebrow-light">LET'S CONNECT</p>
            <h2>Have a property in mind?</h2>
            <p>Tell us what you are looking for. Our team can help you find the right project information.</p>
            <a href="#projects" className="sd-button sd-button-gold">Browse projects <span aria-hidden="true">→</span></a>
          </div>
          <div className="sd-contact-card">
            <p className="sd-contact-card-label">CONTACT DETAILS</p>
            {settings?.contactPhone && (
              <div className="sd-contact-row">
                <span>PHONE</span>
                <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a>
              </div>
            )}
            {settings?.contactEmail && (
              <div className="sd-contact-row">
                <span>EMAIL</span>
                <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
              </div>
            )}
            {settings?.address && (
              <div className="sd-contact-row">
                <span>ADDRESS</span>
                <p>{settings.address}</p>
              </div>
            )}
            {settings?.website && (
              <div className="sd-contact-row">
                <span>WEBSITE</span>
                <a href={settings.website} target="_blank" rel="noreferrer">{settings.website}</a>
              </div>
            )}
            {!settings?.contactPhone && !settings?.contactEmail && !settings?.address && !settings?.website && (
              <p className="sd-contact-unavailable">
                {settingsError ? "Contact information could not be loaded. Please try again later." : "Contact information will appear here when it is added in Company Settings."}
              </p>
            )}
          </div>
        </section>
      </main>

      <HomepageLeadCapture settings={settings} />

      <footer className="sd-footer">
        <Link to="/" className="sd-footer-brand">
          <span className="sd-brand-mark">SD</span>
          <span>{companyName}</span>
        </Link>
        <p>Property information, thoughtfully presented.</p>
        <div className="sd-footer-links">
          <a href="#home">Back to top ↑</a>
          <Link to="/admin">Admin Login</Link>
        </div>
        <div className="sd-footer-bottom">
          <span>© {new Date().getFullYear()} {companyName}. All rights reserved.</span>
          <span>Designed for better property discovery.</span>
        </div>
      </footer>
    </div>
  );
}

export default Home;
