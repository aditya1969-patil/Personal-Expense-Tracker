import React, { useState, useEffect } from "react";
import { Container, Row, Col, Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import AddIncome from "../common/AddIncome";
import AddExpence from "../common/AddExpence";
import CustomCard from "../common/CustomCard";
import styles from "../common/CustomCard.module.css";
import apiService from "../services/api.js";
import GraphSummary from "../common/GraphSummary.jsx";
import { round2 } from "../../utils/format";
import { pendingTransactions } from "../../utils/outbox";

const Dashboard = () => {
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [user, setUser] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [, setRecentTransactions] = useState([]);

  const navigate = useNavigate();
  useEffect(() => {
    const token = localStorage.getItem("token");
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      storedUser = null;
    }
    if (!token) {
      navigate("/login");
      return;
    }

    const verifyToken = async () => {
      try {
        const userData = await apiService.getCurrentUser();
        setUser({
          username: userData.user?.name || storedUser?.name || "User",
          email: userData.user?.email || storedUser?.email || "",
        });
        fetchDashboardData();
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
      }
    };
    verifyToken();
  }, [navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [incomesRes, expensesRes] = await Promise.all([
        apiService.getIncomes(),
        apiService.getExpenses(),
      ]);

      // Honest failure: a server error must not look like "₹0 everywhere".
      if (!incomesRes.success || !expensesRes.success) {
        setError(
          incomesRes.message ||
            expensesRes.message ||
            "Failed to load your financial data. Please refresh the page."
        );
        return;
      }

      // Pending offline entries count too, so totals match what user entered.
      const pending = pendingTransactions();
      const totalIncome = round2(
        (incomesRes.data || []).reduce((sum, item) => sum + item.amount, 0) +
          pending.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
      );
      const totalExpenses = round2(
        (expensesRes.data || []).reduce((sum, item) => sum + item.amount, 0) +
          pending.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)
      );

      setIncome(totalIncome);
      setExpenses(totalExpenses);
      setRemaining(round2(totalIncome - totalExpenses));
      const allTransactions = [
        ...pending,
        ...(incomesRes.data?.map((item) => ({ ...item, type: "income" })) ||
          []),
        ...(expensesRes.data?.map((item) => ({ ...item, type: "expense" })) ||
          []),
      ]
        .sort(
          (a, b) => new Date(b.transactionDate) - new Date(a.transactionDate)
        )
        .slice(0, 5);

      setRecentTransactions(allTransactions);
    } catch {
      setError("Failed to load your financial data. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };
  const handleIncomeAdded = async (newIncome) => {
    if (newIncome && newIncome.amount) {
      const newIncomeAmount = round2(income + newIncome.amount);
      setIncome(newIncomeAmount);
      setRemaining(round2(newIncomeAmount - expenses));

      setRecentTransactions((prev) => [
        { ...newIncome, type: "income" },
        ...prev.slice(0, 4),
      ]);
    } else {
      await fetchDashboardData();
    }
  };

  const handleExpenseAdded = async (newExpense) => {
    if (newExpense && newExpense.amount) {
      const newExpenseAmount = round2(expenses + newExpense.amount);
      setExpenses(newExpenseAmount);
      setRemaining(round2(income - newExpenseAmount));
      setRecentTransactions((prev) => [
        { ...newExpense, type: "expense" },
        ...prev.slice(0, 4),
      ]);
    } else {
      await fetchDashboardData();
    }
  };
  if (loading) {
    return (
      <Container className="py-4">
        <div className="text-center text-light">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading your financial data...</p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-3">
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Row className="align-items-center justify-content-between my-2">
        <Col xs={12} lg={8}>
          <h4 className="text-light">
            Welcome,{" "}
            <span className="text-light fw-bold">{user?.username}</span>
          </h4>
        </Col>

        <Col xs={12} lg={4} className="text-lg-end text-start mt-2 mt-lg-0">
          <div className="d-flex flex-row justify-content-between justify-content-lg-end gap-2">
            <AddIncome onIncomeAdded={handleIncomeAdded} />
            <AddExpence onExpenseAdded={handleExpenseAdded} />
          </div>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col xs={12} md={4} className="mb-2 mb-md-0">
          <CustomCard
            title="Remaining"
            value={remaining}
            className={styles.remaining}
          />
        </Col>
        <Col xs={12} md={4} className="mb-2 mb-md-0">
          <CustomCard title="Income" value={income} className={styles.income} />
        </Col>
        <Col xs={12} md={4}>
          <CustomCard
            title="Expenses"
            value={expenses}
            className={styles.expenses}
          />
        </Col>
      </Row>
      <Row className="d-flex justify-content-center">
        <Col xs={12} md={7}>
          <GraphSummary />
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;
