import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getProjects, getSettings } from "../../services/api";
import heroFallback from "../../assets/hero.png";
import "./Design3.css";
import HomepageLeadCapture from "../../components/HomepageLeadCapture";

const PAGE_SIZE = 6;

function extractProjects(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.projects)) return response.projects;
  if (Array.isArray(response?.data?.projects)) return response.data.projects;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function imageFor(project) {
  const image = project?.images?.[0];
  if (typeof image === "string") return image;
  return image?.secure_url || image?.secureUrl || image?.url || image?.src || "";
}

function priceFor(price) {
  if (price === null || price === undefined || price === "") return "Price on request";
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) return "Price on request";
  return `₹${value.toLocaleString("en-IN")}`;
}

function Home() {
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [projectResponse, settingsResponse] = await Promise.all([
          getProjects(),
          getSettings().catch(() => null),
        ]);
        if (!active) return;
        setProjects(extractProjects(projectResponse));
        const company = settingsResponse?.settings || settingsResponse?.data?.settings || settingsResponse?.data || settingsResponse;
        setSettings(company || null);
      } catch (err) {
        if (active) setError(err.message || "Unable to load projects right now.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const companyName = settings?.companyName || "Sharma Developers";
  const companyDescription = settings?.description || "Thoughtfully planned residential and commercial developments, with clear information to help you make a confident decision.";

  const featured = useMemo(() => projects.find((project) => project.featured) || projects[0] || null, [projects]);
  const heroImage = imageFor(featured) || heroFallback;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = projects.filter((project) => {
      const searchable = [project.title, project.location, project.propertyType, project.description]
        .filter(Boolean).join(" ").toLowerCase();
      return (!term || searchable.includes(term)) &&
        (type === "All" || project.propertyType === type) &&
        (status === "All" || project.status === status);
    });
    if (sort === "low") result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    else if (sort === "high") result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    else result.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return result;
  }, [projects, search, type, status, sort]);

  useEffect(() => { setPage(1); }, [search, type, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visibleProjects = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const ongoing = projects.filter((project) => project.status === "Ongoing").length;
  const completed = projects.filter((project) => project.status === "Completed").length;
  const featuredCount = projects.filter((project) => project.featured).length;

  const clearFilters = () => {
    setSearch(""); setType("All"); setStatus("All"); setSort("featured"); setPage(1);
  };

  return (
    <div className="modern-home">
      <div className="modern-announcement">
        <span>Spaces that feel right. Information that feels clear.</span>
        <div>
          {settings?.contactPhone && <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a>}
          {settings?.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
        </div>
      </div>

      <header className="modern-header">
        <Link to="/" className="modern-brand" aria-label={`${companyName} home`}>
          <span className="modern-brand-icon">sd</span>
          <span><strong>{companyName}</strong><small>PLACES TO LIVE · WORK · GROW</small></span>
        </Link>
        <nav className="modern-nav" aria-label="Main navigation">
          <a href="#modern-home">Home</a>
          <a href="#modern-collection">Properties</a>
          <a href="#modern-about">About us</a>
          <a href="#modern-contact">Contact</a>
        </nav>
        <a className="modern-header-cta" href="#modern-contact">Let’s talk <span>↗</span></a>
      </header>

      <main>
        <section className="modern-hero" id="modern-home">
          <div className="modern-hero-copy">
            <p className="modern-eyebrow"><span /> A MORE CONSIDERED WAY TO FIND HOME</p>
            <h1>Find your place<br /><em>in the world.</em></h1>
            <p className="modern-hero-description">Discover thoughtfully presented homes and commercial spaces. Explore the details, compare your options and take your next step with confidence.</p>
            <div className="modern-hero-actions">
              <a href="#modern-collection" className="modern-button modern-button-primary">Explore properties <span>↗</span></a>
              <a href="#modern-about" className="modern-button modern-button-secondary">Get to know us</a>
            </div>
            <div className="modern-trust-note"><span className="modern-trust-line" /> A clearer view of what comes next</div>
          </div>
          <div className="modern-hero-visual" style={{ backgroundImage: `url("${heroImage}")` }}>
            <div className="modern-visual-chip"><span className="modern-chip-dot" /> CURATED DEVELOPMENTS</div>
            {featured && <Link to={`/projects/${featured._id}`} className="modern-hero-property">
              <span>FEATURED PROPERTY</span><strong>{featured.title}</strong><small>{featured.location || "Explore the details"} ↗</small>
            </Link>}
          </div>
          <div className="modern-hero-bottom"><span>01 / DISCOVER</span><span>SHARMA DEVELOPERS</span></div>
        </section>

        <section className="modern-metrics" aria-label="Project overview">
          <div className="modern-metric-intro"><span className="modern-eyebrow">OUR PORTFOLIO</span><p>Property choices,<br />made easier to explore.</p></div>
          <div className="modern-metric"><strong>{loading ? "—" : String(projects.length).padStart(2, "0")}</strong><span>Listed projects</span></div>
          <div className="modern-metric"><strong>{loading ? "—" : String(ongoing).padStart(2, "0")}</strong><span>Ongoing</span></div>
          <div className="modern-metric"><strong>{loading ? "—" : String(completed).padStart(2, "0")}</strong><span>Completed</span></div>
          <div className="modern-metric"><strong>{loading ? "—" : String(featuredCount).padStart(2, "0")}</strong><span>Featured</span></div>
        </section>

        <section className="modern-feature" id="modern-featured">
          <div className="modern-section-heading">
            <div><span className="modern-eyebrow">A PLACE TO BEGIN</span><h2>Featured <em>spaces.</em></h2></div>
            <p>A closer look at a selection from our property portfolio.</p>
          </div>
          {loading ? <div className="modern-state">Loading featured property…</div> : error ? <div className="modern-state">Featured properties are temporarily unavailable.</div> : featured ? (
            <article className="modern-feature-card">
              <Link to={`/projects/${featured._id}`} className="modern-feature-image">
                <img src={imageFor(featured) || heroFallback} alt={featured.title || "Featured property"} />
                <span>VIEW PROPERTY ↗</span>
              </Link>
              <div className="modern-feature-content">
                <span className="modern-pill">{featured.propertyType || "PROPERTY"}{featured.featured ? " · FEATURED" : ""}</span>
                <h3>{featured.title}</h3>
                <p className="modern-location">⌖ {featured.location || "Location available on request"}</p>
                <p className="modern-feature-description">{featured.description || "Explore the project details, location and available information."}</p>
                <div className="modern-feature-meta"><div><small>PROJECT STATUS</small><strong>{featured.status || "Enquire for details"}</strong></div><div><small>PRICE</small><strong>{priceFor(featured.price)}</strong></div></div>
                <Link to={`/projects/${featured._id}`} className="modern-link">Explore this property <span>↗</span></Link>
              </div>
            </article>
          ) : <div className="modern-state"><h3>Your next property could be here.</h3><p>Projects will appear once they are added to your portfolio.</p></div>}
        </section>

        <section className="modern-collection" id="modern-collection">
          <div className="modern-section-heading modern-collection-heading">
            <div><span className="modern-eyebrow">THE COLLECTION</span><h2>Find a space<br /><em>that fits your life.</em></h2></div>
            <p>Browse our projects and refine your search by location, property type, project status or price.</p>
          </div>

          <div className="modern-filters">
            <label className="modern-search"><span>Search properties</span><input type="search" placeholder="Project name, location or keyword" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <label><span>Property type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="All">All types</option><option value="Residential">Residential</option><option value="Commercial">Commercial</option><option value="Luxury">Luxury</option></select></label>
            <label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="All">All statuses</option><option value="Upcoming">Upcoming</option><option value="Ongoing">Ongoing</option><option value="Completed">Completed</option></select></label>
            <label><span>Sort by price</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured first</option><option value="low">Low to high</option><option value="high">High to low</option></select></label>
            <button type="button" onClick={clearFilters}>Reset</button>
          </div>

          {!loading && !error && <div className="modern-results"><span>Showing <strong>{filtered.length}</strong> of <strong>{projects.length}</strong> properties</span>{(search || type !== "All" || status !== "All" || sort !== "featured") && <button type="button" onClick={clearFilters}>Clear filters ×</button>}</div>}
          {loading && <div className="modern-state">Loading properties…</div>}
          {!loading && error && <div className="modern-state modern-error"><h3>We couldn't load the properties.</h3><p>{error}</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>}
          {!loading && !error && projects.length === 0 && <div className="modern-state"><h3>Our collection is taking shape.</h3><p>New project information will appear here.</p></div>}
          {!loading && !error && projects.length > 0 && filtered.length === 0 && <div className="modern-state"><h3>No matching properties found.</h3><p>Try a different search or adjust your filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}

          {!loading && !error && visibleProjects.length > 0 && <>
            <div className="modern-property-grid">
              {visibleProjects.map((project, index) => <article className="modern-property-card" key={project._id}>
                <Link to={`/projects/${project._id}`} className="modern-property-image" aria-label={`View ${project.title || "property"}`}>
                  <img src={imageFor(project) || heroFallback} alt={project.title || "Property"} loading="lazy" />
                  <span className="modern-property-index">{String((safePage - 1) * PAGE_SIZE + index + 1).padStart(2, "0")}</span>
                  <span className="modern-status">{project.status || "Enquire"}</span>
                </Link>
                <div className="modern-property-info"><span className="modern-property-type">{project.propertyType || "PROPERTY"}{project.featured ? " · FEATURED" : ""}</span><h3>{project.title || "Untitled project"}</h3><p>⌖ {project.location || "Location on request"}</p><div className="modern-property-bottom"><div><small>STARTING PRICE</small><strong>{priceFor(project.price)}</strong></div><Link to={`/projects/${project._id}`} aria-label={`Explore ${project.title || "property"}`}>↗</Link></div></div>
              </article>)}
            </div>
            {pageCount > 1 && <div className="modern-pagination"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={safePage === 1}>← Previous</button><span>Page <strong>{safePage}</strong> of {pageCount}</span><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={safePage === pageCount}>Next →</button></div>}
          </>}
        </section>

        <section className="modern-about" id="modern-about">
          <div className="modern-about-mark">sd.</div>
          <div className="modern-about-title"><span className="modern-eyebrow">A LITTLE ABOUT US</span><h2>Good spaces.<br /><em>Thoughtful choices.</em></h2></div>
          <div className="modern-about-copy"><p>{companyDescription}</p><p>We believe exploring a property should feel straightforward. Clear details, useful information and a helpful conversation are part of every step.</p><a className="modern-link" href="#modern-contact">Meet the team <span>↗</span></a></div>
        </section>

        <section className="modern-contact" id="modern-contact">
          <div className="modern-contact-copy"><span className="modern-eyebrow">START A CONVERSATION</span><h2>Your next chapter<br />starts <em>somewhere.</em></h2><p>Have a property in mind? Get in touch with our team for more information about a development.</p><a href="#modern-collection" className="modern-button modern-button-primary">Browse properties <span>↗</span></a></div>
          <div className="modern-contact-card"><span className="modern-eyebrow">CONNECT WITH SHARMA DEVELOPERS</span>
            {settings?.contactPhone && <div><small>PHONE</small><a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a></div>}
            {settings?.contactEmail && <div><small>EMAIL</small><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></div>}
            {settings?.address && <div><small>ADDRESS</small><p>{settings.address}</p></div>}
            {settings?.website && <div><small>WEBSITE</small><a href={settings.website} target="_blank" rel="noreferrer">{settings.website}</a></div>}
            {!settings?.contactPhone && !settings?.contactEmail && !settings?.address && !settings?.website && <p>Contact information will appear here when it is added in Company Settings.</p>}
          </div>
        </section>
      </main>

      <HomepageLeadCapture settings={settings} />

      <footer className="modern-footer"><Link to="/" className="modern-footer-brand"><span className="modern-brand-icon">sd</span><strong>{companyName}</strong></Link><p>Thoughtful places for the way you live.</p><div><a href="#modern-home">Back to top ↑</a><Link to="/admin">Admin login ↗</Link></div><small>© {new Date().getFullYear()} {companyName}. All rights reserved.</small></footer>
    </div>
  );
}

export default Home;
