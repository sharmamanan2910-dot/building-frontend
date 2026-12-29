import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSiteVisits, updateSiteVisit } from "../../services/api";
import "./AdminSiteVisits.css";

const STATUSES = ["Pending", "Confirmed", "Rescheduled", "Completed", "Cancelled"];
const TIME_SLOTS = ["10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"];
const PAGE_SIZE = 10;

function formatDate(value) {
  if (!value) return "—";
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return value;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function escapeCsv(value) {
  return `"${String(value ?? "").replace(/\r?\n/g, " ").replace(/"/g, '""')}"`;
}

function AdminSiteVisits() {
  const navigate = useNavigate();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [editStatus, setEditStatus] = useState("Pending");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const todayInIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  const loadVisits = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getSiteVisits();
      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data?.siteVisits)
          ? data.siteVisits
          : Array.isArray(data?.data?.siteVisits)
            ? data.data.siteVisits
            : [];
      setVisits(rows);
    } catch (err) {
      setError(err.message || "Unable to load site visits.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("adminToken")) {
      navigate("/admin");
      return;
    }
    loadVisits();
    // Load once when the protected page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const filteredVisits = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...visits]
      .filter((visit) => statusFilter === "All" || visit.status === statusFilter)
      .filter((visit) => {
        if (!query) return true;
        return [visit.name, visit.email, visit.phone, visit.projectTitle, visit.message, visit.adminNotes]
          .join(" ").toLowerCase().includes(query);
      })
      .sort((a, b) => {
        const aDate = a.scheduledDate || a.preferredDate || "9999-12-31";
        const bDate = b.scheduledDate || b.preferredDate || "9999-12-31";
        return aDate.localeCompare(bDate) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [visits, search, statusFilter]);

  useEffect(() => setPage(1), [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVisits.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredVisits.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const counts = {
    total: visits.length,
    pending: visits.filter((item) => item.status === "Pending").length,
    confirmed: visits.filter((item) => item.status === "Confirmed").length,
    completed: visits.filter((item) => item.status === "Completed").length,
    cancelled: visits.filter((item) => item.status === "Cancelled").length,
  };

  const openEditor = (visit) => {
    setSelectedVisit(visit);
    setEditStatus(visit.status || "Pending");
    setScheduledDate(visit.scheduledDate || visit.preferredDate || "");
    setScheduledTimeSlot(visit.scheduledTimeSlot || visit.preferredTimeSlot || "");
    setAdminNotes(visit.adminNotes || "");
    setError("");
    setNotice("");
  };

  const closeEditor = () => {
    if (saving) return;
    setSelectedVisit(null);
  };

  const saveVisit = async (event) => {
    event.preventDefault();
    if (!selectedVisit) return;

    try {
      setSaving(true);
      setError("");
      setNotice("");
      const data = await updateSiteVisit(selectedVisit._id, {
        status: editStatus,
        scheduledDate,
        scheduledTimeSlot,
        adminNotes,
      });
      const updated = data?.siteVisit;
      if (updated) {
        setVisits((items) => items.map((item) => item._id === updated._id ? updated : item));
      }
      setSelectedVisit(null);
      setNotice(data.message || "Site visit updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to save the appointment.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headings = [
      "Customer", "Email", "Phone", "Property", "Preferred date", "Preferred time",
      "Scheduled date", "Scheduled time", "Status", "Customer message", "Admin notes", "Requested at",
    ];
    const rows = filteredVisits.map((item) => [
      item.name, item.email, item.phone, item.projectTitle,
      item.preferredDate, item.preferredTimeSlot, item.scheduledDate, item.scheduledTimeSlot,
      item.status, item.message, item.adminNotes, formatDateTime(item.createdAt),
    ]);
    const csv = [headings, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sharma-developers-site-visits-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
  };

  return (
    <main className="sv-page">
      <header className="sv-topbar">
        <Link to="/admin/dashboard" className="sv-brand">SHARMA <span>DEVELOPERS</span></Link>
        <nav aria-label="Admin navigation">
          <Link to="/admin/dashboard">Dashboard</Link>
          <Link to="/admin/inquiries">Enquiries</Link>
          <Link to="/admin/documents">Documents</Link>
          <Link to="/" target="_blank" rel="noreferrer">View website ↗</Link>
        </nav>
      </header>

      <div className="sv-content">
        <div className="sv-heading-row">
          <div>
            <p className="sv-eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</p>
            <h1>Site Visit Schedule</h1>
            <p className="sv-subtitle">Review customer requests and manage confirmed property visits.</p>
          </div>
          <div className="sv-heading-actions">
            <button type="button" className="sv-button sv-button-light" onClick={loadVisits} disabled={loading}>↻ Refresh</button>
            <button type="button" className="sv-button sv-button-gold" onClick={exportCsv} disabled={!filteredVisits.length}>↓ Export CSV</button>
          </div>
        </div>

        {error && <div className="sv-alert sv-alert-error" role="alert">{error}</div>}
        {notice && <div className="sv-alert sv-alert-success" role="status">{notice}</div>}

        <section className="sv-stats" aria-label="Site visit summary">
          <article><span className="sv-stat-icon">◷</span><p>Total requests</p><strong>{counts.total}</strong><small>All site visit requests</small></article>
          <article><span className="sv-stat-icon sv-stat-pending">✦</span><p>Pending</p><strong>{counts.pending}</strong><small>Awaiting confirmation</small></article>
          <article><span className="sv-stat-icon sv-stat-confirmed">✓</span><p>Confirmed</p><strong>{counts.confirmed}</strong><small>Scheduled with customers</small></article>
          <article><span className="sv-stat-icon sv-stat-completed">◆</span><p>Completed</p><strong>{counts.completed}</strong><small>Visits completed</small></article>
        </section>

        <section className="sv-panel">
          <div className="sv-panel-heading">
            <div><p className="sv-eyebrow">APPOINTMENT PIPELINE</p><h2>All site visit requests</h2><span>{filteredVisits.length} matching records</span></div>
            <div className="sv-filters">
              <label className="sv-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customer or property" aria-label="Search site visits" /></label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by appointment status">
                <option value="All">All statuses</option>
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="sv-empty"><span className="sv-spinner" /><p>Loading site visit requests...</p></div>
          ) : filteredVisits.length === 0 ? (
            <div className="sv-empty"><span className="sv-empty-icon">◷</span><h3>{visits.length ? "No matching appointments" : "No site visits yet"}</h3><p>{visits.length ? "Try another search or status filter." : "New customer site visit requests will appear here."}</p>{(search || statusFilter !== "All") && <button className="sv-button sv-button-light" type="button" onClick={clearFilters}>Clear filters</button>}</div>
          ) : (
            <>
              <div className="sv-table-wrap">
                <table className="sv-table">
                  <thead><tr><th>Customer</th><th>Property</th><th>Preferred visit</th><th>Scheduled visit</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {pageItems.map((visit) => {
                      const status = visit.status || "Pending";
                      const statusClass = status.toLowerCase();
                      return (
                        <tr key={visit._id}>
                          <td><div className="sv-customer"><span>{(visit.name || "C").trim().charAt(0).toUpperCase()}</span><div><strong>{visit.name}</strong><a href={`tel:${visit.phone}`}>{visit.phone}</a><a href={`mailto:${visit.email}`}>{visit.email}</a></div></div></td>
                          <td><strong className="sv-property-name">{visit.projectTitle || "Property"}</strong>{visit.message && <small className="sv-message-hint">Customer added a note</small>}</td>
                          <td><strong>{formatDate(visit.preferredDate)}</strong><small>{visit.preferredTimeSlot}</small></td>
                          <td><strong>{formatDate(visit.scheduledDate)}</strong><small>{visit.scheduledTimeSlot || "Not confirmed"}</small></td>
                          <td><span className={`sv-status ${statusClass}`}>{status}</span></td>
                          <td><button type="button" className="sv-row-action" onClick={() => openEditor(visit)}>Manage <span>→</span></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="sv-pagination"><span>Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredVisits.length)} of {filteredVisits.length}</span><div><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1}>Previous</button><span>Page {currentPage} of {totalPages}</span><button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages}>Next</button></div></div>
            </>
          )}
        </section>
        <p className="sv-footnote">A request is not confirmed until an administrator changes its status to Confirmed. Preferred slots are customer requests, not live availability.</p>
      </div>

      {selectedVisit && (
        <div className="sv-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
          <section className="sv-modal" role="dialog" aria-modal="true" aria-labelledby="sv-modal-title">
            <div className="sv-modal-head"><div><p className="sv-eyebrow">APPOINTMENT MANAGEMENT</p><h2 id="sv-modal-title">{selectedVisit.name}</h2><span>{selectedVisit.projectTitle}</span></div><button type="button" className="sv-close" onClick={closeEditor} aria-label="Close">×</button></div>
            <div className="sv-customer-info"><div><small>Email</small><strong>{selectedVisit.email}</strong></div><div><small>Phone</small><strong>{selectedVisit.phone}</strong></div><div><small>Preferred date</small><strong>{formatDate(selectedVisit.preferredDate)}</strong></div><div><small>Preferred time</small><strong>{selectedVisit.preferredTimeSlot}</strong></div></div>
            {selectedVisit.message && <div className="sv-customer-message"><small>Customer note</small><p>{selectedVisit.message}</p></div>}
            <form className="sv-edit-form" onSubmit={saveVisit}>
              <label><span>Appointment status</span><select value={editStatus} onChange={(event) => setEditStatus(event.target.value)}>{STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></label>
              <div className="sv-edit-grid">
                <label><span>Confirmed / rescheduled date</span><input type="date" min={todayInIndia} value={scheduledDate} onChange={(event) => setScheduledDate(event.target.value)} /></label>
                <label><span>Confirmed / rescheduled time</span><select value={scheduledTimeSlot} onChange={(event) => setScheduledTimeSlot(event.target.value)}><option value="">Select time slot</option>{TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}</select></label>
              </div>
              <label><span>Internal admin notes</span><textarea rows="3" maxLength="1500" value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} placeholder="Add a note for your team (not visible to the customer)" /></label>
              <div className="sv-modal-actions"><button type="button" className="sv-button sv-button-light" onClick={closeEditor} disabled={saving}>Cancel</button><button type="submit" className="sv-button sv-button-gold" disabled={saving}>{saving ? "Saving..." : "Save appointment"}</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminSiteVisits;
