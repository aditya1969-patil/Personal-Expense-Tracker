import React, { useState } from "react";
import { Modal, Form, Button, Alert } from "react-bootstrap";
import apiService from "../services/api.js";
import GoogleButton from "./GoogleButton";

const Registration = ({ show, handleClose, switchToLogin, onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    terms: false,
  });

  const [errors, setErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState("");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePassword = (password) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
  const validatePhone = (phone) => phone === "" || /^\d{10}$/.test(phone);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;
    setFormData({ ...formData, [name]: newValue });

    if (name === "password") {
      if (value.length < 8) setPasswordStrength("Weak");
      else if (validatePassword(value)) setPasswordStrength("Strong");
      else setPasswordStrength("Medium");
    }

    if (errors[name]) setErrors({ ...errors, [name]: "" });
    if (serverError) setServerError("");
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required.";
    if (!validateEmail(formData.email))
      newErrors.email = "Enter a valid email.";
    if (!validatePassword(formData.password))
      newErrors.password =
        "Password must be 8+ chars with upper, lower, and number.";
    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match.";
    if (!validatePhone(formData.phone))
      newErrors.phone = "Invalid phone number.";
    if (!formData.terms) newErrors.terms = "You must agree to continue.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleReset = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      terms: false,
    });
    setPasswordStrength("");
    setErrors({});
    setServerError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setServerError("");
    setSuccessMessage("");

    try {
      const response = await apiService.request("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone || undefined,
        }),
      });

      if (response.success) {
        setSuccessMessage(
          "Verification link sent! Please check your email to complete registration."
        );
        setTimeout(() => {
          handleReset();
        }, 5000);
      } else {
        const msg = response.message?.toLowerCase() || "";
        if (msg.includes("email already")) {
          setServerError(
            "This email is already registered. Please login instead."
          );
        } else if (msg.includes("verification")) {
          setServerError(
            "Failed to send verification email. Please try again later."
          );
        } else {
          setServerError(
            response.message || "Registration failed. Try again later."
          );
        }
      }
    } catch (err) {
      console.error("Registration Error:", err);
      setServerError("Something went wrong. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Create Account</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {serverError && <Alert variant="danger">{serverError}</Alert>}
        {successMessage && <Alert variant="success">{successMessage}</Alert>}

        <GoogleButton onSuccess={onLoginSuccess} text="signup_with" />

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Control
              type="text"
              name="name"
              placeholder="Full name"
              value={formData.name}
              onChange={handleChange}
              isInvalid={!!errors.name}
            />
            <Form.Control.Feedback type="invalid">
              {errors.name}
            </Form.Control.Feedback>
          </Form.Group>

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
            <Form.Text
              className={
                passwordStrength === "Strong"
                  ? "text-success"
                  : passwordStrength === "Medium"
                  ? "text-warning"
                  : "text-danger"
              }
            >
              Strength: {passwordStrength}
            </Form.Text>
            <Form.Control.Feedback type="invalid">
              {errors.password}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Control
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              isInvalid={!!errors.confirmPassword}
            />
            <Form.Control.Feedback type="invalid">
              {errors.confirmPassword}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Control
              type="text"
              name="phone"
              placeholder="Phone (optional)"
              value={formData.phone}
              onChange={handleChange}
              isInvalid={!!errors.phone}
            />
            <Form.Control.Feedback type="invalid">
              {errors.phone}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              name="terms"
              label="I agree to Terms & Privacy"
              checked={formData.terms}
              onChange={handleChange}
              isInvalid={!!errors.terms}
            />
            <Form.Control.Feedback type="invalid">
              {errors.terms}
            </Form.Control.Feedback>
          </Form.Group>

          <div className="d-flex justify-content-between align-items-center">
            <Button variant="secondary" onClick={handleReset}>
              Reset
            </Button>

            <Button
              variant="primary"
              type="submit"
              disabled={!formData.terms || loading}
            >
              {loading ? "Registering..." : "Register"}
            </Button>
          </div>

          <div className="text-center mt-3">
            <Button
              variant="link"
              onClick={switchToLogin}
              style={{ textDecoration: "none" }}
            >
              Already have an account? Login
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default Registration;
