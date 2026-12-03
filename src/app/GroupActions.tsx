import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import DeleteGroupDialog, { type DeleteableGroup } from "../../components/DeleteGroupDialog";
import { ROLE_LABELS } from "../../components/GroupCard";
import GroupHeader from "../../components/GroupHeader";
import LeaveGroupDialog, { type LeavableGroup } from "../../components/LeaveGroupDialog";
import TelegramShortcut from "../../components/TelegramShortcut";
import { useTheme } from "../../hooks/useTheme";


// Everything a person can do to the group in one place, opened by the group's own header.
//
// US 08 / US 09: "Leave group" and "Delete group" live here rather than on the members screen,
// because a regular member cannot open that screen and still has to be able to leave. Both ask first.
// Telegram add items lives here rather than on the "Add items" tab, which only managers see, so it is
// in the same place as the rest of the group's actions.
// The Group Creator sees all of it, an admin all but Delete, and a regular member only Leave.
// The two saved-list buttons are not active yet: they are shown so the place for them is settled.

type ActionsParams = {
	id: string
	name: string
	myRole: "creator" | "admin" | "member"
	memberCount: string
}


function GroupActions() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { id, name, myRole, memberCount } = useLocalSearchParams<ActionsParams>();

	const [groupToLeave, setGroupToLeave] = useState<LeavableGroup | null>(null);
	const [groupToDelete, setGroupToDelete] = useState<DeleteableGroup | null>(null);

	// the same rules as the tabs and the long press menu: a member only leaves
	const canManage = myRole === "creator" || myRole === "admin";
	const isCreator = myRole === "creator";

	// the two dialogs read only these, so the group's route params are enough
	const leavable: LeavableGroup = { id, name: name || "this group", myRole };
	const deleteable: DeleteableGroup = { id, name: name || "this group", memberCount: Number(memberCount) || 1 };

	// the group is gone for this person, so the group's own screens go too: Home is below them
	const goHome = () => router.dismissTo("/Home");


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView edges={["top", "left", "right"]} style={groupsStyles.safeArea}>

				{/* the group's name is the title of this screen, above everything; the card keeps
				    Back and says who the person is, so the name is not written twice */}
				<GroupHeader
					name={name || "Group"}
					title={ROLE_LABELS[myRole] ?? "Group"}
					subtitle="Group actions"
					onActionsPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
				/>

				<View style={groupsStyles.actionsHeader}>

					<Text style={groupsStyles.actionsTitle} numberOfLines={2}>{name || "Group"}</Text>

					<Text style={groupsStyles.actionsRole}>{ROLE_LABELS[myRole] ?? "Group"}</Text>

				</View>

				<View style={groupsStyles.actionsSection}>

					<View style={groupsStyles.actionsRoundRow}>

						<TouchableOpacity
							style={[groupsStyles.actionsRoundButton, { backgroundColor: colors.success }, groupsStyles.actionsDisabled]}
							activeOpacity={0.8}
							disabled
							accessibilityRole="button"
							accessibilityState={{ disabled: true }}
						>
							<Ionicons name="save-outline" size={15} color="#ffffff" />
							<Text style={groupsStyles.actionsRoundText} numberOfLines={2}>Save current list</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={[groupsStyles.actionsRoundButton, { backgroundColor: colors.primary }, groupsStyles.actionsDisabled]}
							activeOpacity={0.8}
							disabled
							accessibilityRole="button"
							accessibilityState={{ disabled: true }}
						>
							<Ionicons name="reorder-three-outline" size={15} color="#ffffff" />
							<Text style={groupsStyles.actionsRoundText} numberOfLines={2}>Reorder saved list</Text>
						</TouchableOpacity>

					</View>

					<Text style={groupsStyles.actionsNote}>Saving the list is not available yet.</Text>

				</View>

				{/* US 25: the bot adds items on the go, which only managers may do */}
				{canManage && (
					<View style={groupsStyles.telegramSection}>
						<TelegramShortcut groupName={name} />
					</View>
				)}

				<View style={groupsStyles.actionsSection}>

					{/* US 09: every member leaves, and the dialog asks first */}
					<TouchableOpacity
						style={[groupsStyles.actionsAction, { borderColor: colors.danger }]}
						activeOpacity={0.8}
						onPress={() => setGroupToLeave(leavable)}
						accessibilityRole="button"
					>
						<Ionicons name="exit-outline" size={20} color={colors.danger} />
						<Text style={[groupsStyles.actionsActionText, { color: colors.danger }]}>Leave group</Text>
						<Ionicons name="chevron-forward-outline" size={18} color={colors.danger} />
					</TouchableOpacity>

					{/* US 08: only the Group Creator deletes, and the dialog asks first */}
					{isCreator && (
						<TouchableOpacity
							style={[groupsStyles.actionsAction, { borderColor: colors.danger }]}
							activeOpacity={0.8}
							onPress={() => setGroupToDelete(deleteable)}
							accessibilityRole="button"
						>
							<Ionicons name="trash-outline" size={20} color={colors.danger} />
							<Text style={[groupsStyles.actionsActionText, { color: colors.danger }]}>Delete group</Text>
							<Ionicons name="chevron-forward-outline" size={18} color={colors.danger} />
						</TouchableOpacity>
					)}

				</View>

				<LeaveGroupDialog
					group={groupToLeave}
					onClose={() => setGroupToLeave(null)}
					onLeft={() => { setGroupToLeave(null); goHome(); }}
				/>

				<DeleteGroupDialog
					group={groupToDelete}
					onClose={() => setGroupToDelete(null)}
					onDeleted={() => { setGroupToDelete(null); goHome(); }}
				/>

			</SafeAreaView>

		</LinearGradient>
	);

}


export default GroupActions;
