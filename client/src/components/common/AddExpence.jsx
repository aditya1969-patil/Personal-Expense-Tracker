import React, { useState } from "react";
import { Modal, Row, Col, Form, Button, Alert } from "react-bootstrap";
import CustomButton from "./CustomButton";
import styles from "./CustomButton.module.css";
import "./AddIncome.css";
import apiService from "../services/api";
import { EXPENSE_CATEGORIES, todayIST } from "../../utils/format";

const emptyForm = () => ({
  amount: "",
  description: "",
  category: "",
  customCategory: "",
  transactionDate: todayIST(),
});

const AddExpence = ({ onExpenseAdded }) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(emptyForm);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { amount, description, category, customCategory, transactionDate } = formData;

    if (!amount || !transactionDate || !category) {
      setError("Please fill all required fields.");
      return;
    }
    if (Number(amount) <= 0) {
      setError("Amount must be greater than 0.");
      return;
    }
    if (category === "Other" && !customCategory.trim()) {
      setError("Please enter your custom category.");
      return;
    }
    if (!localStorage.getItem("token")) {
      setError("You must be logged in to add expenses.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await apiService.addExpense({
        amount: parseFloat(amount),
        description: description || "No description",
        category,
        customCategory: category === "Other" ? customCategory.trim() : undefined,
        transactionDate,
      });

      // Honest failure: keep the modal open and show the server's message.
      if (!result.success) {
        setError(result.message || "Error adding expense. Try again.");
        return;
      }

      setFormData(emptyForm());
      setShowModal(false);
      if (onExpenseAdded) onExpenseAdded(result.data);
    } catch (err) {
      setError(err.message || "Error adding expense. Try again.");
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
        text="Add Expense"
        className={styles.addExpense}
        onClick={() => setShowModal(true)}
      />

      <Modal show={showModal} onHide={handleClose} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>Add Expense</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit}>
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
                  <option value="" disabled>-- Select Category --</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Form.Select>
              </Col>
            </Form.Group>

            {formData.category === "Other" && (
              <Form.Group as={Row} className="mb-3">
                <Form.Label column sm={4}>Custom Category</Form.Label>
                <Col sm={8}>
                  <Form.Control
                    type="text"
                    name="customCategory"
                    placeholder="e.g. Pets, Gifts"
                    value={formData.customCategory}
                    onChange={handleChange}
                    required
                  />
                </Col>
              </Form.Group>
            )}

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

            <div className="d-flex justify-content-end">
              <Button className="btn btn-danger" type="submit" disabled={loading}>
                {loading ? "Adding..." : "Add Expense"}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default AddExpence;
