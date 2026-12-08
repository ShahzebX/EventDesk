import { Router } from "express";

const router = Router();

router.post("/register", (req, res) => {
  // TODO: Validate input, hash password, create user, issue tokens
  res.status(501).json({ message: "Not implemented" });
});

router.post("/login", (req, res) => {
  // TODO: Verify credentials, issue access and refresh tokens
  res.status(501).json({ message: "Not implemented" });
});

router.post("/refresh", (req, res) => {
  // TODO: Verify refresh token and rotate tokens
  res.status(501).json({ message: "Not implemented" });
});

router.post("/logout", (req, res) => {
  // TODO: Revoke refresh token
  res.status(501).json({ message: "Not implemented" });
});

export default router;
