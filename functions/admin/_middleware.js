import { requireAdmin } from '../../lib/auth.js';

// Захищає сторінки /admin/*
export const onRequest = requireAdmin;
