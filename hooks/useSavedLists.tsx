import { useCallback } from "react";

import type { CatalogItem } from "../services/catalog";
import type { Unit } from "../utils/quantity";
import { request, type Result } from "./useGroups";
import type { ListItemStatus } from "./useGroups";


// US 31 - Save and reorder a shopping list
//
// AC-1 the active list is kept under a name the group does not use yet (the backend answers
//      NAME_TAKEN for a name it has, capitals and spaces ignored).
// AC-2 a saved list is put back on the active list in one action.
// AC-3 every item, its quantity and its store come back with it.
// AC-4 what comes back is pending: the statuses the saved list had are not carried over.
// AC-5 the reorder sends the list as it was reviewed: an edited quantity, or a removed item.

export const SAVED_LIST_NAME_MAX = 60;


// one row of GET /api/groups/:groupId/saved-lists
export interface SavedListSummary {
	id: string
	name: string
	itemCount: number
	createdAt: string
}

// one item of GET /api/groups/:groupId/saved-lists/:savedListId
// It carries the fields the active list sends that the item card draws, and none of the ones that only
// mean something once the row is on the list (no id, no addedBy).
export interface SavedListItem {
	catalogItemId: string | null
	customName: string | null
	customImage: string | null
	customStore: string | null
	catalogItem: CatalogItem | null
	quantity: number
	unit: Unit
	status: ListItemStatus
}

export interface SavedList {
	id: string
	name: string
	createdAt: string
	items: SavedListItem[]
}

// what the reorder sends back: the list after the review
export interface ReorderEntry {
	catalogItemId?: string
	customName?: string
	customImage?: string
	customStore?: string
	quantity: number
	unit: Unit
}

export interface ReorderResult {
	added: number		// rows put on the list
	merged: number		// rows already there, whose quantity grew
	kept: string[]		// catalog items left out: already there in another unit
	itemCount: number
}


function useSavedLists() {

	// AC-1 - POST /api/groups/:groupId/saved-lists  (the Group Creator and admins only)
	const saveList = useCallback(async (groupId: string, name: string) => {
		return request<{ message: string; savedList: SavedListSummary }>(
			`/api/groups/${groupId}/saved-lists`,
			"POST",
			{ name }
		);
	}, []);

	// AC-2 - GET /api/groups/:groupId/saved-lists, newest first
	const getSavedLists = useCallback(async (groupId: string): Promise<Result<{ groupId: string; savedLists: SavedListSummary[] }>> => {
		return request<{ groupId: string; savedLists: SavedListSummary[] }>(
			`/api/groups/${groupId}/saved-lists`,
			"GET"
		);
	}, []);

	// AC-2 / AC-5 - GET /api/groups/:groupId/saved-lists/:savedListId, for the review
	const getSavedList = useCallback(async (groupId: string, savedListId: string): Promise<Result<SavedList>> => {
		return request<SavedList>(
			`/api/groups/${groupId}/saved-lists/${savedListId}`,
			"GET"
		);
	}, []);

	// AC-2 to AC-5 - POST /api/groups/:groupId/saved-lists/:savedListId/reorder
	const reorderSavedList = useCallback(async (groupId: string, savedListId: string, items: ReorderEntry[]) => {
		return request<{ message: string } & ReorderResult>(
			`/api/groups/${groupId}/saved-lists/${savedListId}/reorder`,
			"POST",
			{ items }
		);
	}, []);

	// a saved list is a snapshot, so deleting one never touches the active list
	const deleteSavedList = useCallback(async (groupId: string, savedListId: string) => {
		return request<{ message: string; name: string }>(
			`/api/groups/${groupId}/saved-lists/${savedListId}`,
			"DELETE",
			{ confirmed: true }
		);
	}, []);

	return { saveList, getSavedLists, getSavedList, reorderSavedList, deleteSavedList };

}


export default useSavedLists;
