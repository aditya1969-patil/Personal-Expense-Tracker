import React, { useState } from "react";
import { Button, Container, Form, Alert, Card } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import apiService from "../services/api";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
      setError("Password must be 8+ chars with upper, lower, and number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    const data = await apiService.resetPassword(token, password);
    setLoading(false);
    if (data.success) setSuccess(data.message);
    else setError(data.message || "Reset failed. Please request a new link.");
  };

  return (
    <Container className="my-5" style={{ maxWidth: 480 }}>
      <Card className="p-4">
        <h3 className="text-center mb-3">Reset Password</h3>
        {error && <Alert variant="danger">{error}</Alert>}
        {success ? (
          <>
            <Alert variant="success">{success}</Alert>
            <Button variant="primary" className="w-100" onClick={() => navigate("/login")}>
              Go to Login
            </Button>
          </>
        ) : (
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Control
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Control
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </Form.Group>
            <Button variant="primary" type="submit" className="w-100" disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
            </Button>
          </Form>
        )}
      </Card>
    </Container>
  );
};

export default ResetPassword;
