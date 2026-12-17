import User from "../models/Users.js";
import jwt from "jsonwebtoken";
import { sendVerificationEmail, sendPasswordResetEmail } from "../utils/sendEmail.js";
import { hashToken, isExpired } from "../utils/tokens.js";
import { verifyGoogleIdToken, isGoogleConfigured } from "../utils/googleAuth.js";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const frontendURL = () => process.env.FRONTEND_URL || "http://localhost:5173";

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const sendTokenResponse = (user, statusCode, res) => {
  res.status(statusCode).json({
    success: true,
    token: generateToken(user._id),
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone, avatar: user.avatar },
    message: "Login successful",
  });
};

// Register: create the (unverified) user with a hashed password in DB and email
// a random verification token. The password never leaves the server.
export const registerUser = async (req, res) => {
  try {
    const { name, password, phone } = req.body;
    const email = normalizeEmail(req.body.email);
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: "All fields are required" });

    let user = await User.findOne({ email });
    if (user && user.isVerified)
      return res.status(409).json({ success: false, message: "Email already registered" });

    if (user) {
      // Registered before but never verified: refresh details + new link.
      user.name = name;
      user.password = password;
      if (phone !== undefined) user.phone = phone;
    } else {
      user = new User({ name, email, password, phone: phone || "", isVerified: false });
    }
    const rawToken = user.generateVerificationToken();
    await user.save();

    const emailSent = await sendVerificationEmail(email, rawToken);
    if (!emailSent)
      return res.status(502).json({
        success: false,
        message: "Account created but verification email could not be sent. Use resend verification.",
      });

    return res.status(200).json({
      success: true,
      message: "Verification email sent. Please check your inbox.",
    });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ success: false, message: "Email already registered" });
    console.error("Registration Error:", error.message);
    res.status(500).json({ success: false, message: "Server error during registration." });
  }
};

export const verifyEmail = async (req, res) => {
  const redirect = (status) =>
    res.redirect(`${frontendURL()}/verification-success?status=${status}`);
  try {
    const user = await User.findOne({ verificationToken: hashToken(req.params.token) });
    if (!user || isExpired(user.verificationTokenExpires)) return redirect("failed");
    if (user.isVerified) return redirect("already-verified");
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();
    return redirect("success");
  } catch (error) {
    console.error("Email Verification Error:", error.message);
    return redirect("failed");
  }
};

// Generic response either way: never reveal whether an account exists.
export const resendVerification = async (req, res) => {
  const generic = {
    success: true,
    message: "If this email is registered and not verified, a verification link has been sent.",
  };
  try {
    const email = normalizeEmail(req.body.email);
    if (email) {
      const user = await User.findOne({ email });
      if (user && !user.isVerified) {
        const rawToken = user.generateVerificationToken();
        await user.save();
        await sendVerificationEmail(email, rawToken);
      }
    }
    return res.status(200).json(generic);
  } catch (error) {
    console.error("Resend Verification Error:", error.message);
    return res.status(200).json(generic);
  }
};

export const loginUser = async (req, res) => {
  try {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);
    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email and password are required" });

    const user = await User.findOne({ email });
    if (user && !user.password && user.googleId)
      return res.status(401).json({
        success: false,
        code: "GOOGLE_ONLY_ACCOUNT",
        message: "This account uses Google sign-in. Please use Continue with Google.",
      });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: "Invalid email or password" });

    if (!user.isVerified)
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Email not verified. Please check your inbox or resend the verification email.",
      });

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error("Login Error:", error.message);
    res.status(500).json({ success: false, message: "Server error during login" });
  }
};

// Continue with Google: verify the ID token, then find-or-create the user.
// Match by googleId first, then by (Google-verified) email — linking the
// googleId to an existing account — otherwise create a verified account
// with no password. Issues the same JWT as password login.
export const googleLogin = async (req, res) => {
  try {
    if (!isGoogleConfigured())
      return res.status(503).json({
        success: false,
        message: "Google sign-in is not configured on the server.",
      });
    const credential = req.body?.credential;
    if (!credential)
      return res.status(400).json({ success: false, message: "Google credential is required." });

    let payload;
    try {
      payload = await verifyGoogleIdToken(credential);
    } catch {
      return res.status(401).json({ success: false, message: "Invalid Google sign-in. Please try again." });
    }
    const email = normalizeEmail(payload?.email);
    if (!payload?.sub || !email)
      return res.status(401).json({ success: false, message: "Invalid Google sign-in. Please try again." });
    if (payload.email_verified !== true && payload.email_verified !== "true")
      return res.status(401).json({
        success: false,
        message: "Your Google email is not verified. Please verify it with Google first.",
      });

    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        // Existing account: link Google. Google verified the email, so the
        // account counts as verified too.
        user.googleId = payload.sub;
        user.isVerified = true;
        if (!user.avatar && payload.picture) user.avatar = payload.picture;
        await user.save();
      } else {
        user = new User({
          name: payload.name || email.split("@")[0],
          email,
          googleId: payload.sub,
          avatar: payload.picture || undefined,
          isVerified: true,
        });
        await user.save();
      }
    }
    sendTokenResponse(user, 200, res);
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ success: false, message: "Account conflict. Please log in with email and password." });
    console.error("Google Login Error:", error.message);
    res.status(500).json({ success: false, message: "Server error during Google sign-in." });
  }
};

// Generic response either way: never reveal whether an account exists.
export const forgotPassword = async (req, res) => {
  const generic = {
    success: true,
    message: "If this email is registered, a password reset link has been sent.",
  };
  try {
    const email = normalizeEmail(req.body.email);
    if (email) {
      const user = await User.findOne({ email });
      if (user && user.isVerified) {
        const rawToken = user.generatePasswordResetToken();
        await user.save();
        await sendPasswordResetEmail(email, rawToken);
      }
    }
    return res.status(200).json(generic);
  } catch (error) {
    console.error("Forgot Password Error:", error.message);
    return res.status(200).json(generic);
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 8)
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    const user = await User.findOne({ passwordResetToken: hashToken(req.params.token) });
    if (!user || isExpired(user.passwordResetExpires))
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or expired. Please request a new one.",
      });
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please log in with your new password.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error.message);
    res.status(500).json({ success: false, message: "Server error during password reset." });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user)
      return res.status(401).json({ success: false, message: "User not found. Please log in again." });
    res.status(200).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
    });
  } catch (error) {
    console.error("Get User Error:", error.message);
    res.status(500).json({ success: false, message: "Server error while fetching user data" });
  }
};
