import React, { useState } from "react";
import { Modal, Form, Button } from "react-bootstrap";
import apiservice from "../components/services/api.js";


const AddGoalModel = ({ show, onHide, onAddGoal }) => {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await apiservice.addGoal({
        title,
        targetAmount: parseFloat(targetAmount),
        deadline: targetDate,
      });
      if (response.success) {
        alert("Goal added successfully");
        onAddGoal(response.goal);
        setTitle("");
        setTargetAmount("");
        setTargetDate("");
        onHide();
      }
    } catch (error) {

      setError(error.response?.data?.message || "Failed to add goal");
    } finally {
      setLoading(false);
    }
  }
    const handleClose = () => {
      setTitle("");
      setTargetAmount("");
      setTargetDate("");
      setError("");
      onHide();
    
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Add New Goal</Modal.Title>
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
            <Form.Label>Target Amount (₹)</Form.Label>
            <Form.Control
              type="number"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              min="1"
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
              min={new Date().toISOString().split("T")[0]}
              disabled={loading}
            />
          </Form.Group>

          <Button type="submit" className="w-100" disabled={loading}>
            {loading ? "Adding Goal..." : "Add Goal"}
          </Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default AddGoalModel;
