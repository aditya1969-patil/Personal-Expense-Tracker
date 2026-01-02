
import User from "../models/Users.js";
import jwt from "jsonwebtoken";
import sendVerificationEmail  from "../utils/sendEmail.js";

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
    message: statusCode === 201 ? "Registration successful" : "Login successful",
  });
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: "All fields are required" });

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ success: false, message: "Email already registered" });

    // Create token with temporary user data
    const token = jwt.sign({ name, email, password, phone }, process.env.JWT_SECRET, { expiresIn: "10m" });

    const emailSent = await sendVerificationEmail(email, token);
    if (!emailSent)
      return res.status(500).json({ success: false, message: "Failed to send verification email." });

    return res.status(200).json({
      success: true,
      message: "Verification email sent. Please check your inbox.",
    });
  } catch (error) {
    console.error("❌ Registration Error:", error);
    res.status(500).json({ success: false, message: "Server error during registration." });
  }
};

// Step 2: Verify token → Create user + show success message
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Create user now since verification is confirmed
    const existingUser = await User.findOne({ email: decoded.email });
    if (existingUser) {
      return res.send(`
        <div style="font-family: Arial; text-align: center; margin-top: 100px;">
          <h2 style="color: #ffc107;">Email already verified!</h2>
          <a href="${process.env.FRONTEND_URL}/login"
             style="padding: 10px 20px; background: #007bff; color: #fff; border-radius: 5px;
                    text-decoration: none; display: inline-block; margin-top: 15px;">
            Go to Login
          </a>
        </div>
      `);
    }

    const user = new User({
      name: decoded.name,
      email: decoded.email,
      password: decoded.password,
      phone: decoded.phone || "",
      isVerified: true,
    });

    await user.save();

    // Show a success page
    return res.send(`
      <div style="font-family: Arial; text-align: center; padding: 60px;">
        <h1 style="color: #28a745;">🎉 Verification Successful!</h1>
        <p style="font-size: 18px;">Your account has been created successfully.</p>
        <a href="${process.env.FRONTEND_URL}/login"
           style="padding: 10px 20px; background: #007bff; color: white;
           border-radius: 5px; text-decoration: none; margin-top: 20px; display: inline-block;">
          Go to Login
        </a>
      </div>
    `);
  } catch (error) {
    console.error("Email Verification Error:", error);
    res.status(400).send(`
      <div style="font-family: Arial; text-align: center; margin-top: 100px;">
        <h1 style="color: red;">Verification Failed or Link Expired</h1>
      </div>
    `);
  }
};


export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    // Block login if email not verified
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Email not verified. Please check your inbox.",
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error("Get User Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching user data",
    });
  }
};
