import React from "react";
import styles from "./GoalCard.module.css";
import { Button, ProgressBar, Card } from "react-bootstrap";
import { formatDateIST, formatMoney } from "../utils/format";

const GoalCard = ({ goal, onAddSaving, onEdit, onDelete }) => {
  const currentAmount = goal.currentSaving || 0;
  const targetAmount = goal.targetAmount || 0;

  // Guard target=0 (old data): progress is 0, never Infinity/100%.
  // Saving beyond target caps the bar at 100%; remaining never goes negative.
  const progress =
    targetAmount > 0
      ? Math.min((currentAmount / targetAmount) * 100, 100)
      : 0;
  const remaining = Math.max(targetAmount - currentAmount, 0);

  return (
    <Card className={styles.goalCard}>
      <Card.Body>
        <Card.Title className="fw-bold">{goal.title}</Card.Title>
        {goal.description && <Card.Text>{goal.description}</Card.Text>}
        <Card.Text>
          Current Amount: {formatMoney(currentAmount)}
          <br />
          Target Amount: {formatMoney(targetAmount)} <br />
          Remaining Amount: {formatMoney(remaining)}
          {goal.deadline && (
            <>
              <br />
              Deadline: {formatDateIST(goal.deadline)}
            </>
          )}
        </Card.Text>
        <ProgressBar
          now={progress}
          label={`${progress.toFixed(1)}%`}
          className="mb-3"
        />
        <Button onClick={() => onAddSaving(goal)} className="w-100 mb-2">
          Add Saving
        </Button>
        <div className="d-flex gap-2">
          <Button
            variant="outline-primary"
            className="flex-fill"
            onClick={() => onEdit(goal)}
          >
            Edit
          </Button>
          <Button
            variant="outline-danger"
            className="flex-fill"
            onClick={() => onDelete(goal)}
          >
            Delete
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
};

export default GoalCard;
