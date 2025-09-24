export const admin = (req, res, next) => {
  if (!req.user) {
    console.warn("🔐 Admin middleware: No user in request (auth middleware should run first)");
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (req.user.role === 'admin') {
    console.log(`✅ Admin access granted for user: ${req.user.name} (${req.user.email})`);
    next();
  } else {
    console.warn(`🔐 Admin access denied for user: ${req.user.name} (${req.user.email}) - Role: ${req.user.role}`);
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};
