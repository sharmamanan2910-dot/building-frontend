import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getInquiries,
  updateInquiryStatus,
} from "../../services/api";
import "./AdminInquiries.css";

const STATUSES = ["New", "Contacted", "Closed"];
const PAGE_SIZE = 10;

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", withTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" }
  );
}

function escapeCsv(value) {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${text.replace(/"/g, '""')}"`;
}

function isSiteVisitRequest(inquiry) {
  const text = `${inquiry?.message || ""} ${inquiry?.inquiryType || ""}`;
  return /site\s*visit|visit\s*request|schedule\s*a\s*visit/i.test(text);
}

function AdminInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedInquiry, setSelectedInquiry] = useState(null);

  const navigate = useNavigate();

  const loadInquiries = async () => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      navigate("/admin");
      return;
    }

    try {
      setError("");
      setLoading(true);
      const data = await getInquiries();
      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.inquiries)
          ? data.inquiries
          : Array.isArray(data?.data?.inquiries)
            ? data.data.inquiries
            : [];
      setInquiries(records);
    } catch (err) {
      setError(err.message || "Unable to load enquiries. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInquiries();
    // loadInquiries is intentionally called on page entry only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const propertyOptions = useMemo(() => {
    return [...new Set(inquiries.map((item) => item.projectTitle).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...inquiries]
      .filter((item) => statusFilter === "All" || (item.status || "New") === statusFilter)
      .filter((item) => propertyFilter === "All" || (item.projectTitle || "General enquiry") === propertyFilter)
      .filter((item) => {
        if (!query) return true;
        const searchable = [
          item.name,
          item.email,
          item.phone,
          item.projectTitle,
          item.message,
        ].join(" ").toLowerCase();
        return searchable.includes(query);
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [inquiries, search, statusFilter, propertyFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, propertyFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInquiries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredInquiries.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const newCount = inquiries.filter((item) => (item.status || "New") === "New").length;
  const contactedCount = inquiries.filter((item) => item.status === "Contacted").length;
  const closedCount = inquiries.filter((item) => item.status === "Closed").length;
  const siteVisitCount = inquiries.filter(isSiteVisitRequest).length;

  const handleStatusChange = async (id, status) => {
    const previous = inquiries.find((item) => item._id === id);
    if (!previous || previous.status === status) return;

    try {
      setUpdatingId(id);
      setError("");
      const data = await updateInquiryStatus(id, status);
      const updatedInquiry = data?.inquiry || { ...previous, status };
      setInquiries((items) => items.map((item) => item._id === id ? updatedInquiry : item));
      setSelectedInquiry((item) => item?._id === id ? updatedInquiry : item);
    } catch (err) {
      setError(err.message || "Could not update enquiry status.");
    } finally {
      setUpdatingId("");
    }
  };

  const exportCsv = () => {
    const headings = ["Customer", "Email", "Phone", "Property", "Message", "Status", "Created At"];
    const rows = filteredInquiries.map((item) => [
      item.name,
      item.email,
      item.phone,
      item.projectTitle || "General enquiry",
      item.message,
      item.status || "New",
      formatDate(item.createdAt, true),
    ]);
    const csv = [headings, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sharma-developers-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setPropertyFilter("All");
  };

  return (
    <main className="crm-inquiries-page">
      <header className="crm-inquiries-topbar">
        <Link to="/admin/dashboard" className="crm-inquiries-brand">SHARMA <span>DEVELOPERS</span></Link>
        <nav aria-label="Admin navigation">
          <Link to="/admin/dashboard">Dashboard</Link>
          <Link to="/admin/settings">Settings</Link>
          <Link to="/admin/media">Media library</Link>
          <Link to="/" target="_blank" rel="noreferrer">View website ↗</Link>
        </nav>
      </header>

      <div className="crm-inquiries-content">
        <div className="crm-inquiries-heading-row">
          <div>
            <p className="crm-inquiries-eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</p>
            <h1>Enquiries &amp; Leads</h1>
            <p className="crm-inquiries-subtitle">Track customer interest and manage incoming property enquiries.</p>
          </div>
          <div className="crm-inquiries-heading-actions">
            <button type="button" className="crm-button crm-button-light" onClick={loadInquiries} disabled={loading}>
              <span aria-hidden="true">↻</span> Refresh
            </button>
            <button type="button" className="crm-button crm-button-gold" onClick={exportCsv} disabled={!filteredInquiries.length}>
              <span aria-hidden="true">↓</span> Export CSV
            </button>
          </div>
        </div>

        {error && <div className="crm-inquiries-alert" role="alert">{error}</div>}

        <section className="crm-lead-stats" aria-label="Enquiry summary">
          <article className="crm-lead-stat">
            <span className="crm-lead-stat-icon">◎</span>
            <p>Total enquiries</p>
            <strong>{inquiries.length}</strong>
            <small>All customer requests</small>
          </article>
          <article className="crm-lead-stat">
            <span className="crm-lead-stat-icon crm-stat-new">✦</span>
            <p>New leads</p>
            <strong>{newCount}</strong>
            <small>Awaiting first contact</small>
          </article>
          <article className="crm-lead-stat">
            <span className="crm-lead-stat-icon crm-stat-contacted">↗</span>
            <p>Contacted</p>
            <strong>{contactedCount}</strong>
            <small>Customers reached</small>
          </article>
          <article className="crm-lead-stat">
            <span className="crm-lead-stat-icon crm-stat-closed">✓</span>
            <p>Closed</p>
            <strong>{closedCount}</strong>
            <small>Completed conversations</small>
          </article>
          <article className="crm-lead-stat">
            <span className="crm-lead-stat-icon crm-stat-visit">⌖</span>
            <p>Site visit requests</p>
            <strong>{siteVisitCount}</strong>
            <small>Detected from enquiry messages</small>
          </article>
        </section>

        <section className="crm-inquiry-panel">
          <div className="crm-inquiry-panel-heading">
            <div>
              <h2>All customer leads</h2>
              <p>{filteredInquiries.length} matching {filteredInquiries.length === 1 ? "record" : "records"}</p>
            </div>
            <span className="crm-inquiry-live-label"><i /> Live database records</span>
          </div>

          <div className="crm-inquiry-toolbar">
            <label className="crm-inquiry-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, phone or property..."
                aria-label="Search enquiries"
              />
            </label>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
              <option value="All">All statuses</option>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
            <select value={propertyFilter} onChange={(event) => setPropertyFilter(event.target.value)} aria-label="Filter by property">
              <option value="All">All properties</option>
              {propertyOptions.map((property) => <option key={property} value={property}>{property}</option>)}
            </select>
            {(search || statusFilter !== "All" || propertyFilter !== "All") && (
              <button type="button" className="crm-clear-filters" onClick={clearFilters}>Clear filters</button>
            )}
          </div>

          {loading ? (
            <div className="crm-inquiry-empty"><span className="crm-inquiry-loader" />Loading enquiries...</div>
          ) : inquiries.length === 0 ? (
            <div className="crm-inquiry-empty">
              <span className="crm-inquiry-empty-icon">✉</span>
              <h3>No enquiries received yet</h3>
              <p>Customer enquiries submitted through your website will appear here.</p>
            </div>
          ) : filteredInquiries.length === 0 ? (
            <div className="crm-inquiry-empty">
              <span className="crm-inquiry-empty-icon">⌕</span>
              <h3>No matching leads</h3>
              <p>Try changing your search text or filters.</p>
              <button type="button" className="crm-button crm-button-light" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="crm-inquiry-table-wrap">
                <table className="crm-inquiry-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Interested property</th>
                      <th>Enquiry date</th>
                      <th>Message</th>
                      <th>Lead status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((inquiry) => {
                      const status = inquiry.status || "New";
                      const statusClass = STATUSES.includes(status) ? status.toLowerCase() : "other";
                      return (
                        <tr key={inquiry._id}>
                          <td>
                            <div className="crm-customer-cell">
                              <span className="crm-customer-avatar">{(inquiry.name || "C").trim().charAt(0).toUpperCase()}</span>
                              <div>
                                <strong>{inquiry.name || "Customer"}</strong>
                                <a href={`mailto:${inquiry.email || ""}`}>{inquiry.email || "No email"}</a>
                                {inquiry.phone && <a href={`tel:${inquiry.phone}`}>{inquiry.phone}</a>}
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong className="crm-property-name">{inquiry.projectTitle || "General enquiry"}</strong>
                            {isSiteVisitRequest(inquiry) && <span className="crm-site-visit-tag">Site visit request</span>}
                          </td>
                          <td><span className="crm-date-cell">{formatDate(inquiry.createdAt)}</span></td>
                          <td>
                            <p className="crm-message-preview">{inquiry.message || "No message provided"}</p>
                            <button type="button" className="crm-text-action" onClick={() => setSelectedInquiry(inquiry)}>View details</button>
                          </td>
                          <td>
                            <span className={`crm-status-dot-label ${statusClass}`}>{status}</span>
                            <select
                              className="crm-status-select"
                              value={status}
                              disabled={updatingId === inquiry._id}
                              onChange={(event) => handleStatusChange(inquiry._id, event.target.value)}
                              aria-label={`Change status for ${inquiry.name || "customer"}`}
                            >
                              {!STATUSES.includes(status) && <option value={status}>{status}</option>}
                              {STATUSES.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                            {updatingId === inquiry._id && <small className="crm-updating-label">Saving...</small>}
                          </td>
                          <td>
                            <div className="crm-row-actions">
                              <button type="button" className="crm-icon-action" title="View enquiry" aria-label="View enquiry" onClick={() => setSelectedInquiry(inquiry)}>↗</button>
                              {inquiry.phone && <a className="crm-icon-action" title="Call customer" aria-label="Call customer" href={`tel:${inquiry.phone}`}>☎</a>}
                              {inquiry.email && <a className="crm-icon-action" title="Email customer" aria-label="Email customer" href={`mailto:${inquiry.email}`}>✉</a>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="crm-inquiry-pagination">
                <span>Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredInquiries.length)} of {filteredInquiries.length}</span>
                <div>
                  <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1}>Previous</button>
                  <span>Page {currentPage} of {totalPages}</span>
                  <button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages}>Next</button>
                </div>
              </div>
            </>
          )}
        </section>
        <p className="crm-inquiries-footnote">Lead statuses currently supported by your existing backend: New, Contacted and Closed. Site visit requests are identified from the enquiry message text.</p>
      </div>

      {selectedInquiry && (
        <div className="crm-inquiry-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedInquiry(null);
        }}>
          <section className="crm-inquiry-modal" role="dialog" aria-modal="true" aria-labelledby="crm-inquiry-modal-title">
            <div className="crm-inquiry-modal-header">
              <div>
                <p className="crm-inquiries-eyebrow">LEAD DETAILS</p>
                <h2 id="crm-inquiry-modal-title">{selectedInquiry.name || "Customer enquiry"}</h2>
              </div>
              <button type="button" className="crm-modal-close" onClick={() => setSelectedInquiry(null)} aria-label="Close details">×</button>
            </div>
            <div className="crm-inquiry-detail-grid">
              <div><span>Email address</span><strong>{selectedInquiry.email || "Not provided"}</strong></div>
              <div><span>Phone number</span><strong>{selectedInquiry.phone || "Not provided"}</strong></div>
              <div><span>Interested property</span><strong>{selectedInquiry.projectTitle || "General enquiry"}</strong></div>
              <div><span>Received</span><strong>{formatDate(selectedInquiry.createdAt, true)}</strong></div>
              <div><span>Lead status</span><strong>{selectedInquiry.status || "New"}</strong></div>
              <div><span>Request type</span><strong>{isSiteVisitRequest(selectedInquiry) ? "Site visit request" : "General enquiry"}</strong></div>
            </div>
            <div className="crm-inquiry-full-message">
              <span>Customer message</span>
              <p>{selectedInquiry.message || "No message provided."}</p>
            </div>
            <div className="crm-inquiry-modal-actions">
              {selectedInquiry.phone && <a className="crm-button crm-button-light" href={`tel:${selectedInquiry.phone}`}>Call customer</a>}
              {selectedInquiry.email && <a className="crm-button crm-button-gold" href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(`Regarding ${selectedInquiry.projectTitle || "your enquiry"}`)}`}>Reply by email</a>}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminInquiries;
