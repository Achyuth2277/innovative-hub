const jwt = require("jsonwebtoken");

/* ================= AUTH MIDDLEWARE ================= */
const auth = (req, res, next) => {
  const token = req.header("Authorization")?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // must contain id + role
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token is not valid" });
  }
};

/* ================= ROLE MIDDLEWARE ================= */
const allow = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
};

module.exports = { auth, allow };