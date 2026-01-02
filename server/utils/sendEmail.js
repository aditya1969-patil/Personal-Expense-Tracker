// import nodemailer from "nodemailer";
// import dotenv from "dotenv";
// dotenv.config();
// const sendVerificationEmail = async (email, token) => {
//   try {
//     const backendURL = process.env.BASE_URL || "http://localhost:5000";
//     const verificationLink = `${backendURL}/api/auth/verify/${token}`;

//     // ✅ Create transporter
//     const transporter = nodemailer.createTransport({
//       service: process.env.EMAIL_SERVICE || "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     // ✅ Email template
//     const mailOptions = {
//       from: `"Spendora" <${process.env.EMAIL_USER}>`,
//       to: email,
//       subject: "Verify your Spendora Account ✨",
//       html: `
//         <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;padding:20px;border-radius:10px;">
//           <h2 style="color:#007bff;">Welcome to Spendora 🎉</h2>
//           <p>Thank you for registering with us. Please verify your email address to complete your registration.</p>
//           <p style="text-align:center;margin:30px 0;">
//             <a href="${verificationLink}" 
//                style="background-color:#007bff;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">
//               Verify Email
//             </a>
//           </p>
//           <p>If the button above doesn’t work, copy and paste this link in your browser:</p>
//           <p style="word-break:break-all;color:#333;">${verificationLink}</p>
//           <hr style="margin-top:30px;border:none;border-top:1px solid #eee;">
//           <p style="font-size:13px;color:#777;text-align:center;">
//             © ${new Date().getFullYear()} Spendora. All rights reserved.
//           </p>
//         </div>
//       `,
//     };

//     // ✅ Try sending email
//     await transporter.sendMail(mailOptions);
//     console.log(`✅ Verification email sent to: ${email}`);
//     return true; // success flag

//   } catch (error) {
//     console.error("❌ Failed to send verification email:", error.message);
//     return false; // failure flag
//   }
// };

// export default sendVerificationEmail;

import nodemailer from "nodemailer";
import dotenv from "dotenv";
import os from "os";

dotenv.config();

// ✅ Dynamically detect your local IP (for LAN / mobile testing)
function getLocalIP() {
  const networkInterfaces = os.networkInterfaces();
  for (const iface of Object.values(networkInterfaces)) {
    for (const config of iface) {
      if (config.family === "IPv4" && !config.internal) {
        return config.address;
      }
    }
  }
  return "localhost";
}

const sendVerificationEmail = async (email, token) => {
  try {
    // ✅ Auto-select backend URL
    const localIP = getLocalIP();
    const backendURL =
      process.env.NODE_ENV === "development"
        ? `http://${localIP}:5000` // e.g., 192.168.31.229
        : process.env.BASE_URL || "http://localhost:5000";

    const verificationLink = `${backendURL}/api/auth/verify/${token}`;

    // ✅ Create transporter
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // ✅ Email template
    const mailOptions = {
      from: `"Spendora" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Verify your Spendora Account ✨",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;padding:20px;border-radius:10px;">
          <h2 style="color:#007bff;">Welcome to Spendora 🎉</h2>
          <p>Thank you for registering with us. Please verify your email address to complete your registration.</p>
          <p style="text-align:center;margin:30px 0;">
            <a href="${verificationLink}" 
               style="background-color:#007bff;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">
              Verify Email
            </a>
          </p>
          <p>If the button above doesn’t work, copy and paste this link in your browser:</p>
          <p style="word-break:break-all;color:#333;">${verificationLink}</p>
          <hr style="margin-top:30px;border:none;border-top:1px solid #eee;">
          <p style="font-size:13px;color:#777;text-align:center;">
            © ${new Date().getFullYear()} Spendora. All rights reserved.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Verification email sent to: ${email}`);
    return true;
  } catch (error) {
    console.error("❌ Failed to send verification email:", error.message);
    return false;
  }
};

export default sendVerificationEmail;
