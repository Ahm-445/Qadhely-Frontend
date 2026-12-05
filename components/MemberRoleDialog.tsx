import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

import type { GroupMember } from "../hooks/useGroups";
import { useTheme } from "../hooks/useTheme";


// Members screen — a long press on a member opens this dialog with the one role change that row allows:
// US 10 "Make admin" on a regular member, or "Remove admin" on another admin (utils/memberRoles.ts).
// The dialog is the confirmation (AC-02): nothing changes until its button is pressed. It is a Modal and
// not Alert.alert, so it also works in the browser, where Alert does nothing.

export type RoleChange = "promote" | "demote";

interface MemberRoleDialogProps {
	member: GroupMember | null	// the long-pressed member; null keeps the dialog closed
	change: RoleChange | null
	onClose: () => void
	// resolves to the error to show, or null when the role was changed
	onConfirm: (member: GroupMember, change: RoleChange) => Promise<string | null>
}


function MemberRoleDialog({ member, change, onClose, onConfirm }: MemberRoleDialogProps) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	// the screen gives the dialog the member's id as its key, so each member starts clean
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const promote = change === "promote";
	const color = promote ? colors.primary : colors.danger;
	const label = promote ? "Make admin" : "Remove admin";

	const close = () => {
		if (!saving) onClose();
	};

	const confirm = async () => {
		if (!member || !change || saving) return;

		setSaving(true);
		const failure = await onConfirm(member, change);
		setSaving(false);

		if (failure) setError(failure);
		else onClose();
	};

	return (
		<Modal visible={!!member && !!change} transparent animationType="fade" onRequestClose={close}>

			<Pressable style={groupsStyles.dialogBackdrop} onPress={close}>

				<Pressable style={[groupsStyles.dialogCard, { backgroundColor: colors.surface }]} onPress={() => {}}>

					<View style={groupsStyles.dialogIcon}>
						<Ionicons name={promote ? "shield-checkmark-outline" : "shield-outline"} size={26} color={color} />
					</View>

					<Text style={groupsStyles.dialogTitle}>{label}?</Text>

					<Text style={groupsStyles.dialogGroupName} numberOfLines={2}>{member?.handleName}</Text>

					<Text style={groupsStyles.dialogText}>
						{promote
							? "They will be able to manage the list and its members."
							: "They will become a regular member and will no longer be able to manage the list or its members."}
					</Text>

					{!!error && <Text style={groupsStyles.dialogError}>{error}</Text>}

					<View style={groupsStyles.dialogButtons}>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, groupsStyles.dialogCancelButton]}
							activeOpacity={0.8}
							disabled={saving}
							onPress={close}
						>
							<Text style={groupsStyles.dialogCancelText}>Cancel</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, { backgroundColor: color }, saving && groupsStyles.dialogButtonDisabled]}
							activeOpacity={0.8}
							disabled={saving}
							onPress={confirm}
							accessibilityRole="button"
						>
							{saving
								? <ActivityIndicator color="#ffffff" />
								: <Text style={groupsStyles.dialogDeleteText}>{label}</Text>}
						</TouchableOpacity>

					</View>

				</Pressable>

			</Pressable>

		</Modal>
	);

}


export default MemberRoleDialog;
