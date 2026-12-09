// =====================================================================
// demoAdmin.ts: the admin account npm run db:reset creates for grading
// =====================================================================
// Only the bcrypt hash is stored here, so the repo never contains the
// password. The password is shared privately (Canvas submission).
// ---------------------------------------------------------------------

export const demoAdmin = {
  username: "instructor",
  email: "instructor@example.com",
  passwordHash: "$2b$10$4OZzoXw/K.KmcIbUfYBqsurxyCRMUgo99RLcIED6WR1G8oDW5tpie",
};
