import jwt from "jsonwebtoken";
import User from "../models/Users.js";

export const authenticate = async (req, res, next) => {
  try {
    // 1️⃣ Extract token from Authorization header
    const authHeader = req.header("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Token missing or malformed.",
      });
    }

    const token = authHeader.replace("Bearer ", "").trim();

    // 2️⃣ Verify token using secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3️⃣ Fetch user details excluding password
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token. User not found.",
      });
    }

    // Tokens issued before a password reset are no longer valid.
    if (
      user.passwordChangedAt &&
      decoded.iat * 1000 < new Date(user.passwordChangedAt).getTime()
    ) {
      return res.status(401).json({
        success: false,
        message: "Password was changed. Please log in again.",
      });
    }

    // 4️⃣ Attach user to request for next middleware or controller
    req.user = user;
    next();

  } catch (error) {
    console.error("🔒 Auth Middleware Error:", error);

    // Handle specific JWT errors
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again.",
      });
    }

    // Handle all other errors
    return res.status(500).json({
      success: false,
      message: "Authentication failed due to server error.",
    });
  }
};