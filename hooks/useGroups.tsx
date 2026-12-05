import AsyncStorage from "@react-native-async-storage/async-storage";
import { Contact, ContactField, requestPermissionsAsync } from "expo-contacts";
import { useCallback, useState } from "react";
import { API_BASE_URL } from "../config/api";
import { reportSessionExpired } from "../services/session";
import type { CatalogItem } from "../services/catalog";
import type { Unit } from "../utils/quantity";


// US 05 — Create Shopping List Groups


export const MAX_INITIAL_MEMBERS = 10;
export const GROUP_NAME_MAX = 50;


export interface Group {
	id: string
	name: string
	createdBy: string
	myRole: "creator" | "admin" | "member"
	memberCount: number
	createdAt: string
	updatedAt: string
}

export interface MyGroups {
	created: Group[]
	shared: Group[]
}

// US 30 — one row of GET /api/groups/:groupId/members
// US 09: what leaving did — the user left; the creator left and an admin took over; or the group was deleted
export type LeaveOutcome = "left" | "left_creator_transferred" | "group_deleted";

export interface GroupMember {
	id: string
	handleName: string
	role: Group["myRole"]
	joinedAt: string
	isMe: boolean
}

export interface RegisteredContact {
	id: string
	handleName: string
	phoneNumber: string
	contactName?: string	// name saved on this phone
}

// US 12 — one row of POST /api/groups/:groupId/items
export interface ListItem {
	id: string
	groupId: string
	catalogItemId: string | null
	quantity: number
	unit: Unit
	addedBy: string
	customName: string | null
	customImage: string | null
	customStore: string | null
	catalogItem: CatalogItem | null	// US 15: the product the backend looked up; null for a custom request
	createdAt: string
	// US 16: in-store status, shared with the whole group
	status: ListItemStatus
	replacementText: string | null	// only on a not-found item, when the member suggested one
	statusUpdatedBy: string | null
	statusUpdatedAt: string | null
	// US 22: on a replaced item, the item that took its place; on the new item, the one it replaced
	replacedBy: string | null
	replacementFor: string | null
}

// US 16 — "pending" until a member marks the item
export type ListItemStatus = "pending" | "found" | "notFound" | "replaced";	// "replaced": US 22, set by the server only

// US 23 — one row of GET /api/groups/:groupId/suggestions
export interface Suggestion {
	catalogItemId: string
	catalogItem: CatalogItem
	probability: number	// 0-1: how likely the model thinks the group needs it on the next shop
	reason: string	// "Usually every 7 days, last bought 9 days ago"
	suggestedQuantity: number	// the amount the group usually takes
	suggestedUnit: Unit
}

// the answer of every call: `code` is the backend error code when it sent one
// (US 09 LEAVE_DELETES_GROUP, US 24 NAME_TAKEN, ...)
export type Result<T> = { success: true; data: T } | { success: false; error: string; code?: string };



// The login screen saves the backend's login response under "user" (see useAuth.tsx).
// The backend returns the JWT as `token`; useAuth's type calls it `jwt`, so accept both.
async function getToken(): Promise<string | null> {
	const value = await AsyncStorage.getItem("user");
	if (!value) return null;

	const user = JSON.parse(value);
	return user?.token ?? user?.jwt ?? null;
}


// exported so the saved-list hook sends its calls the same way: same token, same 401 handling
export async function request<T>(path: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<Result<T>> {
	try {
		const token = await getToken();

		const response = await fetch(`${API_BASE_URL}${path}`, {
			method,
			headers: {
				"Content-Type": "application/json",
				...(token ? { Authorization: `Bearer ${token}` } : {}),
			},
			body: body === undefined ? undefined : JSON.stringify(body),
		});

		const data = await response.json().catch(() => ({}));

		// the session token was rejected (expired or invalid): sign out
		if (response.status === 401 && token) reportSessionExpired();

		if (!response.ok) {
			console.error(data.error || `HTTP ${response.status}`);
			return { success: false, error: data.error || `HTTP ${response.status}`, code: typeof data.code === "string" ? data.code : undefined };
		}

		return { success: true, data };
	}
	catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(message);
		return { success: false, error: message };
	}
}



// last 9 digits of a number (5XXXXXXXX), used to match the backend's number to the phone's contact name
const localPart = (phone: string) => phone.replace(/\D/g, "").slice(-9);


