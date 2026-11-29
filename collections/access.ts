import type { Access, FieldAccess } from "payload";

type RoleUser = { role?: string | null } | null | undefined;

export const isAdmin = (user: RoleUser) => user?.role === "admin";
export const signedIn: Access = ({ req }) => Boolean(req.user);
export const adminOnly: Access = ({ req }) => isAdmin(req.user);
export const adminOnlyField: FieldAccess = ({ req }) => isAdmin(req.user);

/* Viewers can open everything in the admin and change nothing: for outside
   reviewers (owner 2026-11-24). Everyone else signed in can edit. */
export const isViewer = (user: RoleUser) => user?.role === "viewer";
export const canEdit: Access = ({ req }) => Boolean(req.user) && !isViewer(req.user);
