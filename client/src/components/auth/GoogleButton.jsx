import React, { useEffect, useRef, useState } from "react";
import { Alert } from "react-bootstrap";
import apiService from "../services/api";

// "Continue with Google" via Google Identity Services. The button is the
// official Google-rendered one; on success the ID token (credential) goes to
// the server, which verifies it and returns our normal login JWT.
// If VITE_GOOGLE_CLIENT_ID is not set, nothing renders (no broken UI).
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const GoogleButton = ({ onSuccess, text = "continue_with" }) => {
  const buttonRef = useRef(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;

    const handleCredential = async (response) => {
      if (!response?.credential) {
        setError("Google sign-in was cancelled. Please try again.");
        return;
      }
      setLoading(true);
      setError("");
      const data = await apiService.googleLogin(response.credential);
      setLoading(false);
      if (!data.success) {
        setError(data.message || "Google sign-in failed. Please try again.");
        return;
      }
      localStorage.setItem("token", data.token);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      onSuccess?.(data.user);
    };

    const init = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredential,
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        width: 320,
        text,
      });
    };

    if (window.google?.accounts?.id) {
      init();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = init;
      script.onerror = () => {
        if (!cancelled)
          setError("Could not load Google sign-in. Check your connection and try again.");
      };
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <div className="mb-3">
      {error && <Alert variant="danger">{error}</Alert>}
      <div
        ref={buttonRef}
        className="d-flex justify-content-center"
        style={loading ? { opacity: 0.6, pointerEvents: "none" } : undefined}
      />
      {loading && (
        <p className="text-center text-muted mt-2 mb-0">Signing in with Google...</p>
      )}
      <div className="d-flex align-items-center my-3">
        <hr className="flex-grow-1" />
        <span className="px-2 text-muted">or</span>
        <hr className="flex-grow-1" />
      </div>
    </div>
  );
};

export default GoogleButton;
