import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Share, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AddMembersModal from "../../components/AddMembersModal";
import { showDialog } from "../../components/AppDialog";
import { ROLE_LABELS } from "../../components/GroupCard";
import GroupHeader from "../../components/GroupHeader";
import MemberRoleDialog, { type RoleChange } from "../../components/MemberRoleDialog";
import useGroups, { GroupMember } from "../../hooks/useGroups";
import { useLiveGroupRole } from "../../hooks/useLiveGroupRole";
import { useTheme } from "../../hooks/useTheme";
// US 10 and Demote an admin: the one role change a row allows (AC-03 and your own row: none)
import { roleChangeFor } from "../../utils/memberRoles";


// US 30 — View Group Members (SF-25)
// AC-01: every member's handle name and role. AC-02: reloaded each time the screen is shown,
// and on pull-to-refresh. AC-03: the backend refuses regular members (403); Group.tsx also
// hides the icon that opens this screen from them.
// "Add members": By contact (AddMembersModal) or By invite link (shared like on Home).
// US 09: "Leave group" is not here: a regular member cannot open this screen, so it lives in
// GroupActions, which the group's own header opens for every role.
// US 10 and Demote an admin — a long press on a member opens MemberRoleDialog: "Make admin" on a regular
// member, "Remove admin" on another admin. The dialog is the confirmation (AC-02), then the list reloads.
// The Group Creator's row and your own row have no role change (AC-03). The role changes are not buttons
// on the row, which left too little room for the member's name.

// what a screen reader says a long press on a row does
const ROLE_HINTS = {
	promote: "Long press to make this member an admin",
	demote: "Long press to remove this admin",
	none: undefined,
} as const;

type MembersParams = {
	id: string
	name: string
}


