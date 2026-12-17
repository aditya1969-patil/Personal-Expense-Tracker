import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { createRawToken, hashToken } from "../utils/tokens.js";

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // Required for email/password accounts; Google-only accounts have none.
  password: {
    type: String,
    required: function () {
      return !this.googleId;
    },
  },
  googleId: { type: String, unique: true, sparse: true },
  avatar: { type: String },
  phone: { type: String },
  isVerified: { type: Boolean, default: false },
  // Only SHA-256 hashes of email tokens are stored; raw token lives in the link.
  verificationToken: { type: String },
  verificationTokenExpires: { type: Date },
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
  // Login JWTs issued before this time are rejected (set on password reset).
  passwordChangedAt: { type: Date },
}, { timestamps: true });

// Hash password before saving
UserSchema.pre("save", async function (next) {
  if (!this.password || !this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

UserSchema.methods.generateVerificationToken = function () {
  const token = createRawToken();
  this.verificationToken = hashToken(token);
  this.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  return token;
};

UserSchema.methods.generatePasswordResetToken = function () {
  const token = createRawToken();
  this.passwordResetToken = hashToken(token);
  this.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  return token;
};

export default mongoose.model("User", UserSchema);
