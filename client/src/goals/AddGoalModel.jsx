import React, { useEffect, useState } from "react";
import { Modal, Form, Button, Alert } from "react-bootstrap";
import apiservice from "../components/services/api.js";
import { dateInputIST, todayIST } from "../utils/format";

// Used for both Add and Edit (pass `goal` to edit).
const AddGoalModel = ({ show, onHide, onAddGoal, goal = null }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = Boolean(goal?._id);

  useEffect(() => {
    if (show) {
      setTitle(goal?.title || "");
      setDescription(goal?.description || "");
      setTargetAmount(goal?.targetAmount ?? "");
      setTargetDate(goal?.deadline ? dateInputIST(goal.deadline) : "");
      setError("");
    }
  }, [show, goal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Number(targetAmount) <= 0) {
      setError("Target amount must be greater than 0.");
      return;
    }
    if (!targetDate) {
      setError("Please select a target date.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        targetAmount: parseFloat(targetAmount),
        deadline: targetDate,
      };
      const response = isEdit
        ? await apiservice.updateGoal(goal._id, payload)
        : await apiservice.addGoal(payload);

      if (!response.success) {
        setError(response.message || "Failed to save goal");
        return;
      }
      onAddGoal(response.goal);
      onHide();
    } catch (err) {
      setError(err.message || "Failed to save goal");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError("");
    onHide();
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{isEdit ? "Edit Goal" : "Add New Goal"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Goal Title</Form.Label>
            <Form.Control
              type="text"
              placeholder="eg., Buy a Bike"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Description (optional)</Form.Label>
            <Form.Control
              type="text"
              placeholder="eg., For daily office travel"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Target Amount (₹)</Form.Label>
            <Form.Control
              type="number"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              min="0.01"
              step="0.01"
              disabled={loading}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Target Date</Form.Label>
            <Form.Control
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              min={todayIST()}
              disabled={loading}
              required
            />
          </Form.Group>

          <Button type="submit" className="w-100" disabled={loading}>
            {loading ? "Saving..." : isEdit ? "Save Changes" : "Add Goal"}
          </Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default AddGoalModel;
