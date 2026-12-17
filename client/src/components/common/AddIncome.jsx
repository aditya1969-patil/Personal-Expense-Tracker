import React, { useState } from "react";
import { Modal, Form, Row, Col, Button, Alert } from "react-bootstrap";
import CustomButton from "./CustomButton";
import "./AddIncome.css";
import styles from "./CustomButton.module.css";
import apiService from "../services/api";
import { INCOME_CATEGORIES, todayIST } from "../../utils/format";

const emptyForm = () => ({
  amount: "",
  description: "",
  category: "General",
  transactionDate: todayIST(),
});

const AddIncome = ({ onIncomeAdded }) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(emptyForm);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async () => {
    const { amount, description, category, transactionDate } = formData;

    if (!amount || !transactionDate) {
      setError("Please enter both amount and transaction date.");
      return;
    }
    if (Number(amount) <= 0) {
      setError("Amount must be greater than 0.");
      return;
    }
    if (!localStorage.getItem("token")) {
      setError("You must be logged in to add income.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await apiService.addIncome({
        amount: parseFloat(amount),
        description: description || "No description",
        category,
        transactionDate,
      });

      // Honest failure: keep the modal open and show the server's message.
      if (!result.success) {
        setError(result.message || "Error adding income. Try again.");
        return;
      }

      setFormData(emptyForm());
      setShowModal(false);
      if (onIncomeAdded) onIncomeAdded(result.data);
    } catch (err) {
      setError(err.message || "Error adding income. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setError("");
    setFormData(emptyForm());
  };

  return (
    <>
      <CustomButton
        text="Add Income"
        className={styles.addIncome}
        type="button"
        onClick={() => setShowModal(true)}
      />

      <Modal show={showModal} onHide={handleClose} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>Add Income</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm={4}>Amount (₹)</Form.Label>
              <Col sm={8}>
                <Form.Control
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  value={formData.amount}
                  onChange={handleChange}
                  required
                />
              </Col>
            </Form.Group>

            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm={4}>Description</Form.Label>
              <Col sm={8}>
                <Form.Control
                  type="text"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Salary, Bonus, etc."
                />
              </Col>
            </Form.Group>

            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm={4}>Category</Form.Label>
              <Col sm={8}>
                <Form.Select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  {INCOME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Form.Select>
              </Col>
            </Form.Group>

            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm={4}>Date</Form.Label>
              <Col sm={8}>
                <Form.Control
                  type="date"
                  name="transactionDate"
                  value={formData.transactionDate}
                  onChange={handleChange}
                  required
                />
              </Col>
            </Form.Group>

            <div className="d-flex justify-content-end gap-2">
              <Button variant="secondary" onClick={handleClose} disabled={loading}>
                Cancel
              </Button>
              <Button
                className="btn btn-success"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Adding..." : "Add Income"}
              </Button>
            </div>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default AddIncome;
