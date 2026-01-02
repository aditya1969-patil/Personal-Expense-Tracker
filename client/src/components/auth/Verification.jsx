import React from "react";
import { Button, Container } from "react-bootstrap";
import { useNavigate, useLocation } from "react-router-dom";

const Verification = () => {
  const navigate = useNavigate();
  const { search } = useLocation();
  const status = new URLSearchParams(search).get("status");

  const messages = {
    success: "Your account has been verified successfully!",
    "already-verified": "Your email is already verified!",
    failed: "Verification failed or link expired.",
  };

  return (
    <Container className="text-center my-5">
      <h2>
        {status === "success"
          ? "Email Verified Successfully"
          : status === "failed"
          ? "Verification Failed"
          : "Already Verified"}
      </h2>
      <p>{messages[status] || "You can now log in to your account."}</p>
      <Button variant="primary" onClick={() => navigate("/login")}>
        Go to Login
      </Button>
    </Container>
  );
};

export default Verification;
