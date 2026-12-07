
import { Router } from 'express';

import {
  authenticate,
  allowRoles
} from '../middleware/auth.js';

import {
  masters,
  pendingUsers,
  decideUser,
  dashboard,
  listUsers,
  exportPosts
} from '../controllers/adminController.js';

const r = Router();

// ======================================
// PUBLIC ROUTES
// ======================================

// Public master data for registration dropdowns
r.get('/masters', masters);

// ======================================
// PROTECTED ROUTES
// ======================================

// Authentication required for all routes below
r.use(authenticate);

// Dashboard
r.get('/dashboard', dashboard);

// User management
r.get('/users', listUsers);

// Export posts
r.get('/reports/posts.csv', exportPosts);

// District Admin only
r.get(
  '/pending-users',
  allowRoles('district_admin'),
  pendingUsers
);

r.patch(
  '/users/:id/decision',
  allowRoles('district_admin'),
  decideUser
);

export default r;
