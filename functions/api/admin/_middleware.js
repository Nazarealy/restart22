import { requireAdmin } from '../../../lib/auth.js';

// Захищає API /api/admin/*
export const onRequest = requireAdmin;
