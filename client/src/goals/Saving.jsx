import React, { useState } from "react";
import { Form, Modal, Button, Alert } from "react-bootstrap";
import apiservice from "../components/services/api.js";

const Saving = ({ show, onHide, goal, onAddSaving }) => {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!goal || !goal._id) {
      setError("No goal selected");
      return;
    }
    if (Number(amount) <= 0) {
      setError("Amount must be greater than 0.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await apiservice.addSavingToGoal(
        goal._id,
        parseFloat(amount)
      );

      if (response.success) {
        onAddSaving(response.goal);
        handleClose();
      } else {
        setError(response.message || "Failed to add saving");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to add saving");
    } finally {
      setLoading(false);
    }
  };
  const handleClose = () => {
    setAmount("");
    setNote("");
    setError("");
    onHide();
  };

  if (!goal) {
    return null;
  }

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Add Saving for {goal.title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <Form onSubmit={handleSubmit}>
          <Form.Group>
            <Form.Label>Amount (₹)</Form.Label>
            <Form.Control
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0.01"
              step="0.01"
              disabled={loading}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Note (optional)</Form.Label>
            <Form.Control
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={loading}
            />
          </Form.Group>

          <Button type="submit" className="w-100" disabled={loading}>
            {loading ? "Adding Saving..." : "Add Saving"}
          </Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default Saving;
