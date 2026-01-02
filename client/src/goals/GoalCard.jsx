// import React from "react";
// import styles from "./GoalCard.module.css";
// import { Button, ProgressBar, Card } from "react-bootstrap";

// const GoalCard = ({ goal, onAddSaving }) => {
//   const progress = Math.min(
//     (goal.currentAmount / goal.targetAmount) * 100,
//     100
//   );
//   return (
//     <Card className={styles.goalCard}>
//       <Card.Body>
//         <Card.Title className="fw-bold">{goal.title}</Card.Title>
//         <Card.Text>
//           Current Amount: ₹{goal.currentAmount.toLocaleString()}
//           <br />
//           Target Amount: ₹{goal.targetAmount.toLocaleString()} <br />
//           Remaining Amount: ₹
//           {(goal.targetAmount - goal.currentAmount).toLocaleString()}
//         </Card.Text>
//         <ProgressBar
//           now={progress}
//           label={`${progress.toFixed(1)}%`}
//           className="mb-3"
//         />
//         <Button onClick={() => onAddSaving(goal)} className="w-100">
//           Add Saving
//         </Button>
//       </Card.Body>
//     </Card>
//   );
// };

// export default GoalCard;


import React from "react";
import styles from "./GoalCard.module.css";
import { Button, ProgressBar, Card } from "react-bootstrap";

const GoalCard = ({ goal, onAddSaving }) => {
  const currentAmount = goal.currentSaving || 0;
  const targetAmount = goal.targetAmount || 0;
  
  const progress = Math.min(
    (currentAmount / targetAmount) * 100,
    100
  );
  
  return (
    <Card className={styles.goalCard}>
      <Card.Body>
        <Card.Title className="fw-bold">{goal.title}</Card.Title>
        <Card.Text>
          Current Amount: ₹{currentAmount.toLocaleString()}
          <br />
          Target Amount: ₹{targetAmount.toLocaleString()} <br />
          Remaining Amount: ₹
          {(targetAmount - currentAmount).toLocaleString()}
        </Card.Text>
        <ProgressBar
          now={progress}
          label={`${progress.toFixed(1)}%`}
          className="mb-3"
        />
        <Button onClick={() => onAddSaving(goal)} className="w-100">
          Add Saving
        </Button>
      </Card.Body>
    </Card>
  );
};

export default GoalCard;