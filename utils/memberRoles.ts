import type { GroupMember } from "../hooks/useGroups";


// US 10 and Demote an admin — which role buttons a row of the members screen shows.
// The backend checks the same rules; these only keep buttons off rows where they would be refused.

type Viewer = Pick<GroupMember, "role"> | undefined;
type Row = Pick<GroupMember, "role" | "isMe">;

const isAdminRole = (role: GroupMember["role"] | undefined) => role === "creator" || role === "admin";


// US 10: an admin (or the creator) can make a regular member an admin
export function canPromote(viewer: Viewer, row: Row): boolean {
	return isAdminRole(viewer?.role) && row.role === "member";
}

// Demote an admin: an admin (or the creator) can make another admin a regular member.
// AC-03: never the Group Creator, whose row is "creator", not "admin". Never your own row.
// A row that qualifies is an admin besides you, so the group has more than one admin (AC-01).
export function canDemote(viewer: Viewer, row: Row): boolean {
	return isAdminRole(viewer?.role) && row.role === "admin" && !row.isMe;
}

// The one role change a row allows on the members screen (a long press opens it), or null for none.
// The two never overlap: a row is a regular member, an admin, or the creator.
export function roleChangeFor(viewer: Viewer, row: Row): "promote" | "demote" | null {
	return canPromote(viewer, row) ? "promote" : canDemote(viewer, row) ? "demote" : null;
}
