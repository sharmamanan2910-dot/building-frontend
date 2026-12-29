import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  uploadProjectImages,
} from "../../services/api";
import "./AdminCRM.css";

const initialForm = {
  title: "",
  description: "",
  location: "",
  price: "",
  propertyType: "Residential",
  status: "Upcoming",
  builtUpArea: "",
  bedrooms: "",
  bathrooms: "",
  floors: "",
  possessionDate: "",
  reraNumber: "",
  amenitiesText: "",
  floorPlansText: "",
  brochureUrl: "",
  googleMapsUrl: "",
  mapEmbedUrl: "",
};

function getProjectList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.projects)) return response.projects;
  if (Array.isArray(response?.data?.projects)) return response.data.projects;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function parseAmenities(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseFloorPlans(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separatorIndex = line.indexOf("|");
      if (separatorIndex === -1) return { title: line, fileUrl: "" };
      const title = line.slice(0, separatorIndex).trim();
      const fileUrl = line.slice(separatorIndex + 1).trim();
      return { title: title || "Floor plan", fileUrl };
    });
}

function toOptionalNumber(value) {
  return value === "" || value === null || value === undefined
    ? null
    : Number(value);
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function getStatusClass(status) {
  return String(status || "upcoming").toLowerCase().replace(/[^a-z]+/g, "-");
}

function AdminDashboard() {
  const navigate = useNavigate();
  const adminName = localStorage.getItem("adminName") || "Admin";
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [updatingFeaturedId, setUpdatingFeaturedId] = useState("");
  const [form, setForm] = useState(initialForm);
  const [editingProject, setEditingProject] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [projectSearch, setProjectSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  useEffect(() => {
    const urls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [imageFiles]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getProjects();
      setProjects(getProjectList(response));
    } catch (err) {
      setError(err.message || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const stats = useMemo(() => {
    const count = (predicate) => projects.filter(predicate).length;
    return {
      total: projects.length,
      residential: count((p) => p.propertyType === "Residential"),
      commercial: count((p) => p.propertyType === "Commercial"),
      luxury: count((p) => p.propertyType === "Luxury"),
      ongoing: count((p) => p.status === "Ongoing"),
      upcoming: count((p) => p.status === "Upcoming"),
      completed: count((p) => p.status === "Completed"),
      featured: count((p) => Boolean(p.featured)),
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const search = projectSearch.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesSearch = !search ||
        [project.title, project.location, project.propertyType, project.status]
          .some((value) => String(value || "").toLowerCase().includes(search));
      const matchesType = typeFilter === "All types" || project.propertyType === typeFilter;
      const matchesStatus = statusFilter === "All statuses" || project.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [projects, projectSearch, typeFilter, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleImageChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    const totalImages = existingImages.length + imageFiles.length + selectedFiles.length;
    if (totalImages > 10) {
      setError("You can keep a maximum of 10 images per project.");
      event.target.value = "";
      return;
    }
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (selectedFiles.some((file) => !validTypes.includes(file.type))) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }
    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    setError("");
    setImageFiles((previous) => [...previous, ...selectedFiles]);
    event.target.value = "";
  };

  const removeExistingImage = (index) => {
    setExistingImages((previous) => previous.filter((_, i) => i !== index));
  };

  const removeNewImage = (index) => {
    setImageFiles((previous) => previous.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingProject(null);
    setExistingImages([]);
    setImageFiles([]);
    setError("");
  };

  const goToEditor = () => {
    resetForm();
    document.getElementById("project-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleEditProject = (project) => {
    setEditingProject(project);
    setForm({
      ...initialForm,
      title: project.title || "",
      description: project.description || "",
      location: project.location || "",
      price: project.price ?? "",
      propertyType: project.propertyType || "Residential",
      status: project.status || "Upcoming",
      builtUpArea: project.builtUpArea || project.area || project.superBuiltUpArea || "",
      bedrooms: project.bedrooms ?? "",
      bathrooms: project.bathrooms ?? "",
      floors: project.floors || "",
      possessionDate: project.possessionDate || "",
      reraNumber: project.reraNumber || "",
      amenitiesText: Array.isArray(project.amenities) ? project.amenities.join("\n") : "",
      floorPlansText: Array.isArray(project.floorPlans)
        ? project.floorPlans.map((plan) => {
          const title = plan?.title || plan?.name || "Floor plan";
          const url = plan?.fileUrl || plan?.url || plan?.image || "";
          return url ? `${title} | ${url}` : title;
        }).join("\n")
        : "",
      brochureUrl: project.brochureUrl || project.brochure?.url || "",
      googleMapsUrl: project.googleMapsUrl || project.mapUrl || "",
      mapEmbedUrl: project.mapEmbedUrl || "",
    });
    setExistingImages(Array.isArray(project.images) ? project.images : []);
    setImageFiles([]);
    setError("");
    setMessage(`Editing ${project.title}`);
    document.getElementById("project-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleToggleFeatured = async (project) => {
    const newFeaturedStatus = !Boolean(project.featured);
    try {
      setUpdatingFeaturedId(project._id);
      setError("");
      setMessage("");
      const projectData = {
        title: project.title,
        slug: project.slug,
        description: project.description,
        location: project.location,
        price: Number(project.price || 0),
        propertyType: project.propertyType,
        status: project.status,
        images: project.images || [],
        featured: newFeaturedStatus,
        builtUpArea: project.builtUpArea || project.area || "",
        area: project.area || project.builtUpArea || "",
        bedrooms: project.bedrooms ?? null,
        bathrooms: project.bathrooms ?? null,
        floors: project.floors || "",
        possessionDate: project.possessionDate || "",
        reraNumber: project.reraNumber || "",
        amenities: project.amenities || [],
        floorPlans: project.floorPlans || [],
        brochureUrl: project.brochureUrl || "",
        googleMapsUrl: project.googleMapsUrl || project.mapUrl || "",
        mapEmbedUrl: project.mapEmbedUrl || "",
        contactPhone: project.contactPhone || "",
      };
      await updateProject(project._id, projectData);
      setProjects((previous) => previous.map((item) =>
        item._id === project._id ? { ...item, featured: newFeaturedStatus } : item
      ));
      setMessage(newFeaturedStatus
        ? `${project.title} added to featured properties.`
        : `${project.title} removed from featured properties.`);
    } catch (err) {
      setError(err.message || "Unable to update featured status.");
    } finally {
      setUpdatingFeaturedId("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      setMessage("");
      let uploadedImages = [];
      if (imageFiles.length > 0) uploadedImages = await uploadProjectImages(imageFiles);
      const projectData = {
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        price: Number(form.price),
        propertyType: form.propertyType,
        status: form.status,
        images: [...existingImages, ...uploadedImages],
        featured: editingProject ? Boolean(editingProject.featured) : false,
        builtUpArea: form.builtUpArea.trim(),
        area: form.builtUpArea.trim(),
        bedrooms: toOptionalNumber(form.bedrooms),
        bathrooms: toOptionalNumber(form.bathrooms),
        floors: form.floors.trim(),
        possessionDate: form.possessionDate.trim(),
        reraNumber: form.reraNumber.trim(),
        amenities: parseAmenities(form.amenitiesText),
        floorPlans: parseFloorPlans(form.floorPlansText),
        brochureUrl: form.brochureUrl.trim(),
        googleMapsUrl: form.googleMapsUrl.trim(),
        mapEmbedUrl: form.mapEmbedUrl.trim(),
      };
      if (editingProject) {
        await updateProject(editingProject._id, projectData);
        setMessage("Project updated successfully.");
      } else {
        await createProject(projectData);
        setMessage("Project added successfully.");
      }
      resetForm();
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      setError("");
      setMessage("");
      await deleteProject(id);
      setMessage("Project deleted successfully.");
      if (editingProject?._id === id) resetForm();
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to delete project.");
    }
  };

  const exportProjectsCsv = () => {
    const headers = ["Title", "Location", "Price", "Property Type", "Status", "Featured", "Area", "Bedrooms", "Bathrooms", "Possession Date", "RERA Number"];
    const rows = projects.map((p) => [
      p.title, p.location, p.price, p.propertyType, p.status, p.featured ? "Yes" : "No",
      p.builtUpArea || p.area, p.bedrooms, p.bathrooms, p.possessionDate, p.reraNumber,
    ]);
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "sharma-developers-properties.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminName");
    navigate("/admin");
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div className="crm-shell">
      <aside className="crm-sidebar">
        <Link to="/admin/dashboard" className="crm-brand" aria-label="Sharma Developers dashboard">
          <span className="crm-brand-mark">S</span>
          <span><strong>SHARMA</strong><small>DEVELOPERS</small></span>
        </Link>
        <div className="crm-sidebar-label">WORKSPACE</div>
        <nav className="crm-nav">
          <a href="#overview" className="crm-nav-item active"><span className="crm-nav-icon">⌂</span>Overview</a>
          <a href="#projects" className="crm-nav-item"><span className="crm-nav-icon">▦</span>Properties</a>
          <Link to="/admin/inquiries" className="crm-nav-item"><span className="crm-nav-icon">✉</span>Customer enquiries<span className="crm-nav-arrow">↗</span></Link>
          <Link to="/admin/site-visits" className="crm-nav-item"><span className="crm-nav-icon">◷</span>Site visit schedule<span className="crm-nav-arrow">↗</span></Link>
          <Link to="/admin/media" className="crm-nav-item"><span className="crm-nav-icon">▧</span>Media library<span className="crm-nav-arrow">↗</span></Link>
          <Link to="/admin/documents" className="crm-nav-item"><span className="crm-nav-icon">▤</span>Brochures &amp; floor plans<span className="crm-nav-arrow">↗</span></Link>
          <Link to="/admin/settings" className="crm-nav-item"><span className="crm-nav-icon">⚙</span>Company settings<span className="crm-nav-arrow">↗</span></Link>
        </nav>
        <div className="crm-sidebar-bottom">
          <div className="crm-help-card">
            <span className="crm-help-symbol">✦</span>
            <strong>Need a quick preview?</strong>
            <p>See how your properties look to visitors.</p>
            <Link to="/">View website <span>↗</span></Link>
          </div>
          <button className="crm-logout" type="button" onClick={handleLogout}><span>↪</span> Log out</button>
        </div>
      </aside>

      <main className="crm-main">
        <header className="crm-topbar">
          <div className="crm-breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>
          <div className="crm-topbar-right">
            <span className="crm-live-dot" /> <span className="crm-live-label">Workspace active</span>
            <div className="crm-avatar">{adminName.slice(0, 1).toUpperCase()}</div>
            <div className="crm-user-meta"><strong>{adminName}</strong><small>Administrator</small></div>
          </div>
        </header>

        <div className="crm-page-content" id="overview">
          <section className="crm-welcome-row">
            <div>
              <div className="crm-eyebrow">PROPERTY MANAGEMENT</div>
              <h1>Good day, {adminName} <span>✦</span></h1>
              <p>Here is what is happening across your property portfolio today.</p>
            </div>
            <div className="crm-date-chip"><span>◷</span>{today}</div>
          </section>

          <section className="crm-overview-grid" aria-label="Portfolio overview">
            <article className="crm-overview-card crm-overview-primary">
              <div className="crm-card-topline"><span>Total properties</span><span className="crm-card-icon">▦</span></div>
              <strong>{stats.total}</strong>
              <small>Across your portfolio</small>
              <div className="crm-mini-bar"><i style={{ width: "100%" }} /></div>
            </article>
            <article className="crm-overview-card">
              <div className="crm-card-topline"><span>Featured listings</span><span className="crm-card-icon">✦</span></div>
              <strong>{stats.featured}</strong>
              <small>Highlighted on homepage</small>
              <div className="crm-mini-bar"><i style={{ width: `${stats.total ? (stats.featured / stats.total) * 100 : 0}%` }} /></div>
            </article>
            <article className="crm-overview-card">
              <div className="crm-card-topline"><span>Ongoing projects</span><span className="crm-card-icon">◷</span></div>
              <strong>{stats.ongoing}</strong>
              <small>Currently in progress</small>
              <div className="crm-mini-bar"><i style={{ width: `${stats.total ? (stats.ongoing / stats.total) * 100 : 0}%` }} /></div>
            </article>
            <article className="crm-overview-card">
              <div className="crm-card-topline"><span>Completed projects</span><span className="crm-card-icon">✓</span></div>
              <strong>{stats.completed}</strong>
              <small>Marked as completed</small>
              <div className="crm-mini-bar"><i style={{ width: `${stats.total ? (stats.completed / stats.total) * 100 : 0}%` }} /></div>
            </article>
          </section>

          <section className="crm-mid-grid">
            <article className="crm-panel crm-portfolio-panel">
              <div className="crm-panel-heading"><div><span className="crm-eyebrow">PORTFOLIO MIX</span><h2>Property categories</h2></div><span className="crm-subtle-tag">Live inventory</span></div>
              <div className="crm-category-list">
                {[
                  { label: "Residential", count: stats.residential, key: "residential" },
                  { label: "Commercial", count: stats.commercial, key: "commercial" },
                  { label: "Luxury", count: stats.luxury, key: "luxury" },
                ].map((item) => (
                  <div className="crm-category-row" key={item.key}>
                    <div className="crm-category-top"><span>{item.label}</span><strong>{item.count}<small> / {stats.total}</small></strong></div>
                    <div className="crm-category-track"><i className={`crm-category-fill ${item.key}`} style={{ width: `${stats.total ? (item.count / stats.total) * 100 : 0}%` }} /></div>
                  </div>
                ))}
              </div>
              <div className="crm-status-summary"><span><i className="status-dot upcoming" />{stats.upcoming} Upcoming</span><span><i className="status-dot ongoing" />{stats.ongoing} Ongoing</span><span><i className="status-dot completed" />{stats.completed} Completed</span></div>
            </article>

            <article className="crm-panel crm-quick-panel">
              <div className="crm-panel-heading"><div><span className="crm-eyebrow">SHORTCUTS</span><h2>Quick actions</h2></div></div>
              <button type="button" className="crm-quick-action" onClick={goToEditor}><span className="crm-quick-icon gold">＋</span><span><strong>Add a property</strong><small>Create a new project listing</small></span><b>→</b></button>
              <Link to="/admin/inquiries" className="crm-quick-action"><span className="crm-quick-icon blue">✉</span><span><strong>Review enquiries</strong><small>Open customer messages</small></span><b>→</b></Link>
              <Link to="/admin/site-visits" className="crm-quick-action"><span className="crm-quick-icon sand">◷</span><span><strong>Manage site visits</strong><small>Confirm and reschedule appointments</small></span><b>→</b></Link>
              <Link to="/admin/media" className="crm-quick-action"><span className="crm-quick-icon sand">▧</span><span><strong>Manage media</strong><small>Browse uploaded property photos</small></span><b>→</b></Link>
              <Link to="/admin/documents" className="crm-quick-action"><span className="crm-quick-icon blue">▤</span><span><strong>Manage documents</strong><small>Organise brochures and floor plans</small></span><b>→</b></Link>
            </article>
          </section>

          <section className="crm-section" id="project-editor">
            <div className="crm-section-heading">
              <div><span className="crm-eyebrow">INVENTORY MANAGEMENT</span><h2>{editingProject ? "Edit property" : "Add a property"}</h2><p>{editingProject ? `You're editing ${editingProject.title}. Update the details below.` : "Create a listing with the details visitors will see on your website."}</p></div>
              {editingProject && <button type="button" className="crm-button crm-button-light" onClick={resetForm}>Cancel editing</button>}
            </div>

            <form className="crm-form" onSubmit={handleSubmit}>
              <div className="crm-form-section">
                <div className="crm-form-section-title"><span>01</span><div><h3>Basic information</h3><p>Project name, location and listing category.</p></div></div>
                <div className="crm-form-grid">
                  <label className="crm-field"><span>Project title *</span><input name="title" placeholder="e.g. Sharma Royal Heights" value={form.title} onChange={handleChange} required /></label>
                  <label className="crm-field"><span>Location *</span><input name="location" placeholder="City, area or full address" value={form.location} onChange={handleChange} required /></label>
                  <label className="crm-field"><span>Price (INR) *</span><input name="price" type="number" min="0" placeholder="e.g. 8500000" value={form.price} onChange={handleChange} required /></label>
                  <label className="crm-field"><span>Property type</span><select name="propertyType" value={form.propertyType} onChange={handleChange}><option value="Residential">Residential</option><option value="Commercial">Commercial</option><option value="Luxury">Luxury</option></select></label>
                  <label className="crm-field"><span>Project status</span><select name="status" value={form.status} onChange={handleChange}><option value="Upcoming">Upcoming</option><option value="Ongoing">Ongoing</option><option value="Completed">Completed</option></select></label>
                  <label className="crm-field crm-field-wide"><span>Description *</span><textarea name="description" rows="4" placeholder="Describe the property, its design and key selling points..." value={form.description} onChange={handleChange} required /></label>
                </div>
              </div>

              <div className="crm-form-section">
                <div className="crm-form-section-title"><span>02</span><div><h3>Specifications & amenities</h3><p>These details are displayed on the public property page. Leave unknown details blank.</p></div></div>
                <div className="crm-form-grid">
                  <label className="crm-field"><span>Built-up area</span><input name="builtUpArea" placeholder="e.g. 1,450 sq. ft." value={form.builtUpArea} onChange={handleChange} /></label>
                  <label className="crm-field"><span>Bedrooms</span><input name="bedrooms" type="number" min="0" step="1" placeholder="e.g. 3" value={form.bedrooms} onChange={handleChange} /></label>
                  <label className="crm-field"><span>Bathrooms</span><input name="bathrooms" type="number" min="0" step="1" placeholder="e.g. 2" value={form.bathrooms} onChange={handleChange} /></label>
                  <label className="crm-field"><span>Floors</span><input name="floors" placeholder="e.g. G+12" value={form.floors} onChange={handleChange} /></label>
                  <label className="crm-field"><span>Possession timeline</span><input name="possessionDate" placeholder="e.g. December 2027" value={form.possessionDate} onChange={handleChange} /></label>
                  <label className="crm-field"><span>RERA registration number</span><input name="reraNumber" placeholder="Enter verified RERA number" value={form.reraNumber} onChange={handleChange} /></label>
                  <label className="crm-field crm-field-wide"><span>Amenities <small>One amenity per line</small></span><textarea name="amenitiesText" rows="4" placeholder={"24/7 Security\nCovered Parking\nGymnasium\nLandscaped Garden"} value={form.amenitiesText} onChange={handleChange} /></label>
                  <label className="crm-field crm-field-wide"><span>Floor plans <small>One per line: Title | URL</small></span><textarea name="floorPlansText" rows="3" placeholder={"2 BHK Floor Plan | https://example.com/2bhk.pdf\n3 BHK Floor Plan | https://example.com/3bhk.pdf"} value={form.floorPlansText} onChange={handleChange} /><em>Use a publicly accessible PDF or image URL. This form stores links, not files.</em></label>
                </div>
              </div>

              <div className="crm-form-section">
                <div className="crm-form-section-title"><span>03</span><div><h3>Documents & location links</h3><p>Add useful resources for prospective buyers.</p></div></div>
                <div className="crm-form-grid">
                  <label className="crm-field"><span>Brochure URL</span><input name="brochureUrl" type="url" placeholder="https://example.com/brochure.pdf" value={form.brochureUrl} onChange={handleChange} /></label>
                  <label className="crm-field"><span>Google Maps link</span><input name="googleMapsUrl" type="url" placeholder="https://maps.google.com/..." value={form.googleMapsUrl} onChange={handleChange} /></label>
                  <label className="crm-field crm-field-wide"><span>Google Maps embed URL <small>Optional</small></span><input name="mapEmbedUrl" type="url" placeholder="https://www.google.com/maps/embed?pb=..." value={form.mapEmbedUrl} onChange={handleChange} /></label>
                </div>
              </div>

              <div className="crm-form-section">
                <div className="crm-form-section-title"><span>04</span><div><h3>Property photography</h3><p>Upload up to 10 JPG, PNG or WEBP images, maximum 5 MB each.</p></div></div>
                <div className="crm-upload-area">
                  <label htmlFor="project-images" className="crm-upload-drop"><span className="crm-upload-symbol">↑</span><strong>Choose property images</strong><small>Browse files from your computer</small><input id="project-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageChange} /></label>
                  {(existingImages.length > 0 || imagePreviews.length > 0) && <div className="crm-image-list">
                    {existingImages.map((image, index) => <div className="crm-image-thumb" key={`${image}-${index}`}><img src={image} alt={`Current property ${index + 1}`} /><button type="button" onClick={() => removeExistingImage(index)} aria-label="Remove existing image">×</button></div>)}
                    {imagePreviews.map((preview, index) => <div className="crm-image-thumb" key={preview}><img src={preview} alt={`New property ${index + 1}`} /><button type="button" onClick={() => removeNewImage(index)} aria-label="Remove selected image">×</button></div>)}
                  </div>}
                  <div className="crm-upload-count">{existingImages.length + imageFiles.length} / 10 images selected</div>
                </div>
              </div>

              {error && <div className="crm-alert error" role="alert">{error}</div>}
              {message && <div className="crm-alert success" role="status">{message}</div>}
              <div className="crm-form-footer"><p>Fields marked with * are required.</p><div><button type="button" className="crm-button crm-button-light" onClick={resetForm} disabled={saving}>Clear form</button><button type="submit" className="crm-button crm-button-primary" disabled={saving}>{saving ? "Saving property..." : editingProject ? "Save property changes" : "Publish property listing"}<span>→</span></button></div></div>
            </form>
          </section>

          <section className="crm-section" id="projects">
            <div className="crm-section-heading crm-projects-heading">
              <div><span className="crm-eyebrow">PROPERTY DIRECTORY</span><h2>All properties <span className="crm-count-pill">{projects.length}</span></h2><p>Search, filter and manage the listings in your portfolio.</p></div>
              <button type="button" className="crm-button crm-button-light" onClick={exportProjectsCsv} disabled={!projects.length}>↓ Export CSV</button>
            </div>
            <div className="crm-toolbar">
              <label className="crm-search"><span>⌕</span><input value={projectSearch} onChange={(event) => setProjectSearch(event.target.value)} placeholder="Search by property or location..." /></label>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by property type"><option>All types</option><option>Residential</option><option>Commercial</option><option>Luxury</option></select>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option>All statuses</option><option>Upcoming</option><option>Ongoing</option><option>Completed</option></select>
              <button type="button" className="crm-refresh-button" onClick={loadProjects} disabled={loading}>↻ Refresh</button>
            </div>

            {loading ? <div className="crm-empty-state">Loading your properties...</div> : filteredProjects.length === 0 ? <div className="crm-empty-state"><span>⌕</span><strong>No properties found</strong><p>Try changing your search or filters, or add a new property.</p></div> : (
              <div className="crm-property-grid">
                {filteredProjects.map((project) => (
                  <article className="crm-property-card" key={project._id}>
                    <div className="crm-property-image-wrap">
                      {project.images?.length > 0 ? <img src={project.images[0]} alt={project.title} className="crm-property-image" /> : <div className="crm-property-no-image">No image uploaded</div>}
                      <span className={`crm-status-badge ${getStatusClass(project.status)}`}>{project.status || "Unspecified"}</span>
                      {project.featured && <span className="crm-featured-badge">✦ Featured</span>}
                    </div>
                    <div className="crm-property-body">
                      <div className="crm-property-type">{project.propertyType || "Property"}</div>
                      <h3>{project.title}</h3>
                      <p className="crm-property-location">⌖ {project.location}</p>
                      <div className="crm-property-price">{formatCurrency(project.price)}</div>
                      <div className="crm-property-meta"><span>{project.builtUpArea || project.area || "Area not added"}</span><span>{project.images?.length || 0} photos</span></div>
                      <div className="crm-property-actions">
                        <button type="button" className="crm-feature-button" onClick={() => handleToggleFeatured(project)} disabled={updatingFeaturedId === project._id}>{updatingFeaturedId === project._id ? "Updating..." : project.featured ? "★ Featured" : "☆ Feature"}</button>
                        <button type="button" className="crm-edit-button" onClick={() => handleEditProject(project)}>Edit</button>
                        <button type="button" className="crm-delete-button" onClick={() => handleDeleteProject(project._id)}>Delete</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="crm-result-note">Showing {filteredProjects.length} of {projects.length} properties</div>
          </section>
          <footer className="crm-footer"><span>© {new Date().getFullYear()} Sharma Developers</span><span>Property management workspace</span></footer>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
