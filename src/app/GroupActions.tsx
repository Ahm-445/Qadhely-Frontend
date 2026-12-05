import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import DeleteGroupDialog, { type DeleteableGroup } from "../../components/DeleteGroupDialog";
import { ROLE_LABELS } from "../../components/GroupCard";
import GroupHeader from "../../components/GroupHeader";
import LeaveGroupDialog, { type LeavableGroup } from "../../components/LeaveGroupDialog";
import SaveListDialog from "../../components/SaveListDialog";
import TelegramShortcut from "../../components/TelegramShortcut";
import useGroups from "../../hooks/useGroups";
import { useLiveGroupRole } from "../../hooks/useLiveGroupRole";
import { useTheme } from "../../hooks/useTheme";


// Everything a person can do to the group in one place, opened by the group's own header.
//
// US 08 / US 09: "Leave group" and "Delete group" live here rather than on the members screen,
// because a regular member cannot open that screen and still has to be able to leave. Both ask first.
// Telegram add items lives here rather than on the "Add items" tab, which only managers see, so it is
// in the same place as the rest of the group's actions.
// US 24: the two saved-list buttons are the way into keeping the active list under a name, and putting a
// saved one back on it. Saving is muted until the list is known to hold something.
// The Group Creator sees all of it, an admin all but Delete, and a regular member only Leave.

type ActionsParams = {
	id: string
	name: string
	myRole: "creator" | "admin" | "member"
	memberCount: string
}


function GroupActions() {

	const { colors } = useTheme();
	const insets = useSafeAreaInsets();
	const groupsStyles = createGroupsStyles(colors);

	const { id, name, myRole: openedRole, memberCount } = useLocalSearchParams<ActionsParams>();

	// the role the screen was opened with, until the server says it changed (useLiveGroupRole below)
	const [liveRole, setLiveRole] = useState<ActionsParams["myRole"] | null>(null);
	const myRole = liveRole ?? openedRole;

	const { getItems } = useGroups();

	const [groupToLeave, setGroupToLeave] = useState<LeavableGroup | null>(null);
	const [groupToDelete, setGroupToDelete] = useState<DeleteableGroup | null>(null);
	const [saveOpen, setSaveOpen] = useState(false);
	const [savedName, setSavedName] = useState("");

	// null until the list is read: the button stays usable while it is unknown, and the server
	// answers for itself (LIST_EMPTY), so an unreadable list never hides the action
	const [itemCount, setItemCount] = useState<number | null>(null);
	const [listUnreadable, setListUnreadable] = useState(false);

	// the same rules as the tabs and the long press menu: a member only leaves
	// a role changed while this screen is open: Save, Reorder and the Telegram shortcut follow it
	useLiveGroupRole(id, myRole, (role) => {
		if (role === null) router.dismissTo("/Home");
		else setLiveRole(role);
	});

	const canManage = myRole === "creator" || myRole === "admin";
	const isCreator = myRole === "creator";

	// AC-1: muted until the list is known to have something on it. A replaced row is history,
	// not something to save, so it does not count. Muted by default, so the moment the screen takes
	// to read the list cannot be tapped either.
	const canSave = itemCount !== null && itemCount > 0;

	// the two dialogs read only these, so the group's route params are enough
	const leavable: LeavableGroup = { id, name: name || "this group", myRole };
	const deleteable: DeleteableGroup = { id, name: name || "this group", memberCount: Number(memberCount) || 1 };

	// the group is gone for this person, so the group's own screens go too: Home is below them
	const goHome = () => router.dismissTo("/Home");


	// read the list so the Save button knows whether there is anything to save
	useFocusEffect(
		useCallback(() => {

			let live = true;

			getItems(id).then((result) => {
				if (!live) return;

				// muted by default, so a list that cannot be read says why rather than leaving
				// the button dead without a word
				setListUnreadable(!result.success);

				setItemCount(result.success
					? result.data.items.filter((item) => item.status !== "replaced").length
					: null);
			});

			return () => { live = false; };

		}, [id, getItems])
	);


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

				{/* scrolls, so the last action is never cut off on a short screen or with large text,
				    and ends above the navigation bar */}
				<ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>

				<View style={groupsStyles.actionsHeader}>

					<Text style={groupsStyles.actionsTitle} numberOfLines={2}>{name || "Group"}</Text>

					<Text style={groupsStyles.actionsRole}>{ROLE_LABELS[myRole] ?? "Group"}</Text>

				</View>

				{/* US 24: saving and reordering are the managers' actions, so a member sees neither */}
				{canManage && (
					<View style={groupsStyles.actionsSection}>

						<View style={groupsStyles.actionsRoundRow}>

							{/* AC-1: the active list is kept under a name, and an empty list has nothing to
							    keep, so the button is muted until there is something on it */}
							<TouchableOpacity
								style={[groupsStyles.actionsRoundButton, { backgroundColor: colors.success }, !canSave && groupsStyles.actionsDisabled]}
								activeOpacity={0.8}
								disabled={!canSave}
								onPress={() => setSaveOpen(true)}
								accessibilityRole="button"
								accessibilityLabel="Save current list"
								accessibilityState={{ disabled: !canSave }}
							>
								<Ionicons name="save-outline" size={15} color="#ffffff" />
								<Text style={groupsStyles.actionsRoundText} numberOfLines={2}>Save current list</Text>
							</TouchableOpacity>

							{/* AC-2: pick a saved list, review it, then one button puts it back */}
							<TouchableOpacity
								style={[groupsStyles.actionsRoundButton, { backgroundColor: colors.primary }]}
								activeOpacity={0.8}
								onPress={() => router.push({
									pathname: "/SavedLists",
									params: { id, name, myRole, memberCount }
								})}
								accessibilityRole="button"
								accessibilityLabel="Reorder saved list"
							>
								<Ionicons name="reorder-three-outline" size={15} color="#ffffff" />
								<Text style={groupsStyles.actionsRoundText} numberOfLines={2}>Reorder saved list</Text>
							</TouchableOpacity>

						</View>

						{!!savedName && (
							<Text style={groupsStyles.actionsNote}>Saved as &quot;{savedName}&quot;. Reorder saved list has it.</Text>
						)}

						{itemCount === 0 && (
							<Text style={groupsStyles.actionsNote}>Add an item to the list first, then it can be saved.</Text>
						)}

						{listUnreadable && (
							<Text style={groupsStyles.actionsNote}>The list could not be read, so saving is off.</Text>
						)}

					</View>
				)}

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

				</ScrollView>

				<SaveListDialog
					groupId={id}
					visible={saveOpen}
					onClose={() => setSaveOpen(false)}
					onSaved={(savedList) => { setSaveOpen(false); setSavedName(savedList.name); }}
				/>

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
