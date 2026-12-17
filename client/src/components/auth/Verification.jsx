import React, { useState } from "react";
import { Button, Container, Form, Alert } from "react-bootstrap";
import { useNavigate, useLocation } from "react-router-dom";
import apiService from "../services/api";

const Verification = () => {
  const navigate = useNavigate();
  const { search } = useLocation();
  const status = new URLSearchParams(search).get("status");
  const [email, setEmail] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const messages = {
    success: "Your account has been verified successfully!",
    "already-verified": "Your email is already verified!",
    failed: "Verification failed or link expired. Request a new link below.",
  };

  const handleResend = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = await apiService.resendVerification(email);
    setLoading(false);
    setResendMessage(data.message || "If this email is registered, a new link has been sent.");
  };

  return (
    <Container className="text-center my-5" style={{ maxWidth: 520 }}>
      <h2>
        {status === "success"
          ? "Email Verified Successfully"
          : status === "failed"
          ? "Verification Failed"
          : "Already Verified"}
      </h2>
      <p>{messages[status] || "You can now log in to your account."}</p>
      {status === "failed" && (
        <Form onSubmit={handleResend} className="my-4">
          {resendMessage && <Alert variant="info">{resendMessage}</Alert>}
          <Form.Control
            type="email"
            placeholder="Your registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mb-2"
          />
          <Button variant="outline-primary" type="submit" disabled={loading}>
            {loading ? "Sending..." : "Resend verification email"}
          </Button>
        </Form>
      )}
      <Button variant="primary" onClick={() => navigate("/login")}>
        Go to Login
      </Button>
    </Container>
  );
};

export default Verification;
