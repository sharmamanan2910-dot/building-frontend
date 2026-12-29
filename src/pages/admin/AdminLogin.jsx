import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginAdmin } from "../../services/api";
import "./AdminLogin.css";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginAdmin(email.trim(), password);

      if (!data?.token) {
        throw new Error("The server did not return a login token. Please try again.");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminName", data.admin?.name || "Administrator");

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in. Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sd-login-page">
      <section className="sd-login-shell" aria-label="Sharma Developers admin login">
        <aside className="sd-login-visual">
          <div className="sd-login-visual-top">
            <Link to="/" className="sd-login-brand" aria-label="Sharma Developers homepage">
              <span className="sd-login-monogram">SD</span>
              <span className="sd-login-brand-name">
                <strong>SHARMA DEVELOPERS</strong>
                <small>REAL ESTATE · DEVELOPMENTS</small>
              </span>
            </Link>
            <span className="sd-login-visual-index">PRIVATE ADMINISTRATION / 01</span>
          </div>

          <div className="sd-login-visual-copy">
            <p className="sd-login-eyebrow"><span /> THE PROPERTY MANAGEMENT PORTAL</p>
            <h1>Manage with<br /><em>confidence.</em></h1>
            <p className="sd-login-visual-description">
              One considered workspace for your properties, enquiries and client relationships.
            </p>
          </div>

          <div className="sd-login-architecture" aria-hidden="true">
            <div className="sd-login-arch-sun" />
            <div className="sd-login-arch-building sd-login-arch-building--back" />
            <div className="sd-login-arch-building sd-login-arch-building--front">
              <span /><span /><span /><span /><span /><span />
            </div>
            <div className="sd-login-arch-ground" />
          </div>

          <div className="sd-login-visual-bottom">
            <span>SHAPING SPACES. BUILDING TRUST.</span>
            <span>© {new Date().getFullYear()} SHARMA DEVELOPERS</span>
          </div>
        </aside>

        <section className="sd-login-panel">
          <div className="sd-login-panel-top">
            <span className="sd-login-panel-kicker">WELCOME BACK</span>
            <Link to="/" className="sd-login-back-link">Visit website <span aria-hidden="true">↗</span></Link>
          </div>

          <div className="sd-login-form-wrap">
            <div className="sd-login-heading-mark" aria-hidden="true">SD</div>
            <p className="sd-login-form-eyebrow">ADMINISTRATOR ACCESS</p>
            <h2>Sign in to<br />your workspace.</h2>
            <p className="sd-login-form-intro">
              Enter your administrator credentials to continue to the management dashboard.
            </p>

            {error && (
              <div className="sd-login-error" role="alert">
                <span className="sd-login-error-icon" aria-hidden="true">!</span>
                <span>{error}</span>
              </div>
            )}

            <form className="sd-login-form" onSubmit={handleLogin}>
              <div className="sd-login-field">
                <label htmlFor="admin-email">Email address</label>
                <div className="sd-login-input-wrap">
                  <span className="sd-login-input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <rect x="3.5" y="5" width="17" height="14" rx="2" />
                      <path d="m4.5 7 7.5 6 7.5-6" />
                    </svg>
                  </span>
                  <input
                    id="admin-email"
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="username"
                    maxLength={160}
                    required
                  />
                </div>
              </div>

              <div className="sd-login-field">
                <div className="sd-login-label-row">
                  <label htmlFor="admin-password">Password</label>
                  <span className="sd-login-secure-label">SECURE ACCESS</span>
                </div>
                <div className="sd-login-input-wrap">
                  <span className="sd-login-input-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <rect x="4.5" y="10" width="15" height="10" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2" />
                    </svg>
                  </span>
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    className="sd-login-password-toggle"
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button className="sd-login-submit" type="submit" disabled={loading}>
                <span>{loading ? "Signing in…" : "Sign in to dashboard"}</span>
                <span className="sd-login-submit-arrow" aria-hidden="true">↗</span>
              </button>
              <p className="sd-login-form-note" aria-live="polite">
                {loading ? "Verifying your administrator credentials securely." : "Authorised administrators only."}
              </p>
            </form>
          </div>

          <div className="sd-login-panel-footer">
            <span><i /> SECURE ADMINISTRATOR PORTAL</span>
            <Link to="/">Return to public website</Link>
          </div>
        </section>
      </section>
    </main>
  );
}

export default AdminLogin;
