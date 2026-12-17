import Goal from "../models/Goal.js";
import { parsePositiveAmount, round2 } from "../utils/money.js";
import { isValidId, parseValidDate, sendValidationError } from "../utils/validate.js";

// Shared validation for create/edit. Returns { error } or { values }.
const validateGoalInput = (body, { partial = false } = {}) => {
  const values = {};

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) return { error: "Goal title is required" };
    values.title = title;
  }
  if (body.description !== undefined) {
    values.description =
      typeof body.description === "string" ? body.description.trim() : "";
  }
  if (!partial || body.targetAmount !== undefined) {
    const targetAmount = parsePositiveAmount(body.targetAmount);
    if (targetAmount === null)
      return { error: "Target amount must be a number greater than 0" };
    values.targetAmount = targetAmount;
  }
  if (!partial || body.deadline !== undefined) {
    const deadline = parseValidDate(body.deadline);
    if (!deadline) return { error: "A valid deadline date is required" };
    // Compare by calendar day so "today" is allowed.
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (deadline < startOfToday)
      return { error: "Deadline cannot be in the past" };
    values.deadline = deadline;
  }
  return { values };
};

export const addGoal = async (req, res) => {
  try {
    const { error, values } = validateGoalInput(req.body ?? {});
    if (error) return res.status(400).json({ success: false, message: error });

    const goal = new Goal({ userId: req.user.id, currentSaving: 0, ...values });
    await goal.save();
    res.status(201).json({ success: true, message: "Goal created", goal });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Add Goal Error:", error);
    res.status(500).json({ success: false, message: "Failed to create goal" });
  }
};

export const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, goals });
  } catch (error) {
    console.error("Get Goals Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch goals" });
  }
};

export const updateGoal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid goal id" });

    const { error, values } = validateGoalInput(req.body ?? {}, { partial: true });
    if (error) return res.status(400).json({ success: false, message: error });
    if (Object.keys(values).length === 0)
      return res.status(400).json({ success: false, message: "Nothing to update" });

    // Scoped by userId: another user's goal is simply "not found".
    const goal = await Goal.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      values,
      { new: true, runValidators: true }
    );
    if (!goal)
      return res.status(404).json({ success: false, message: "Goal not found" });

    res.json({ success: true, message: "Goal updated", goal });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Update Goal Error:", error);
    res.status(500).json({ success: false, message: "Failed to update goal" });
  }
};

export const addSavingToGoal = async (req, res) => {
  try {
    const { goalId, amount } = req.body ?? {};
    if (!isValidId(goalId))
      return res.status(400).json({ success: false, message: "Invalid goal id" });

    const saving = parsePositiveAmount(amount);
    if (saving === null)
      return res
        .status(400)
        .json({ success: false, message: "Saving amount must be greater than 0" });

    // Scoped by userId: another user's goal is simply "not found" (IDOR fix).
    const goal = await Goal.findOne({ _id: goalId, userId: req.user.id });
    if (!goal)
      return res.status(404).json({ success: false, message: "Goal not found" });

    // Saving beyond the target is allowed (real money saved); the UI caps
    // progress display at 100% and shows remaining as 0.
    goal.currentSaving = round2((goal.currentSaving || 0) + saving);
    await goal.save();

    res.json({ success: true, message: "Saving added successfully", goal });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Add Saving Error:", error);
    res.status(500).json({ success: false, message: "Failed to add saving" });
  }
};

export const deleteGoal = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid goal id" });

    // Scoped by userId: another user's goal is simply "not found" (IDOR fix).
    const goal = await Goal.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!goal)
      return res.status(404).json({ success: false, message: "Goal not found" });

    res.json({ success: true, message: "Goal deleted" });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Delete Goal Error:", error);
    res.status(500).json({ success: false, message: "Failed to delete goal" });
  }
};
