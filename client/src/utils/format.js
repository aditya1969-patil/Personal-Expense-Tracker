// Shared money/date formatting. The user is in India: dates follow
// Asia/Kolkata (IST), money shows paise (2 decimals).

export const formatMoney = (value) =>
  `₹${(Number(value) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const round2 = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

// Today's date in IST as yyyy-mm-dd (for <input type="date"> defaults).
// toISOString() is UTC — between 12:00-5:30 AM IST it shows yesterday.
export const todayIST = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date()
  );

// Stored date -> yyyy-mm-dd in IST (edit-form value, no UTC day shift).
export const dateInputIST = (value) =>
  value
    ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
        new Date(value)
      )
    : "";

// Stored date -> readable date in IST.
export const formatDateIST = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

export const currentYearIST = () =>
  Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
    }).format(new Date())
  );

export const EXPENSE_CATEGORIES = [
  "Food", "Travel", "Shopping", "Bills", "Entertainment",
  "Healthcare", "Education", "Transportation", "Utilities", "Other",
];

export const INCOME_CATEGORIES = [
  "Salary", "Bonus", "Freelance", "Investment", "Gift", "General",
];
