import type { Href } from "expo-router";

import { groupEntryHref } from "../hooks/useGroup";


// US 18 AC-02 — where tapping an "items added" notification goes.
//
// The backend sends one notification per recipient, with (see services/pushNotifications.js):
//   data: { type: "items_added", groupId, groupName, myRole, memberCount }
// This turns that into the same route the Home screen uses to open a group, so the group opens
// exactly as if the user had tapped it there. Anything unexpected returns null: the app then
// ignores the tap instead of opening a wrong screen.
//
// US 21 AC-02 — the "list completed" notification has the same data with type "list_completed",
// and opens the same group screen.
//
// US 17 — the "item not found" notification carries the same group data with type
// "item_not_found", and opens the same group screen, where the item is marked.
//
// US 19, US 20 — "item removed" and "item modified" carry the same group data and open the group too.

export const ITEMS_ADDED_NOTIFICATION = "items_added";
export const LIST_COMPLETED_NOTIFICATION = "list_completed";
export const ITEM_NOT_FOUND_NOTIFICATION = "item_not_found";
export const ITEM_REMOVED_NOTIFICATION = "item_removed";
export const ITEM_MODIFIED_NOTIFICATION = "item_modified";

const GROUP_NOTIFICATION_TYPES: unknown[] = [
	ITEMS_ADDED_NOTIFICATION,
	LIST_COMPLETED_NOTIFICATION,
	ITEM_NOT_FOUND_NOTIFICATION,
	ITEM_REMOVED_NOTIFICATION,
	ITEM_MODIFIED_NOTIFICATION,
];

// a MongoDB ObjectId, which is what the backend uses for a group id
const GROUP_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const ROLES = ["creator", "admin", "member"] as const;


function nonEmptyText(value: unknown): string | null {
	if (typeof value !== "string") return null;

	const trimmed = value.trim();

	return trimmed === "" ? null : trimmed;
}


/** The group route for a notification's data, or null when it is not a usable group notification. */
export function notificationHref(data: unknown): Href | null {

	if (typeof data !== "object" || data === null || Array.isArray(data)) return null;

	const payload = data as Record<string, unknown>;

	if (!GROUP_NOTIFICATION_TYPES.includes(payload.type)) return null;

	const id = nonEmptyText(payload.groupId);

	if (id === null || !GROUP_ID_PATTERN.test(id)) return null;

	// an unknown or missing role opens the group as a regular member: the least a user can see
	const myRole = ROLES.find((role) => role === payload.myRole) ?? "member";

	const count = Number(payload.memberCount);

	return groupEntryHref({
		id,
		name: nonEmptyText(payload.groupName) ?? "Shopping list",
		myRole,
		memberCount: Number.isInteger(count) && count >= 0 ? String(count) : "0",
	});
}
