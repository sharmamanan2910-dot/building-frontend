import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getProjects, getSettings } from "../../services/api";
import heroFallback from "../../assets/hero.png";
import "./Design2.css";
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
  return image?.secure_url || image?.url || image?.src || "";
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
        setSettings(settingsResponse?.settings || settingsResponse?.data?.settings || settingsResponse?.data || settingsResponse || null);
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
  const companyDescription = settings?.description || "A considered collection of residential and commercial developments, presented with clarity and care.";

  const featured = useMemo(() => {
    const found = projects.find((project) => project.featured) || projects[0];
    return found || null;
  }, [projects]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = projects.filter((project) => {
      const text = [project.title, project.location, project.propertyType, project.description].filter(Boolean).join(" ").toLowerCase();
      return (!term || text.includes(term)) &&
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
  const ongoingCount = projects.filter((project) => project.status === "Ongoing").length;
  const completedCount = projects.filter((project) => project.status === "Completed").length;
  const featuredCount = projects.filter((project) => project.featured).length;
  const heroImage = imageFor(featured) || heroFallback;

  const clearFilters = () => {
    setSearch("");
    setType("All");
    setStatus("All");
    setSort("featured");
  };

  return (
    <div className="lux-home">
      <div className="lux-topbar">
        <span>Crafting places with a sense of permanence</span>
        <div className="lux-topbar-contact">
          {settings?.contactPhone && <a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a>}
          {settings?.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
        </div>
      </div>

      <header className="lux-header">
        <Link to="/" className="lux-brand" aria-label={`${companyName} home`}>
          <span className="lux-monogram">SD</span>
          <span className="lux-brand-text"><strong>{companyName}</strong><small>REAL ESTATE · DEVELOPMENTS</small></span>
        </Link>
        <nav className="lux-nav" aria-label="Main navigation">
          <a href="#lux-home">Home</a>
          <a href="#lux-featured">Signature</a>
          <a href="#lux-projects">Properties</a>
          <a href="#lux-story">Our philosophy</a>
          <a href="#lux-contact">Contact</a>
        </nav>
        <a className="lux-header-cta" href="#lux-contact">Speak to an advisor <span>↗</span></a>
      </header>

      <main>
        <section className="lux-hero" id="lux-home" style={{ "--lux-hero-image": `url("${heroImage}")` }}>
          <div className="lux-hero-shade" />
          <div className="lux-hero-content">
            <p className="lux-kicker lux-kicker-light"><span /> THE ART OF LIVING WELL</p>
            <h1>Exceptional spaces.<br /><em>Enduring value.</em></h1>
            <p className="lux-hero-copy">Discover considered residences and commercial spaces shaped around the way you want to live, work and grow.</p>
            <div className="lux-hero-actions">
              <a href="#lux-projects" className="lux-button lux-button-gold">Explore properties <span>↗</span></a>
              <a href="#lux-story" className="lux-button lux-button-ghost">Discover our approach</a>
            </div>
            <div className="lux-hero-caption"><span className="lux-caption-rule" /> CURATED DEVELOPMENTS BY {companyName.toUpperCase()}</div>
          </div>
          <div className="lux-hero-index"><span>01</span><i /> <span>03</span></div>
          {featured && <div className="lux-hero-property"><small>IN THE SPOTLIGHT</small><strong>{featured.title}</strong><span>{featured.location || "Explore project details"}</span></div>}
        </section>

        <section className="lux-numbers" aria-label="Portfolio overview">
          <div className="lux-number-intro"><span className="lux-kicker">OUR PORTFOLIO</span><p>A growing collection<br />of considered spaces.</p></div>
          <div className="lux-number"><strong>{loading ? "—" : projects.length.toString().padStart(2, "0")}</strong><span>Listed projects</span></div>
          <div className="lux-number"><strong>{loading ? "—" : ongoingCount.toString().padStart(2, "0")}</strong><span>Ongoing projects</span></div>
          <div className="lux-number"><strong>{loading ? "—" : completedCount.toString().padStart(2, "0")}</strong><span>Completed projects</span></div>
          <div className="lux-number"><strong>{loading ? "—" : featuredCount.toString().padStart(2, "0")}</strong><span>Signature listings</span></div>
        </section>

        <section className="lux-featured" id="lux-featured">
          <div className="lux-section-head lux-section-head-split">
            <div><p className="lux-kicker">A SIGNATURE ADDRESS</p><h2>Selected for the<br /><em>way you want to live.</em></h2></div>
            <p className="lux-section-note">A closer look at a featured development from the Sharma Developers portfolio.</p>
          </div>
          {loading ? <div className="lux-state">Curating the collection…</div> : error ? <div className="lux-state">Featured projects are temporarily unavailable.</div> : featured ? (
            <article className="lux-featured-card">
              <Link to={`/projects/${featured._id}`} className="lux-featured-image" aria-label={`View ${featured.title}`}>
                <img src={imageFor(featured) || heroFallback} alt={featured.title || "Featured property"} />
                <span className="lux-image-label">SIGNATURE COLLECTION</span>
              </Link>
              <div className="lux-featured-info">
                <p className="lux-kicker">{featured.propertyType || "PROPERTY"} <span>·</span> {featured.status || "ENQUIRE"}</p>
                <h3>{featured.title}</h3>
                <p className="lux-location">⌖ &nbsp;{featured.location || "Location details available on enquiry"}</p>
                <p className="lux-featured-description">{featured.description || "Explore the project, its setting and the details available from our team."}</p>
                <div className="lux-featured-bottom"><div><small>INDICATIVE PRICE</small><strong>{priceFor(featured.price)}</strong></div><Link to={`/projects/${featured._id}`} className="lux-round-link" aria-label="Explore featured property">↗</Link></div>
              </div>
            </article>
          ) : <div className="lux-state"><h3>Your next address could be here.</h3><p>Projects will appear once they are added to the portfolio.</p></div>}
        </section>

        <section className="lux-collection" id="lux-projects">
          <div className="lux-section-head">
            <p className="lux-kicker">THE COLLECTION</p>
            <h2>Find a place that<br /><em>feels like yours.</em></h2>
            <p className="lux-section-note lux-collection-note">Explore the portfolio and refine your search by project, property type or status.</p>
          </div>

          <div className="lux-filter-panel">
            <label className="lux-search-field"><span>Search the collection</span><input type="search" placeholder="Name, location or keyword" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <label><span>Property type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="All">All types</option><option value="Residential">Residential</option><option value="Commercial">Commercial</option><option value="Luxury">Luxury</option></select></label>
            <label><span>Project status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="All">All statuses</option><option value="Upcoming">Upcoming</option><option value="Ongoing">Ongoing</option><option value="Completed">Completed</option></select></label>
            <label><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
            <button type="button" className="lux-reset" onClick={clearFilters}>Reset</button>
          </div>

          {!loading && !error && <div className="lux-results-line"><span>Showing <strong>{filtered.length}</strong> of <strong>{projects.length}</strong> properties</span>{(search || type !== "All" || status !== "All" || sort !== "featured") && <button type="button" onClick={clearFilters}>Clear filters ×</button>}</div>}

          {loading && <div className="lux-state">Loading properties…</div>}
          {!loading && error && <div className="lux-state lux-state-error"><h3>We couldn't load the collection.</h3><p>{error}</p><button type="button" onClick={() => window.location.reload()}>Try again</button></div>}
          {!loading && !error && projects.length === 0 && <div className="lux-state"><h3>The collection is taking shape.</h3><p>New project information will appear here.</p></div>}
          {!loading && !error && projects.length > 0 && filtered.length === 0 && <div className="lux-state"><h3>No matching properties found.</h3><p>Try a different search or adjust your filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}

          {!loading && !error && visibleProjects.length > 0 && <>
            <div className="lux-property-grid">
              {visibleProjects.map((project, index) => {
                const image = imageFor(project);
                return <article className="lux-property-card" key={project._id}>
                  <Link to={`/projects/${project._id}`} className="lux-property-image" aria-label={`View ${project.title || "property"}`}>
                    <img src={image || heroFallback} alt={project.title || "Property"} loading="lazy" />
                    <span className="lux-property-number">{String((safePage - 1) * PAGE_SIZE + index + 1).padStart(2, "0")}</span>
                    <span className="lux-property-status">{project.status || "Enquire"}</span>
                  </Link>
                  <div className="lux-property-body">
                    <p className="lux-property-type">{project.propertyType || "PROPERTY"}{project.featured ? <span> · SIGNATURE</span> : null}</p>
                    <h3>{project.title || "Untitled project"}</h3>
                    <p className="lux-property-location">⌖ &nbsp;{project.location || "Location on request"}</p>
                    <div className="lux-property-foot"><div><small>STARTING FROM</small><strong>{priceFor(project.price)}</strong></div><Link to={`/projects/${project._id}`} className="lux-property-arrow" aria-label={`Explore ${project.title || "property"}`}>↗</Link></div>
                  </div>
                </article>;
              })}
            </div>
            {pageCount > 1 && <div className="lux-pagination"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={safePage === 1}>← Previous</button><span>Page <strong>{safePage}</strong> of {pageCount}</span><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={safePage === pageCount}>Next →</button></div>}
          </>}
        </section>

        <section className="lux-philosophy" id="lux-story">
          <div className="lux-philosophy-title"><p className="lux-kicker lux-kicker-light">THE SHARMA PERSPECTIVE</p><h2>More than an address.<br /><em>A sense of belonging.</em></h2></div>
          <div className="lux-philosophy-copy"><p>{companyDescription}</p><p>We believe a property decision deserves clear information, thoughtful consideration and a conversation that begins with your needs.</p><a href="#lux-contact" className="lux-inline-link">Get to know us <span>↗</span></a></div>
          <div className="lux-philosophy-mark">SD</div>
        </section>

        <section className="lux-contact" id="lux-contact">
          <div className="lux-contact-main"><p className="lux-kicker">BEGIN A CONVERSATION</p><h2>Let’s find your<br /><em>next address.</em></h2><p>Tell us what matters to you. Our team is here to help you explore the information available for each development.</p>{settings?.contactEmail && <a className="lux-contact-email" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail} ↗</a>}</div>
          <div className="lux-contact-details"><span className="lux-contact-label">CONNECT WITH US</span>
            {settings?.contactPhone && <div><small>PHONE</small><a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a></div>}
            {settings?.contactEmail && <div><small>EMAIL</small><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></div>}
            {settings?.address && <div><small>VISIT</small><p>{settings.address}</p></div>}
            {settings?.website && <div><small>ONLINE</small><a href={settings.website} target="_blank" rel="noreferrer">{settings.website}</a></div>}
            {!settings?.contactPhone && !settings?.contactEmail && !settings?.address && !settings?.website && <p>Contact information will appear here when it is added in Company Settings.</p>}
          </div>
        </section>
      </main>

      <HomepageLeadCapture settings={settings} />

      <footer className="lux-footer">
        <Link to="/" className="lux-footer-brand"><span className="lux-monogram">SD</span><span>{companyName}</span></Link>
        <p>Considered spaces. Thoughtfully presented.</p>
        <div className="lux-footer-links"><a href="#lux-home">Back to top ↑</a><Link to="/admin">Admin login ↗</Link></div>
        <div className="lux-footer-bottom"><span>© {new Date().getFullYear()} {companyName}. All rights reserved.</span><span>REAL ESTATE · DEVELOPMENTS</span></div>
      </footer>
    </div>
  );
}

export default Home;
