import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getProjects,
  updateProject,
  uploadPropertyDocument,
} from "../../services/api";
import "./AdminDocuments.css";

const MAX_PDF_SIZE = 10 * 1024 * 1024;

const EMPTY_FORM = {
  projectId: "",
  type: "Brochure",
  title: "",
  url: "",
};

function unwrapResponse(response) {
  return response?.data ?? response;
}

function getProjectList(response) {
  const data = unwrapResponse(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.projects)) return data.projects;
  if (Array.isArray(data?.data?.projects)) return data.data.projects;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getUpdatedProject(response) {
  const data = unwrapResponse(response);
  return data?.project || data?.data?.project || (data?._id ? data : null);
}

function getDocumentUrl(plan = {}) {
  return String(plan.fileUrl || plan.url || plan.image || "").trim();
}

function isValidWebUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function getFileLabel(url) {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    if (pathname.endsWith(".pdf")) return "PDF";
    if (/\.(png|jpe?g|webp)$/.test(pathname)) return "IMAGE";
    return "LINK";
  } catch {
    return "LINK";
  }
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function AdminDocuments() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [deletingKey, setDeletingKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All documents");
  const [projectFilter, setProjectFilter] = useState("All properties");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingDocument, setEditingDocument] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const loadProjects = async () => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      navigate("/admin");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await getProjects();
      const records = getProjectList(response);
      setProjects(records);
      setForm((current) => ({
        ...current,
        projectId: current.projectId || records[0]?._id || "",
      }));
    } catch (err) {
      setError(err.message || "Unable to load properties.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
    // The initial load runs when this page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const documents = useMemo(() => {
    return projects.flatMap((project) => {
      const items = [];
      const brochureUrl = String(project.brochureUrl || project.brochure?.url || "").trim();

      if (brochureUrl) {
        items.push({
          key: `${project._id}-brochure`,
          projectId: project._id,
          projectTitle: project.title || "Untitled property",
          location: project.location || "",
          type: "Brochure",
          title: "Property brochure",
          url: brochureUrl,
          index: null,
          updatedAt: project.updatedAt || project.createdAt,
        });
      }

      (Array.isArray(project.floorPlans) ? project.floorPlans : []).forEach((plan, index) => {
        const url = getDocumentUrl(plan);
        if (!url) return;
        items.push({
          key: `${project._id}-floor-plan-${index}`,
          projectId: project._id,
          projectTitle: project.title || "Untitled property",
          location: project.location || "",
          type: "Floor plan",
          title: plan.title || plan.name || `Floor plan ${index + 1}`,
          url,
          index,
          updatedAt: project.updatedAt || project.createdAt,
        });
      });

      return items;
    }).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }, [projects]);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter((document) => {
      const matchesType = typeFilter === "All documents" || document.type === typeFilter;
      const matchesProject = projectFilter === "All properties" || document.projectId === projectFilter;
      const matchesSearch = !query || [
        document.title,
        document.projectTitle,
        document.location,
        document.type,
        document.url,
      ].join(" ").toLowerCase().includes(query);
      return matchesType && matchesProject && matchesSearch;
    });
  }, [documents, search, typeFilter, projectFilter]);

  const brochureCount = documents.filter((item) => item.type === "Brochure").length;
  const floorPlanCount = documents.filter((item) => item.type === "Floor plan").length;
  const propertiesWithDocuments = new Set(documents.map((item) => item.projectId)).size;
  const selectedProject = projects.find((project) => project._id === form.projectId);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setError("");
    setNotice("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");
    if (file.type !== "application/pdf" || !hasPdfExtension) {
      setError("Choose a valid PDF file only.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("PDF must be 10 MB or smaller.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    // A new local PDF takes precedence over the previously saved URL.
    setForm((current) => ({ ...current, url: "" }));
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, projectId: projects[0]?._id || "" });
    setEditingDocument(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setError("");
  };

  const startEditing = (document) => {
    setEditingDocument(document);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setForm({
      projectId: document.projectId,
      type: document.type,
      title: document.type === "Floor plan" ? document.title : "",
      url: document.url,
    });
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveDocument = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const project = projects.find((item) => item._id === form.projectId);
    if (!project) {
      setError("Select a property before saving a document.");
      return;
    }

    if (form.type === "Floor plan" && !form.title.trim()) {
      setError("Enter a title for this floor plan.");
      return;
    }

    if (!selectedFile && !isValidWebUrl(form.url.trim())) {
      setError("Choose a PDF from your computer or enter a valid public HTTPS/HTTP URL.");
      return;
    }

    try {
      setSaving(true);
      let documentUrl = form.url.trim();

      if (selectedFile) {
        setUploadingFile(true);
        const uploadedDocument = await uploadPropertyDocument(selectedFile);
        documentUrl = uploadedDocument.url;
        setUploadingFile(false);
      }

      if (!isValidWebUrl(documentUrl)) {
        throw new Error("The upload did not return a valid public document URL.");
      }

      let updates;
      if (form.type === "Brochure") {
        // The Project schema stores one brochure URL per property.
        updates = { brochureUrl: documentUrl };
      } else {
        const floorPlans = Array.isArray(project.floorPlans)
          ? project.floorPlans.map((plan) => ({ ...plan }))
          : [];

        if (editingDocument?.type === "Floor plan" && editingDocument.projectId === project._id) {
          const index = editingDocument.index;
          if (index < 0 || index >= floorPlans.length) {
            setError("This floor plan could not be located. Refresh the page and try again.");
            return;
          }
          floorPlans[index] = {
            ...floorPlans[index],
            title: form.title.trim(),
            fileUrl: documentUrl,
            url: documentUrl,
          };
        } else {
          floorPlans.push({
            title: form.title.trim(),
            fileUrl: documentUrl,
            url: documentUrl,
          });
        }
        updates = { floorPlans };
      }

      const response = await updateProject(project._id, updates);
      const updatedProject = getUpdatedProject(response) || { ...project, ...updates };
      setProjects((current) => current.map((item) => item._id === project._id ? updatedProject : item));
      setNotice(selectedFile
        ? "PDF uploaded to Cloudinary and attached to the property successfully."
        : editingDocument ? "Document updated successfully." : "Document link saved successfully.");
      resetForm();
    } catch (err) {
      setError(err.message || "Could not save the document. Please try again.");
      // If Cloudinary upload succeeded but project saving failed, the file remains
      // in Cloudinary and can be reused by entering its URL on a later attempt.
    } finally {
      setSaving(false);
      setUploadingFile(false);
    }
  };

  const removeDocument = async (document) => {
    const confirmed = window.confirm(`Remove ${document.title} from ${document.projectTitle}?`);
    if (!confirmed) return;

    const project = projects.find((item) => item._id === document.projectId);
    if (!project) {
      setError("The property for this document could not be found. Refresh and try again.");
      return;
    }

    const updates = document.type === "Brochure"
      ? { brochureUrl: "" }
      : {
        floorPlans: (Array.isArray(project.floorPlans) ? project.floorPlans : [])
          .filter((_, index) => index !== document.index),
      };

    try {
      setDeletingKey(document.key);
      setError("");
      setNotice("");
      const response = await updateProject(project._id, updates);
      const updatedProject = getUpdatedProject(response) || { ...project, ...updates };
      setProjects((current) => current.map((item) => item._id === project._id ? updatedProject : item));
      if (editingDocument?.key === document.key) resetForm();
      setNotice(`${document.title} removed from ${document.projectTitle}. The Cloudinary file itself is not deleted.`);
    } catch (err) {
      setError(err.message || "Could not remove this document.");
    } finally {
      setDeletingKey("");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("All documents");
    setProjectFilter("All properties");
  };

  return (
    <main className="crm-documents-page">
      <header className="crm-documents-topbar">
        <Link to="/admin/dashboard" className="crm-documents-brand">
          <span className="crm-documents-brand-mark">S</span>
          <span>SHARMA <small>DEVELOPERS</small></span>
        </Link>
        <nav aria-label="Admin navigation">
          <Link to="/admin/dashboard">Dashboard</Link>
          <Link to="/admin/inquiries">Enquiries</Link>
          <Link to="/admin/media">Media library</Link>
          <Link to="/admin/settings">Settings</Link>
          <Link to="/" target="_blank" rel="noreferrer">View website ↗</Link>
        </nav>
      </header>

      <div className="crm-documents-content">
        <section className="crm-documents-heading">
          <div>
            <p className="crm-documents-eyebrow">PROPERTY CONTENT MANAGEMENT</p>
            <h1>Brochures &amp; floor plans</h1>
            <p>Upload PDF files directly or attach an existing public document link.</p>
          </div>
          <button type="button" className="crm-documents-button crm-documents-button-ghost" onClick={loadProjects} disabled={loading}>
            ↻ Refresh
          </button>
        </section>

        {error && <div className="crm-documents-alert error" role="alert">{error}</div>}
        {notice && <div className="crm-documents-alert success" role="status">{notice}</div>}

        <section className="crm-documents-stats" aria-label="Document summary">
          <article><span className="crm-documents-stat-icon">▤</span><p>Documents linked</p><strong>{documents.length}</strong><small>Across all properties</small></article>
          <article><span className="crm-documents-stat-icon gold">▧</span><p>Brochures</p><strong>{brochureCount}</strong><small>One brochure link per property</small></article>
          <article><span className="crm-documents-stat-icon blue">▥</span><p>Floor plans</p><strong>{floorPlanCount}</strong><small>Property layouts and plans</small></article>
          <article><span className="crm-documents-stat-icon green">⌂</span><p>Properties covered</p><strong>{propertiesWithDocuments}</strong><small>With at least one document</small></article>
        </section>

        <section className="crm-documents-layout">
          <aside className="crm-documents-editor-panel">
            <div className="crm-documents-panel-heading">
              <div><span>DOCUMENT LIBRARY</span><h2>{editingDocument ? "Edit document" : "Add a document"}</h2></div>
              {editingDocument && <button type="button" onClick={resetForm} className="crm-documents-text-button">Cancel</button>}
            </div>
            {projects.length === 0 && !loading ? (
              <div className="crm-documents-empty-small">Add a property before attaching documents.</div>
            ) : (
              <form onSubmit={saveDocument} className="crm-documents-form">
                <label>
                  <span>Property *</span>
                  <select name="projectId" value={form.projectId} onChange={handleFormChange} required disabled={Boolean(editingDocument)}>
                    <option value="">Select a property</option>
                    {projects.map((project) => <option value={project._id} key={project._id}>{project.title}</option>)}
                  </select>
                </label>
                <label>
                  <span>Document type *</span>
                  <select name="type" value={form.type} onChange={handleFormChange} disabled={Boolean(editingDocument)}>
                    <option value="Brochure">Property brochure</option>
                    <option value="Floor plan">Floor plan</option>
                  </select>
                </label>
                {form.type === "Floor plan" && (
                  <label>
                    <span>Floor plan title *</span>
                    <input name="title" value={form.title} onChange={handleFormChange} placeholder="e.g. 3 BHK Floor Plan" required />
                  </label>
                )}

                <label className="crm-documents-file-label">
                  <span>Choose PDF {editingDocument ? "to replace current file" : "from your computer"}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    disabled={saving}
                  />
                  <small>PDF only · Maximum 10 MB</small>
                </label>

                {selectedFile && (
                  <div className="crm-documents-selected-file">
                    <span className="crm-documents-pdf-mark">PDF</span>
                    <div><strong>{selectedFile.name}</strong><small>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload</small></div>
                    <button type="button" onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} aria-label="Remove selected PDF">×</button>
                  </div>
                )}

                <div className="crm-documents-or-divider"><span>OR USE AN EXISTING LINK</span></div>
                <label>
                  <span>Public document URL</span>
                  <input name="url" type="url" value={form.url} onChange={handleFormChange} placeholder="https://..." disabled={Boolean(selectedFile) || saving} />
                </label>
                <div className="crm-documents-url-note">
                  Select a PDF to upload it to Cloudinary automatically. Alternatively, paste an existing public PDF or image URL. The URL is attached to the selected property after upload.
                </div>
                {selectedProject && (
                  <div className="crm-documents-selected-property">
                    <span>Selected property</span>
                    <strong>{selectedProject.title}</strong>
                    <small>{selectedProject.location || "Location not set"}</small>
                  </div>
                )}
                <button className="crm-documents-button crm-documents-button-primary" type="submit" disabled={saving || !projects.length || (!selectedFile && !isValidWebUrl(form.url.trim()))}>
                  {uploadingFile ? "Uploading PDF to Cloudinary…" : saving ? "Saving property document…" : editingDocument ? "Save document changes" : selectedFile ? "Upload PDF & attach to property" : "Add document link"}
                </button>
              </form>
            )}
          </aside>

          <section className="crm-documents-library-panel">
            <div className="crm-documents-panel-heading">
              <div><span>PROPERTY FILES</span><h2>All documents</h2><p>{filteredDocuments.length} matching {filteredDocuments.length === 1 ? "document" : "documents"}</p></div>
            </div>

            <div className="crm-documents-toolbar">
              <label className="crm-documents-search"><span>⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, property or URL..." /></label>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by document type">
                <option>All documents</option><option>Brochure</option><option>Floor plan</option>
              </select>
              <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by property">
                <option>All properties</option>
                {projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}
              </select>
              {(search || typeFilter !== "All documents" || projectFilter !== "All properties") && <button type="button" className="crm-documents-text-button" onClick={clearFilters}>Clear</button>}
            </div>

            {loading ? (
              <div className="crm-documents-empty"><span className="crm-documents-spinner" />Loading property documents…</div>
            ) : filteredDocuments.length === 0 ? (
              <div className="crm-documents-empty">
                <span className="crm-documents-empty-icon">▤</span>
                <h3>{documents.length ? "No matching documents" : "No documents added yet"}</h3>
                <p>{documents.length ? "Try another search or filter." : "Choose a PDF or paste a public document link using the form."}</p>
                {documents.length > 0 && <button type="button" className="crm-documents-button crm-documents-button-ghost" onClick={clearFilters}>Clear filters</button>}
              </div>
            ) : (
              <div className="crm-document-list">
                {filteredDocuments.map((document) => (
                  <article className="crm-document-row" key={document.key}>
                    <div className={`crm-document-file-icon ${getFileLabel(document.url).toLowerCase()}`}>
                      <strong>{getFileLabel(document.url)}</strong>
                    </div>
                    <div className="crm-document-info">
                      <div className="crm-document-title-line"><h3>{document.title}</h3><span className={`crm-document-type ${document.type === "Brochure" ? "brochure" : "floor"}`}>{document.type}</span></div>
                      <p>{document.projectTitle} <span>•</span> {document.location || "Location not set"}</p>
                      <a href={document.url} target="_blank" rel="noreferrer" className="crm-document-url" title={document.url}>{document.url}</a>
                      <small>Property last updated {formatDate(document.updatedAt)}</small>
                    </div>
                    <div className="crm-document-actions">
                      <a href={document.url} target="_blank" rel="noreferrer" className="crm-documents-open-link">Open ↗</a>
                      <button type="button" onClick={() => startEditing(document)}>Edit</button>
                      <button type="button" className="danger" onClick={() => removeDocument(document)} disabled={deletingKey === document.key}>{deletingKey === document.key ? "Removing…" : "Remove"}</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>

        <footer className="crm-documents-footer"><span>SHARMA DEVELOPERS</span><span>Property document library · {documents.length} linked files</span></footer>
      </div>
    </main>
  );
}

export default AdminDocuments;