function useGroups() {

	const [groups, setGroups] = useState<MyGroups>({ created: [], shared: [] });
	const [loading, setLoading] = useState(false);


	// GET /api/groups  (Home page: Created Groups / Shared Groups)
	const fetchGroups = useCallback(async () => {
		setLoading(true);
		const result = await request<MyGroups>("/api/groups", "GET");
		if (result.success) setGroups(result.data);
		setLoading(false);
		return result;
	}, []);


	// POST /api/groups
	const createGroup = async (name: string, memberIds: string[]) => {
		return request<{ message: string; group: Group }>("/api/groups", "POST", { name, memberIds });
	};


	// Reads the phone's contacts and asks the backend which ones are registered.
	// NFR-09: numbers are only sent for matching — nothing is saved.
	const getRegisteredContacts = async (): Promise<Result<{ permission: boolean; users: RegisteredContact[] }>> => {
		try {
			const { status } = await requestPermissionsAsync();

			if (status !== "granted") {
				return { success: true, data: { permission: false, users: [] } };
			}

			const contacts = await Contact.getAllDetails([ContactField.FULL_NAME, ContactField.PHONES]);

			const phones: string[] = [];
			const nameByPhone: Record<string, string> = {};

			for (const contact of contacts) {
				for (const phone of contact.phones ?? []) {
					if (!phone.number) continue;
					phones.push(phone.number);
					if (contact.fullName) nameByPhone[localPart(phone.number)] = contact.fullName;
				}
			}

			if (phones.length === 0) {
				return { success: true, data: { permission: true, users: [] } };
			}

			const result = await request<{ users: RegisteredContact[] }>("/api/contacts/match", "POST", { phones: phones.slice(0, 2000) });

			if (!result.success) return result;

			const users = result.data.users.map((u) => ({ ...u, contactName: nameByPhone[localPart(u.phoneNumber)] }));

			return { success: true, data: { permission: true, users } };
		}
		catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			console.error(message);
			return { success: false, error: "Could not read your contacts." };
		}
	};

	
	// Generate an invite link for a group
	const generateGroupInvite = async (groupId: string) => {
		return request<{ inviteLink: string }>(
			`/api/groups/${groupId}/invite`,
			"POST"
		);
	};

	// Join a group using an invite token. `code` is null when it joined, or "ALREADY_MEMBER" when the
	// person is in the group already: both are 200, so the screen reads the code rather than the message.
	const joinGroupByInvite = async (inviteToken: string) => {
		return request<{ message: string; code: string | null; group: Group }>(
			`/api/groups/join/${inviteToken}`,
			"POST"
		);
	};

	// US 30 — GET /api/groups/:groupId/members (creator and admins only; others get 403)
	const getGroupMembers = useCallback(async (groupId: string) => {
		return request<{ groupId: string; members: GroupMember[] }>(
			`/api/groups/${groupId}/members`,
			"GET"
		);
	}, []);

	// US 30 — POST /api/groups/:groupId/members (Group Creator and admins only; 409 if already a member)
	const addGroupMember = useCallback(async (groupId: string, userId: string) => {
		return request<{ message: string; group: Group }>(
			`/api/groups/${groupId}/members`,
			"POST",
			{ userId }
		);
	}, []);

	// US 12 — POST /api/groups/:groupId/items (the Group Creator and admins only; others get 403)
	const addListItem = useCallback(async (groupId: string, item: { catalogItemId: string; quantity: number; unit: Unit }) => {
		return request<{ message: string; item: ListItem }>(
			`/api/groups/${groupId}/items`,
			"POST",
			item
		);
	}, []);

	// US 15 — GET /api/groups/:groupId/items
	const getItems = useCallback(async (groupId: string) => {
		return request<{ groupId: string; items: ListItem[] }>(
			`/api/groups/${groupId}/items`,
			"GET"
		);
	}, []);

	// US 23 — GET /api/groups/:groupId/suggestions (the Group Creator and admins only; others get 403).
	// An empty list is a normal answer: `code` says why ("NOT_ENOUGH_HISTORY", or null when the model
	// simply had nothing over its threshold).
	const getSuggestions = useCallback(async (groupId: string) => {
		return request<{ groupId: string; modelVersion: string; code: string | null; suggestions: Suggestion[] }>(
			`/api/groups/${groupId}/suggestions`,
			"GET"
		);
	}, []);

	// US 13 — DELETE /api/groups/:groupId/items/:itemId (the Group Creator and admins only; others get 403)
	const removeListItem = useCallback(async (groupId: string, itemId: string) => {
		return request<{ message: string; itemId: string }>(
			`/api/groups/${groupId}/items/${itemId}`,
			"DELETE"
		);
	}, []);

	// US 14 — PATCH /api/groups/:groupId/items/:itemId (the Group Creator and admins only; others get 403)
	const updateListItem = useCallback(async (groupId: string, itemId: string, change: { quantity: number; unit: Unit }) => {
		return request<{ message: string; item: ListItem }>(
			`/api/groups/${groupId}/items/${itemId}`,
			"PATCH",
			change
		);
	}, []);

	// US 16 — PATCH /api/groups/:groupId/items/:itemId/status (any member; replacement text only with "notFound")
	const setItemStatus = useCallback(async (groupId: string, itemId: string, status: ListItemStatus, replacementText?: string) => {
		return request<{ message: string; item: ListItem }>(
			`/api/groups/${groupId}/items/${itemId}/status`,
			"PATCH",
			replacementText ? { status, replacementText } : { status }
		);
	}, []);

	// US 22 — POST /api/groups/:groupId/items/:itemId/replace (the Group Creator and admins; not-found items only)
	const replaceListItem = useCallback(async (groupId: string, itemId: string, replacement: { catalogItemId: string; quantity: number; unit: Unit }) => {
		return request<{ message: string; item: ListItem; replaced: ListItem }>(
			`/api/groups/${groupId}/items/${itemId}/replace`,
			"POST",
			replacement
		);
	}, []);
	// AI suggestions — POST /api/groups/:groupId/complete-list (the Group Creator and admins only;
	// stores the visible list in the group's history and clears it)
	const completeList = useCallback(async (groupId: string) => {
		return request<{ message: string; tripId: string; itemCount: number }>(
			`/api/groups/${groupId}/complete-list`,
			"POST"
		);
	}, []);


	// US 08 — DELETE /api/groups/:groupId (the Group Creator only; needs the irreversible-action confirmation)
	const deleteGroup = useCallback(async (groupId: string) => {
		return request<{ message: string; groupId: string }>(
			`/api/groups/${groupId}`,
			"DELETE",
			{ confirmed: true }
		);
	}, []);

	// US 09 — POST /api/groups/:groupId/leave. acknowledgeDeletion is needed only when the Group Creator
	// is the only admin (leaving deletes the group); without it the backend answers LEAVE_DELETES_GROUP.
	const leaveGroup = useCallback(async (groupId: string, acknowledgeDeletion = false) => {
		return request<{ message: string; groupId: string; outcome: LeaveOutcome; newCreatorId?: string }>(
			`/api/groups/${groupId}/leave`,
			"POST",
			acknowledgeDeletion ? { confirmed: true, acknowledgeDeletion: true } : { confirmed: true }
		);
	}, []);

	// US 10 — POST /api/groups/:groupId/members/:memberId/promote (admins only; the app asks for confirmation first)
	const promoteMember = useCallback(async (groupId: string, memberId: string) => {
		return request<{ message: string; groupId: string; memberId: string; role: "admin" }>(
			`/api/groups/${groupId}/members/${memberId}/promote`,
			"POST",
			{ confirmed: true }
		);
	}, []);

	// Demote an admin — POST /api/groups/:groupId/members/:memberId/demote (admins only; the app asks for
	// confirmation first). The backend refuses the Group Creator and the caller themselves.
	const demoteMember = useCallback(async (groupId: string, memberId: string) => {
		return request<{ message: string; groupId: string; memberId: string; role: "member" }>(
			`/api/groups/${groupId}/members/${memberId}/demote`,
			"POST",
			{ confirmed: true }
		);
	}, []);

	return { groups, loading, fetchGroups, createGroup, getRegisteredContacts, generateGroupInvite, joinGroupByInvite, getGroupMembers, addGroupMember, promoteMember, demoteMember, addListItem, getItems, getSuggestions, removeListItem, updateListItem, deleteGroup, leaveGroup, setItemStatus, replaceListItem, completeList };
}


export default useGroups;
