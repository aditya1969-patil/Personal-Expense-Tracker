import mongoose from "mongoose";

export const isValidId = (id) => mongoose.Types.ObjectId.isValid(String(id ?? ""));

// Map Mongoose validation/cast failures to a clean 400 instead of a 500.
export const sendValidationError = (res, error, fallbackMessage) => {
  if (error?.name === "ValidationError") {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({ success: false, message: messages.join(", ") });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid id or field value" });
  }
  return null;
};

export const parseValidDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
