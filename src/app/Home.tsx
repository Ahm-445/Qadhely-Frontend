import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, SectionList, Share, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import DeleteGroupDialog from "../../components/DeleteGroupDialog";
import { showDialog } from "../../components/AppDialog";
import GroupCard from "../../components/GroupCard";
import GroupOptionsDialog from "../../components/GroupOptionsDialog";
import HomeHeader from "../../components/HomeHeader";
import LeaveGroupDialog from "../../components/LeaveGroupDialog";
import { groupEntryHref } from "../../hooks/useGroup";
import type { Group } from "../../hooks/useGroups";
import useGroups from "../../hooks/useGroups";
import { useTheme } from "../../hooks/useTheme";

// US 05 — Home page: "New list" button (AC-01) and the
// "Created Groups" / "Shared Groups" categories (AC-03, SF-20).
// US 07 — AC-01: every group the user is a member of, split into
// "Created Groups" (creator) and "Shared Groups" (admin / member); tap one to open it.
// US 08 — long press a group you created to delete it (with an irreversible-action confirmation).
// US 09 — long press any group to leave it; the Group Creator gets "Leave group" and "Delete group".

function Home() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { groups, loading, fetchGroups, generateGroupInvite } = useGroups();
	const [error, setError] = useState("");
	const [refreshing, setRefreshing] = useState(false);

	// US 08 / US 09: the long-pressed group (options), and the group whose delete or leave dialog is open
	const [groupOptions, setGroupOptions] = useState<Group | null>(null);
	const [groupToDelete, setGroupToDelete] = useState<Group | null>(null);
	const [groupToLeave, setGroupToLeave] = useState<Group | null>(null);

const handleShareInvite = async (group: Group) => {
  const result = await generateGroupInvite(group.id);

  if (!result.success) {
    showDialog("Invite failed", result.error, undefined, { tone: "danger" });
    return;
  }

  await Share.share({
    // the link goes on its own line: a chat app recognises it as a link on its own, and not as
    // the end of the sentence. `url` is the same link for iOS, which shares it as a link.
    message: `Join my Qadhely shopping group "${group.name}":\n${result.data.inviteLink}`,
    url: result.data.inviteLink,
  });
};

	// US 09: every member can leave; US 08: only the Group Creator also sees "Delete group"
	const handleLongPress = (group: Group) => setGroupOptions(group);

	const load = useCallback(async () => {
		const result = await fetchGroups();
		setError(result.success ? "" : result.error);
		setRefreshing(false);
	}, [fetchGroups]);

	// reload every time Home is shown again (e.g. right after creating a group)
	useFocusEffect(
		useCallback(() => {
			load();
		}, [load])
	);


	const sections = [
		{ title: "Created Groups", data: groups.created, empty: "You haven't created a group yet." },
		{ title: "Shared Groups", data: groups.shared, empty: "No one has added you to a group yet." },
	];

	const firstLoad = loading && !refreshing && groups.created.length === 0 && groups.shared.length === 0;


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView style={groupsStyles.safeArea}>

				<HomeHeader />

				<View style={groupsStyles.newListSection}>
					<TouchableOpacity activeOpacity={0.8} onPress={() => router.push("/CreateGroup")}>
						<LinearGradient
							colors={colors.gradients.primary}
							style={groupsStyles.newListButton}
							start={{ x: 0, y: 0 }}
							end={{ x: 1, y: 1 }}
						>
							<Ionicons name="add-circle-outline" size={24} color="#ffffff" />
							<Text style={groupsStyles.newListText}>New List Group</Text>
						</LinearGradient>
					</TouchableOpacity>
				</View>

				{!!error && <Text style={groupsStyles.errorText}>{error}</Text>}

				{firstLoad ? (
					<ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
				) : (
					<SectionList
						sections={sections}
						keyExtractor={(group) => group.id}
						contentContainerStyle={groupsStyles.listContent}
						stickySectionHeadersEnabled={false}
						refreshControl={
							<RefreshControl
								refreshing={refreshing}
								onRefresh={() => { setRefreshing(true); load(); }}
								tintColor={colors.primary}
							/>
						}
						renderSectionHeader={({ section }) => (
							<Text style={groupsStyles.sectionTitle}>{section.title}</Text>
						)}
						renderSectionFooter={({ section }) =>
							section.data.length === 0 ? <Text style={groupsStyles.sectionEmpty}>{section.empty}</Text> : null
						}
						renderItem={({ item }) => (
							<GroupCard
								group={item}
								onLongPress={handleLongPress}
								onPress={() => router.push(groupEntryHref({
									id: item.id, name: item.name, myRole: item.myRole, memberCount: String(item.memberCount)
								}))}
							/>
						)}
					/>
				)}

				<GroupOptionsDialog
					group={groupOptions}
					onClose={() => setGroupOptions(null)}
					// the dialog closes first, so the share sheet opens over Home and its failure is
					// not reported behind a closed dialog
					onShare={(group) => { setGroupOptions(null); handleShareInvite(group); }}
					onLeave={(group) => { setGroupOptions(null); setGroupToLeave(group); }}
					onDelete={(group) => { setGroupOptions(null); setGroupToDelete(group); }}
				/>

				<DeleteGroupDialog
					group={groupToDelete}
					onClose={() => setGroupToDelete(null)}
					onDeleted={() => { setGroupToDelete(null); load(); }}
				/>

				<LeaveGroupDialog
					group={groupToLeave}
					onClose={() => setGroupToLeave(null)}
					onLeft={() => { setGroupToLeave(null); load(); }}
				/>

			</SafeAreaView>

		</LinearGradient>
	);

}


export default Home;
