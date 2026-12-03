import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

import useGroups from "../hooks/useGroups";
import type { Group, LeaveOutcome } from "../hooks/useGroups";
import { useTheme } from "../hooks/useTheme";


// US 09 — Leaving Shopping List Groups
// Opened from the long-press options on Home and from the "Leave group" button on the members page.
// AC-04: every user confirms before leaving.
// AC-02: when the Group Creator leaves and another admin exists, one of the admins (picked at
//        random by the backend) becomes the Group Creator; the dialog says so.
// AC-03 / AC-05: when the Group Creator is the only admin, leaving deletes the group for everyone:
//        the dialog shows that warning and "Leave and delete" stays disabled until the user ticks
//        that they understand it is irreversible.
// The backend has the final word: if it answers LEAVE_DELETES_GROUP the dialog switches to the warning.

export type LeavableGroup = Pick<Group, "id" | "name" | "myRole">

interface LeaveGroupDialogProps {
	group: LeavableGroup | null	// the group to leave; null keeps the dialog closed
	onClose: () => void
	onLeft: (group: LeavableGroup, outcome: LeaveOutcome) => void
}


// the dialog's state starts fresh for every group: the body is keyed by the group's id
function LeaveGroupDialog({ group, onClose, onLeft }: LeaveGroupDialogProps) {
	return group
		? <LeaveGroupBody key={group.id} group={group} onClose={onClose} onLeft={onLeft} />
		: null;
}


function LeaveGroupBody({ group, onClose, onLeft }: LeaveGroupDialogProps & { group: LeavableGroup }) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { getGroupMembers, leaveGroup } = useGroups();

	// the creator only: is anyone else an admin? (null while checking)
	const [otherAdminExists, setOtherAdminExists] = useState<boolean | null>(null);
	const [memberCount, setMemberCount] = useState<number | null>(null);
	const [rolesUnknown, setRolesUnknown] = useState(false);	// the members list could not be loaded
	const [acknowledged, setAcknowledged] = useState(false);
	const [leaving, setLeaving] = useState(false);
	const [error, setError] = useState("");

	const isCreator = group.myRole === "creator";
	const checking = isCreator && otherAdminExists === null;
	const willDelete = isCreator && otherAdminExists === false;


	// the creator's dialog depends on the other members' roles (the US 30 members list)
	const applyMembers = (result: Awaited<ReturnType<typeof getGroupMembers>>) => {
		if (result.success) {
			setOtherAdminExists(result.data.members.some((m) => !m.isMe && m.role === "admin"));
			setMemberCount(result.data.members.length);
			setRolesUnknown(false);
		}
		else {
			// let the backend decide: it answers LEAVE_DELETES_GROUP if leaving would delete the group
			setOtherAdminExists(true);
			setMemberCount(null);
			setRolesUnknown(true);
		}
	};

	const checkMembers = (target: LeavableGroup) => {
		setOtherAdminExists(null);
		getGroupMembers(target.id).then(applyMembers);
	};

	useEffect(() => {
		if (group.myRole === "creator") getGroupMembers(group.id).then(applyMembers);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);


	const close = () => {
		if (leaving) return;
		onClose();
	};


	const handleLeave = async () => {
		setLeaving(true);
		setError("");

		const result = await leaveGroup(group.id, willDelete && acknowledged);

		setLeaving(false);

		if (!result.success) {
			if (result.code === "LEAVE_DELETES_GROUP") {
				// the group has no other admin (any more): show the deletion warning instead
				setOtherAdminExists(false);
				setAcknowledged(false);
				setError("You are now the only admin of this group, so leaving will delete it.");
				return;
			}
			if (result.code === "GROUP_CHANGED" && isCreator) checkMembers(group);
			setError(result.error);
			return;
		}

		onLeft(group, result.data.outcome);
	};


	const membersText = memberCount === null
		? "all its members"
		: `all ${memberCount} ${memberCount === 1 ? "member" : "members"}`;

	const title = willDelete ? "Leave and delete group?" : "Leave group?";

	const text = willDelete
		? `You are the only admin of this group. If you leave, the group and its shopping list will be deleted for ${membersText}, and everyone will be removed from it. This can't be undone.`
		: isCreator && !rolesUnknown
			? "You will no longer see this group or its shopping list. One of the group's admins will be picked at random to become the new Group Creator."
			: "You will no longer see this group or its shopping list. To come back, an admin has to add you again.";

	const canLeave = !checking && !leaving && (!willDelete || acknowledged);


	return (
		<Modal visible transparent animationType="fade" onRequestClose={close}>

			<Pressable style={groupsStyles.dialogBackdrop} onPress={close}>

				<Pressable style={[groupsStyles.dialogCard, { backgroundColor: colors.surface }]} onPress={() => {}}>

					<View style={groupsStyles.dialogIcon}>
						<Ionicons name={willDelete ? "warning-outline" : "exit-outline"} size={26} color={colors.danger} />
					</View>

					<Text style={groupsStyles.dialogTitle}>{title}</Text>

					<Text style={groupsStyles.dialogGroupName} numberOfLines={2}>{group.name}</Text>

					{checking ? (
						<ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
					) : (
						<Text style={groupsStyles.dialogText}>{text}</Text>
					)}

					{willDelete && (
						<TouchableOpacity
							style={groupsStyles.dialogAckRow}
							activeOpacity={0.8}
							disabled={leaving}
							onPress={() => setAcknowledged((v) => !v)}
							accessibilityRole="checkbox"
							accessibilityState={{ checked: acknowledged }}
						>
							<Ionicons
								name={acknowledged ? "checkbox" : "square-outline"}
								size={22}
								color={acknowledged ? colors.danger : colors.textMuted}
							/>
							<Text style={groupsStyles.dialogAckText}>I understand the group will be deleted and this can&apos;t be undone</Text>
						</TouchableOpacity>
					)}

					{!!error && <Text style={groupsStyles.dialogError}>{error}</Text>}

					<View style={groupsStyles.dialogButtons}>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, groupsStyles.dialogCancelButton]}
							activeOpacity={0.8}
							disabled={leaving}
							onPress={close}
						>
							<Text style={groupsStyles.dialogCancelText}>Cancel</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, groupsStyles.dialogDeleteButton, !canLeave && groupsStyles.dialogButtonDisabled]}
							activeOpacity={0.8}
							disabled={!canLeave}
							onPress={handleLeave}
						>
							{leaving
								? <ActivityIndicator color="#ffffff" />
								: <Text style={groupsStyles.dialogDeleteText}>{willDelete ? "Leave and delete" : "Leave group"}</Text>}
						</TouchableOpacity>

					</View>

				</Pressable>

			</Pressable>

		</Modal>
	);

}


export default LeaveGroupDialog;
