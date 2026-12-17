import nodemailer from "nodemailer";
import dotenv from "dotenv";
import os from "os";

dotenv.config();

function getLocalIP() {
  const networkInterfaces = os.networkInterfaces();
  for (const iface of Object.values(networkInterfaces)) {
    for (const config of iface) {
      if (config.family === "IPv4" && !config.internal) return config.address;
    }
  }
  return "localhost";
}

const backendURL = () =>
  process.env.NODE_ENV === "development"
    ? `http://${getLocalIP()}:5000`
    : process.env.BASE_URL || "http://localhost:5000";

const frontendURL = () => process.env.FRONTEND_URL || "http://localhost:5173";

const sendMail = async ({ to, subject, html }) => {
  // Tests / local dev without mail credentials: pretend success, send nothing.
  if (process.env.EMAIL_DISABLED === "1") return true;
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
    await transporter.sendMail({
      from: `"Spendora" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error("Failed to send email:", error.message);
    return false;
  }
};

const emailShell = (heading, body, buttonText, link) => `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;padding:20px;border-radius:10px;">
    <h2 style="color:#007bff;">${heading}</h2>
    <p>${body}</p>
    <p style="text-align:center;margin:30px 0;">
      <a href="${link}" style="background-color:#007bff;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">${buttonText}</a>
    </p>
    <p>If the button above doesn't work, copy and paste this link in your browser:</p>
    <p style="word-break:break-all;color:#333;">${link}</p>
    <hr style="margin-top:30px;border:none;border-top:1px solid #eee;">
    <p style="font-size:13px;color:#777;text-align:center;">© ${new Date().getFullYear()} Spendora. All rights reserved.</p>
  </div>`;

export const sendVerificationEmail = async (email, token) => {
  const link = `${backendURL()}/api/auth/verify/${token}`;
  return sendMail({
    to: email,
    subject: "Verify your Spendora Account ✨",
    html: emailShell(
      "Welcome to Spendora 🎉",
      "Thank you for registering with us. Please verify your email address to complete your registration. This link is valid for 24 hours.",
      "Verify Email",
      link
    ),
  });
};

export const sendPasswordResetEmail = async (email, token) => {
  const link = `${frontendURL()}/reset-password/${token}`;
  return sendMail({
    to: email,
    subject: "Reset your Spendora password",
    html: emailShell(
      "Password reset",
      "We received a request to reset your Spendora password. This link is valid for 1 hour. If you did not request this, ignore this email.",
      "Reset Password",
      link
    ),
  });
};

export default sendVerificationEmail;
