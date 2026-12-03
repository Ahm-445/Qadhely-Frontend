import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import DeleteSavedListDialog from "../../components/DeleteSavedListDialog";
import GroupHeader from "../../components/GroupHeader";
import useSavedLists, { type SavedListSummary } from "../../hooks/useSavedLists";
import { useTheme } from "../../hooks/useTheme";


// US 31 AC-2 - the saved lists the admin can put back, newest first.
// One tap opens the review (AC-5), where the quantities can be changed and items taken off before
// anything reaches the active list. A list is saved from Group actions, so that is where the empty state
// points when the group has none yet.

type SavedListsParams = {
	id: string
	name: string
	myRole: "creator" | "admin" | "member"
	memberCount: string
}


// "3 items" / "1 item"
const itemCountText = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;


// the day the list was saved, as the phone writes dates
function savedOn(date: string) {
	const parsed = new Date(date);

	if (Number.isNaN(parsed.getTime())) return "";

	return parsed.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}


function SavedLists() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { id, name, myRole, memberCount } = useLocalSearchParams<SavedListsParams>();
	const { getSavedLists } = useSavedLists();

	const [savedLists, setSavedLists] = useState<SavedListSummary[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [error, setError] = useState("");
	const [listToDelete, setListToDelete] = useState<SavedListSummary | null>(null);


	const load = useCallback(async () => {

		if (!id) {
			setError("Group not found.");
			setLoading(false);
			return;
		}

		const result = await getSavedLists(id);

		if (result.success) {
			setSavedLists(result.data.savedLists);
			setError("");
		}
		else {
			setError(result.error);
		}

		setLoading(false);
		setRefreshing(false);

	}, [id, getSavedLists]);

	// reloaded each time the screen is shown, so a list saved a moment ago is here
	useFocusEffect(
		useCallback(() => {
			load();
		}, [load])
	);


	const openReview = (savedList: SavedListSummary) => router.push({
		pathname: "/SavedListReview",
		params: { id, name, myRole, memberCount, savedListId: savedList.id, savedListName: savedList.name },
	});


	const renderSavedList = ({ item }: { item: SavedListSummary }) => (

		<TouchableOpacity
			activeOpacity={0.8}
			onPress={() => openReview(item)}
			// a long press deletes it, the same way a group is deleted from Home (US 08)
			onLongPress={() => setListToDelete(item)}
			delayLongPress={400}
			accessibilityRole="button"
			accessibilityHint="Opens the list to review it. Long press to delete it."
		>

			<LinearGradient colors={colors.gradients.surface} style={groupsStyles.savedListCard}>

				<View style={groupsStyles.savedListText}>

					<Text style={groupsStyles.savedListName} numberOfLines={1}>{item.name}</Text>

					<Text style={groupsStyles.savedListMeta}>
						{itemCountText(item.itemCount)} - saved {savedOn(item.createdAt)}
					</Text>

				</View>

				<Ionicons name="chevron-forward-outline" size={18} color={colors.textMuted} />

			</LinearGradient>

		</TouchableOpacity>

	);


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView edges={["top", "left", "right", "bottom"]} style={groupsStyles.safeArea}>

				<GroupHeader
					name={name || "Group"}
					title="Saved lists"
					subtitle="Pick a list to reorder"
					onActionsPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
				/>

				{loading ? (
					<View style={groupsStyles.centerState}>
						<ActivityIndicator color={colors.primary} />
					</View>
				) : error ? (
					<View style={groupsStyles.centerState}>
						<Ionicons name="alert-circle-outline" size={36} color={colors.danger} />
						<Text style={[groupsStyles.sectionEmpty, { textAlign: "center" }]}>{error}</Text>
						<TouchableOpacity style={groupsStyles.retryButton} activeOpacity={0.8} onPress={() => { setLoading(true); load(); }}>
							<Text style={groupsStyles.retryButtonText}>Try again</Text>
						</TouchableOpacity>
					</View>
				) : (
					<FlatList
						data={savedLists}
						keyExtractor={(savedList) => savedList.id}
						renderItem={renderSavedList}
						contentContainerStyle={groupsStyles.listContent}
						refreshControl={
							<RefreshControl
								refreshing={refreshing}
								onRefresh={() => { setRefreshing(true); load(); }}
								tintColor={colors.primary}
							/>
						}
						ListHeaderComponent={
							savedLists.length > 0
								? <Text style={groupsStyles.reviewHint}>Tap a list to review it. Long press to delete it.</Text>
								: undefined
						}
						ListEmptyComponent={
							<View style={groupsStyles.centerState}>
								<Ionicons name="albums-outline" size={36} color={colors.textMuted} />
								<Text style={[groupsStyles.sectionEmpty, { textAlign: "center" }]}>
									No saved lists yet. Save the current list from Group actions.
								</Text>
							</View>
						}
					/>
				)}

				<DeleteSavedListDialog
					groupId={id}
					savedList={listToDelete}
					onClose={() => setListToDelete(null)}
					onDeleted={(deleted) => {
						setListToDelete(null);
						setSavedLists((current) => current.filter((other) => other.id !== deleted.id));
					}}
				/>

			</SafeAreaView>

		</LinearGradient>
	);

}


export default SavedLists;
