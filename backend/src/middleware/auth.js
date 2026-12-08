export function authenticate(req, res, next) {
  // TODO: Verify JWT access token, check active/non-deleted user, and attach req.user
  res.status(501).json({ message: "authenticate middleware not implemented" });
}

export function authorize(...roles) {
  return (req, res, next) => {
    // TODO: Check req.user?.role against allowed roles
    res.status(501).json({ message: "authorize middleware not implemented" });
  };
}
