import React, { useEffect, useState } from "react";
import { Container, Button, Alert } from "react-bootstrap";
import GoalList from "./GoalList";
import AddGoalModel from "./AddGoalModel";
import Saving from "./Saving";
import apiservice from "../components/services/api.js";
import styles from "./Goalcard.module.css";

const GoalPage = () => {
  const [goals, setGoals] = useState([]);
  const [showAddGoalModel, setShowAddGoalModel] = useState(false);
  const [showSaving, setShowSaving] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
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

  const handleAddGoal = (newGoal) => {
    setGoals(prevGoals => {
      const updatedGoals = [...prevGoals, newGoal];
      return updatedGoals;
    });
    setShowAddGoalModel(false);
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
        <Button className={styles.addGoalButton} onClick={() => setShowAddGoalModel(true)}>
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
          onGoalUpdate={fetchGoals}
        />
      )}

      <AddGoalModel
        show={showAddGoalModel}
        onHide={() => setShowAddGoalModel(false)}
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