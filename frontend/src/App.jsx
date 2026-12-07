import { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("authToken") || "");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  const fetchUser = async (authToken) => {
    const res = await fetch(`${API_BASE}/api/auth/user/`, {
      headers: {
        Authorization: `Token ${authToken}`,
      },
    });
    if (!res.ok) {
      throw new Error("Could not fetch user profile.");
    }
    const data = await res.json();
    setUser(data);
  };

  const loginWithGoogle = useGoogleLogin({
    flow: "auth-code",
    onSuccess: async (codeResponse) => {
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/auth/google/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code: codeResponse.code,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(JSON.stringify(data));
        }

        localStorage.setItem("authToken", data.key);
        setToken(data.key);
        await fetchUser(data.key);
      } catch (err) {
        setError(err.message || "Google login failed.");
      }
    },
    onError: () => setError("Google popup failed or was closed."),
  });

  const handleLogout = async () => {
    if (token) {
      await fetch(`${API_BASE}/api/auth/logout/`, {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
        },
      });
    }
    localStorage.removeItem("authToken");
    setToken("");
    setUser(null);
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-badge">Django + React OAuth</span>
        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle">
          Sign in with your Google account to authenticate through Django REST and view your session details.
        </p>

        {!token ? (
          <div className="login-box">
            <button type="button" className="google-btn" onClick={() => loginWithGoogle()}>
              Continue with Google
            </button>
          </div>
        ) : (
          <div>
            <div className="status-row">
              <span className="field-label" style={{ marginBottom: 0 }}>Session Status</span>
              <span className="status-pill">Authenticated</span>
            </div>

            <span className="field-label">Django Token</span>
            <div className="token-box">{token}</div>

            {user && (
              <>
                <span className="field-label">User Profile</span>
                <pre className="profile-pre">{JSON.stringify(user, null, 2)}</pre>
              </>
            )}

            <button type="button" className="logout-btn" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}
      </section>
    </main>
  );
}