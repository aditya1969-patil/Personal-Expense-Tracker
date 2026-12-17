import React, { useState, useEffect } from "react";
import { Modal, Form, Button, Alert } from "react-bootstrap";
import apiService from "../services/api";
import GoogleButton from "./GoogleButton";

const LoginForm = ({ show, handleClose, switchToRegister, onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [infoMessage, setInfoMessage] = useState("");
  const [forgotMode, setForgotMode] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail)
      setFormData((prev) => ({ ...prev, email: savedEmail, remember: true }));
  }, []);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
    if (loginError) setLoginError("");
  };

  const validateForm = () => {
    const newErrors = {};
    if (!validateEmail(formData.email))
      newErrors.email = "Enter a valid email.";
    if (!formData.password) newErrors.password = "Password is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setLoginError("");

    try {
      const data = await apiService.login({
        email: formData.email,
        password: formData.password,
      });

      // console.log("Login response:", data);

      if (!data.success) {
        if (data.code === "EMAIL_NOT_VERIFIED") setNeedsVerification(true);
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("token", data.token);

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      if (formData.remember) {
        localStorage.setItem("rememberedEmail", formData.email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      // console.log("Login successful, calling onLoginSuccess...");
      onLoginSuccess(data.user);
    } catch (err) {
      console.error("Login Error:", err);
      setLoginError(err.message || "Something went wrong. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Login</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {loginError && <Alert variant="danger">{loginError}</Alert>}
        {infoMessage && <Alert variant="info">{infoMessage}</Alert>}
        {needsVerification && (
          <div className="mb-3 text-center">
            <Button
              variant="outline-primary"
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                const data = await apiService.resendVerification(formData.email);
                setLoading(false);
                setInfoMessage(data.message || "Verification link sent if this email is registered.");
              }}
            >
              Resend verification email
            </Button>
          </div>
        )}
        {forgotMode && (
          <div className="mb-3">
            <p className="text-muted">Enter your email above and we will send a password reset link.</p>
            <Button
              variant="outline-primary"
              type="button"
              className="w-100"
              disabled={loading || !validateEmail(formData.email)}
              onClick={async () => {
                setLoading(true);
                const data = await apiService.forgotPassword(formData.email);
                setLoading(false);
                setInfoMessage(data.message || "If this email is registered, a reset link has been sent.");
              }}
            >
              Send reset link
            </Button>
          </div>
        )}

        <GoogleButton onSuccess={onLoginSuccess} />

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Control
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              isInvalid={!!errors.email}
            />
            <Form.Control.Feedback type="invalid">
              {errors.email}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Control
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              isInvalid={!!errors.password}
            />
            <Form.Control.Feedback type="invalid">
              {errors.password}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="d-flex justify-content-between align-items-center mb-3">
            <Form.Check
              type="checkbox"
              label="Remember me"
              name="remember"
              checked={formData.remember}
              onChange={handleChange}
            />
            <Button
              variant="link"
              className="p-0 text-muted"
              type="button"
              onClick={() => { setForgotMode(!forgotMode); setInfoMessage(""); setLoginError(""); }}
            >
              {forgotMode ? "Back to login" : "Forgot password?"}
            </Button>
          </Form.Group>

          <Button
            variant="primary"
            type="submit"
            className="w-100"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </Button>

          <div className="text-center mt-3">
            <span className="text-muted">Don't have an account? </span>
            <Button
              variant="link"
              className="p-0"
              style={{ textDecoration: "none" }}
              onClick={() => {
                handleClose();
                switchToRegister();
              }}
            >
              Register here
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default LoginForm;