function GroupMembers() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { id, name } = useLocalSearchParams<MembersParams>();
	const { getGroupMembers, generateGroupInvite, promoteMember, demoteMember } = useGroups();

	const [members, setMembers] = useState<GroupMember[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [error, setError] = useState("");
	const [pickerOpen, setPickerOpen] = useState(false);
	const [sharing, setSharing] = useState(false);
	// US 10 / demote: the long-pressed member whose role dialog is open
	const [roleTarget, setRoleTarget] = useState<GroupMember | null>(null);

	// US 09: my role, from the members list
	const me = members.find((m) => m.isMe);

	// US 10 and Demote an admin: the one role change each row allows, by member id
	const roleChanges: Record<string, RoleChange | null> = Object.fromEntries(
		members.map((member) => [member.id, roleChangeFor(me, member)])
	);


	const load = useCallback(async () => {
		if (!id) {
			setError("Group not found.");
			setLoading(false);
			return;
		}

		const result = await getGroupMembers(id);

		if (result.success) {
			setMembers(result.data.members);
			setError("");
		}
		else {
			setError(result.error);
		}

		setLoading(false);
		setRefreshing(false);
	}, [id, getGroupMembers]);

	// AC-02: fetch the current list every time this screen comes into view
	useFocusEffect(
		useCallback(() => {
			load();
		}, [load])
	);

	// my role changed while this screen is open: a regular member may not see it, so they go back
	// to the group; a new admin or creator just gets the list again
	useLiveGroupRole(id, me?.role, (role) => {
		if (role === null) router.dismissTo("/Home");
		else if (role === "member") router.back();
		else load();
	});


	const handleShareInvite = async () => {
		if (!id || sharing) return;

		setSharing(true);
		const result = await generateGroupInvite(id);
		setSharing(false);

		if (!result.success) {
			showDialog("Invite failed", result.error, undefined, { tone: "danger" });
			return;
		}

		await Share.share({
			// the link goes on its own line: a chat app recognises it as a link on its own, and not as
			// the end of the sentence. `url` is the same link for iOS, which shares it as a link.
			message: `Join my Qadhely shopping group "${name}":\n${result.data.inviteLink}`,
			url: result.data.inviteLink,
		});
	};


	// runs once the dialog is confirmed (AC-02); only this group changes, and the reload shows the new role
	const changeRole = async (member: GroupMember, change: RoleChange): Promise<string | null> => {
		if (!id) return "Group not found.";

		const result = change === "promote"
			? await promoteMember(id, member.id)
			: await demoteMember(id, member.id);

		load();
		return result.success ? null : result.error;
	};


	const roleColor = (role: GroupMember["role"]) =>
		role === "creator" ? colors.success : role === "admin" ? colors.primary : colors.textMuted;

	const joined = (iso: string) => {
		const d = new Date(iso);
		return isNaN(d.getTime()) ? "" : `Joined ${d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
	};


	const renderMember = ({ item }: { item: GroupMember }) => (
		<Pressable
			// a row with no role change does nothing on a long press
			disabled={!roleChanges[item.id]}
			delayLongPress={400}
			onLongPress={() => setRoleTarget(item)}
			accessibilityHint={ROLE_HINTS[roleChanges[item.id] ?? "none"]}
		>
		<LinearGradient colors={colors.gradients.surface} style={groupsStyles.memberRow}>

			<LinearGradient
				colors={item.role === "member" ? colors.gradients.muted : item.role === "admin" ? colors.gradients.blue : colors.gradients.primary}
				style={groupsStyles.memberAvatar}
			>
				<Text style={groupsStyles.memberAvatarText}>{item.handleName.charAt(0).toUpperCase()}</Text>
			</LinearGradient>

			<View style={groupsStyles.memberTextContainer}>
				<Text style={groupsStyles.memberName} numberOfLines={1}>
					{item.handleName}{item.isMe ? " (You)" : ""}
				</Text>
				{!!joined(item.joinedAt) && <Text style={groupsStyles.memberSub}>{joined(item.joinedAt)}</Text>}
			</View>

			<View style={[groupsStyles.roleBadge, { borderColor: roleColor(item.role) }]}>
				<Text style={[groupsStyles.roleBadgeText, { color: roleColor(item.role) }]}>{ROLE_LABELS[item.role]}</Text>
			</View>

		</LinearGradient>
		</Pressable>
	);

	// shown to managers when at least one row has a role change, so the long press can be found
	const showRoleHint = Object.values(roleChanges).some((change) => change !== null);


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView style={groupsStyles.safeArea}>

				<GroupHeader
					name={name || "Group"}
					subtitle={loading || error ? "Members" : `Members · ${members.length}`}
					// the group's own actions are in one place, which is also where a regular
					// member reaches "Leave group", since this screen is for managers only
					onActionsPress={() => router.push({
						pathname: "/GroupActions",
						params: { id, name, myRole: me?.role, memberCount: String(members.length) }
					})}
				/>

				<View style={groupsStyles.addMembersSection}>
					<Text style={groupsStyles.addMembersLabel}>Add members</Text>
					<View style={groupsStyles.addMembersRow}>
						<TouchableOpacity
							style={[groupsStyles.addMembersButton, { borderColor: colors.primary }]}
							activeOpacity={0.8}
							onPress={() => setPickerOpen(true)}
						>
							<Ionicons name="person-add-outline" size={18} color={colors.primary} />
							<Text style={[groupsStyles.addMembersButtonText, { color: colors.primary }]}>By contact</Text>
						</TouchableOpacity>
						<TouchableOpacity
							style={[groupsStyles.addMembersButton, { borderColor: colors.success }]}
							activeOpacity={0.8}
							disabled={sharing}
							onPress={handleShareInvite}
						>
							{sharing ? (
								<ActivityIndicator size="small" color={colors.success} />
							) : (
								<Ionicons name="link-outline" size={18} color={colors.success} />
							)}
							<Text style={[groupsStyles.addMembersButtonText, { color: colors.success }]}>By invite link</Text>
						</TouchableOpacity>
					</View>
				</View>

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
						data={members}
						keyExtractor={(m) => m.id}
						renderItem={renderMember}
						contentContainerStyle={groupsStyles.listContent}
						refreshControl={
							<RefreshControl
								refreshing={refreshing}
								onRefresh={() => { setRefreshing(true); load(); }}
								tintColor={colors.primary}
							/>
						}
						ListHeaderComponent={
							<View>
								<Text style={[groupsStyles.sectionTitle, { marginTop: 20 }]}>Members</Text>
								{showRoleHint && (
									<Text style={[groupsStyles.memberSub, { marginBottom: 10 }]}>Hold a member to change their role</Text>
								)}
							</View>
						}
						ListEmptyComponent={<Text style={groupsStyles.sectionEmpty}>No members found.</Text>}
					/>
				)}

				<AddMembersModal
					visible={pickerOpen}
					groupId={id}
					memberIds={members.map((m) => m.id)}
					onClose={() => setPickerOpen(false)}
					onAdded={load}
				/>

				<MemberRoleDialog
					key={roleTarget?.id ?? "none"}
					member={roleTarget}
					change={roleTarget ? roleChanges[roleTarget.id] ?? null : null}
					onClose={() => setRoleTarget(null)}
					onConfirm={changeRole}
				/>

			</SafeAreaView>

		</LinearGradient>
	);

}


export default GroupMembers;
