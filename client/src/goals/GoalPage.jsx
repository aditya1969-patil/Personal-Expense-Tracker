import React, { useEffect, useState } from "react";
import { Container, Button, Alert } from "react-bootstrap";
import GoalList from "./GoalList";
import AddGoalModel from "./AddGoalModel";
import Saving from "./Saving";
import apiservice from "../components/services/api.js";
import styles from "./GoalCard.module.css";

const GoalPage = () => {
  const [goals, setGoals] = useState([]);
  const [showAddGoalModel, setShowAddGoalModel] = useState(false);
  const [showSaving, setShowSaving] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const response = await apiservice.getGoals();
      
      if (response.success) {
        setGoals(response.goals || []);
      } else {
        setError(response.message || "Failed to fetch goals");
      }
    } catch (error) {
      console.error("Error fetching goals:", error);
      setError(error.message || "Failed to fetch goals");
    } finally {
      setLoading(false);
    }
  };

  const handleAddGoal = (savedGoal) => {
    setGoals((prevGoals) =>
      prevGoals.some((goal) => goal._id === savedGoal._id)
        ? prevGoals.map((goal) => (goal._id === savedGoal._id ? savedGoal : goal))
        : [savedGoal, ...prevGoals]
    );
    setShowAddGoalModel(false);
    setEditingGoal(null);
  };

  const handleDeleteGoal = async (goal) => {
    if (!window.confirm(`Delete goal "${goal.title}"?`)) return;
    const response = await apiservice.deleteGoal(goal._id);
    if (!response.success) {
      setError(response.message || "Failed to delete goal");
      return;
    }
    setGoals((prevGoals) => prevGoals.filter((g) => g._id !== goal._id));
  };
    const handleAddSaving = async (updatedGoal) => {
    setGoals(prevGoals => 
      prevGoals.map((goal) => (goal._id === updatedGoal._id ? updatedGoal : goal))
    );
    setShowSaving(false);
  };

  return (
    <Container>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="fw-bold text-center mt-3 text-white">My Ambitions</h3>
        <Button
          className={styles.addGoalButton}
          onClick={() => {
            setEditingGoal(null);
            setShowAddGoalModel(true);
          }}
        >
          Add Goal
        </Button>
      </div>

      {error && <Alert variant="danger" onClose={() => setError("")} dismissible>{error}</Alert>}
      {loading ? (
        <div className="text-center">Loading goals...</div>
      ) : (
        <GoalList
          goals={goals}
          onAddSaving={(goal) => {
            setSelectedGoal(goal);
            setShowSaving(true);
          }}
          onEdit={(goal) => {
            setEditingGoal(goal);
            setShowAddGoalModel(true);
          }}
          onDelete={handleDeleteGoal}
        />
      )}

      <AddGoalModel
        show={showAddGoalModel}
        goal={editingGoal}
        onHide={() => {
          setShowAddGoalModel(false);
          setEditingGoal(null);
        }}
        onAddGoal={handleAddGoal}
      />
      
      <Saving
        show={showSaving}
        onHide={() => setShowSaving(false)}
        goal={selectedGoal}
        onAddSaving={handleAddSaving}
      />
    </Container>
  );
};

export default GoalPage;