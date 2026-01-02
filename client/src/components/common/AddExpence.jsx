import React, { useState } from "react";
import { Modal, Row, Col, Form, Button, Alert } from "react-bootstrap";
import CustomButton from "./CustomButton";
import styles from "./CustomButton.module.css";
import "./AddIncome.css";
import apiService from "../services/api";

const AddExpence = ({ onExpenseAdded }) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    amount: "",
    description: "",
    category: "",
    transactionDate: new Date().toISOString().split('T')[0],
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { amount, description, category, transactionDate } = formData;

    if (!amount || !transactionDate || !category) {
      setError("Please fill all required fields.");
      return;
    }
    
    const token = localStorage.getItem('token');
    if (!token) {
      setError("You must be logged in to add expenses.");
      return;
    }

    setLoading(true);

    try {
      await apiService.addExpense({
        amount: parseFloat(amount),
        description: description || "No description",
        category: category,
        transactionDate,
      });

      setFormData({
        amount: "",
        description: "",
        category: "",
        transactionDate: new Date().toISOString().split('T')[0],
      });

      setShowModal(false);
      if (onExpenseAdded) {
        onExpenseAdded();
      }

    } catch (error) {
      setError(error.message || "Error adding expense. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setError("");
    setFormData({
      amount: "",
      description: "",
      category: "",
      transactionDate: new Date().toISOString().split('T')[0],
    });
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
                  <option value="Food">Food</option>
                  <option value="Travel">Travel</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Bills">Bills</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Education">Education</option>
                  <option value="Other">Other</option>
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