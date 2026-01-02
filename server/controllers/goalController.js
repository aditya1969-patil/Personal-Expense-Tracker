import Goal from "../models/Goal.js";

export const addGoal = async (req, res) => {
  try {
    const { title, description, targetAmount, deadline } = req.body;
    const userId = req.user.id; // 

    const goal = new Goal({
      userId,
      title,
      description,
      targetAmount,
      deadline,
    });

    await goal.save();
    res.status(201).json({ success: true, message: "Goal created", goal });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getGoals = async (req, res) => {
  try {
    const userId = req.user.id;
    const goals = await Goal.find({ userId }).sort({ createdAt: -1 });
    res.json({ success: true, goals });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const addSavingToGoal = async (req, res) => {
  try {
    const { goalId, amount } = req.body;
    const goal = await Goal.findById(goalId);

    if (!goal) return res.status(404).json({ success: false, message: "Goal not found" });

    goal.currentSaving += amount;
    await goal.save();

    res.json({
      success: true,
      message: "Saving added successfully",
      goal,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteGoal = async (req, res) => {
  try {
    const { id } = req.params;
    await Goal.findByIdAndDelete(id);
    res.json({ success: true, message: "Goal deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
