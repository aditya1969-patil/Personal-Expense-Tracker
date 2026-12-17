import React from "react";
import { Alert, Col, Row } from "react-bootstrap";
import GoalCard from "./GoalCard";

const GoalList = ({ goals, onAddSaving, onEdit, onDelete }) => {
  if (!goals.length) {
    return <Alert variant="info">No goals added yet.</Alert>;
  }
  return (
    <Row>
      {goals.map((goal) => (
        <Col md={6} lg={4} key={goal._id} className="mb-4">
          <GoalCard
            goal={goal}
            onAddSaving={onAddSaving}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </Col>
      ))}
    </Row>
  );
};

export default GoalList;
