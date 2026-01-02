import React, { useState } from "react";
import { Modal, Form, Row, Col, Button, Alert } from "react-bootstrap";
import CustomButton from "./CustomButton";
import "./AddIncome.css";
import styles from "./CustomButton.module.css";
import apiService from "../services/api";

const AddIncome = ({ onIncomeAdded }) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    amount: "",
    description: "",
    transactionDate: new Date().toISOString().split("T")[0],
  });

  const handleChange = (e) => {

    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (error) setError("");
  };

  const handleSubmit = async () => {
   
    const { amount, description, transactionDate } = formData;

    if (!amount || !transactionDate) {
      setError("Please enter both amount and transaction date.");
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      setError("You must be logged in to add income.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await apiService.addIncome({
        amount: parseFloat(amount),
        description: description || "No description",
        transactionDate,
        type: "income",
      });
      setFormData({
        amount: "",
        description: "",
        transactionDate: new Date().toISOString().split("T")[0],
      });
      setShowModal(false); 
      if (onIncomeAdded) {
        onIncomeAdded();
      }
    } catch (err) {
      setError(err.message);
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
      transactionDate: new Date().toISOString().split("T")[0],
    });
  };

  return (
    <>
      <CustomButton
        text="Add Income"
        className={styles.addIncome}
        type='button'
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
              <Form.Label column sm={4}>
                Amount (₹)
              </Form.Label>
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
              <Form.Label column sm={4}>
                Description
              </Form.Label>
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
              <Form.Label column sm={4}>
                Date
              </Form.Label>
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
              <Button
                variant="secondary"
                onClick={handleClose}
                disabled={loading}
              >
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
