import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Modal, Pressable, Text, TouchableOpacity } from "react-native";

import type { Group } from "../hooks/useGroups";
import { useTheme } from "../hooks/useTheme";


// Home — long press on a group opens these options:
// US 09: "Leave group" for everyone; US 08: "Delete group" for the Group Creator only.

interface GroupOptionsDialogProps {
	group: Group | null	// the long-pressed group; null keeps the dialog closed
	onClose: () => void
	onShare: (group: Group) => void
	onLeave: (group: Group) => void
	onDelete: (group: Group) => void
}


function GroupOptionsDialog({ group, onClose, onShare, onLeave, onDelete }: GroupOptionsDialogProps) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	// US 06: the Group Creator and admins invite, the same rule as the members screen
	const canInvite = group?.myRole === "creator" || group?.myRole === "admin";

	const option = (icon: "share-outline" | "exit-outline" | "trash-outline", label: string, color: string, onPress: () => void) => (
		<TouchableOpacity
			style={[groupsStyles.dialogAckRow, { marginTop: 12 }]}
			activeOpacity={0.8}
			onPress={onPress}
			accessibilityRole="button"
		>
			<Ionicons name={icon} size={22} color={color} />
			<Text style={[groupsStyles.dialogAckText, { color }]}>{label}</Text>
		</TouchableOpacity>
	);

	return (
		<Modal visible={!!group} transparent animationType="fade" onRequestClose={onClose}>

			<Pressable style={groupsStyles.dialogBackdrop} onPress={onClose}>

				<Pressable style={[groupsStyles.dialogCard, { backgroundColor: colors.surface }]} onPress={() => {}}>

					<Text style={groupsStyles.dialogGroupName} numberOfLines={2}>{group?.name}</Text>

					{group && canInvite && option("share-outline", "Share invite", colors.primary, () => onShare(group))}

					{group && option("exit-outline", "Leave group", colors.danger, () => onLeave(group))}

					{group?.myRole === "creator" && option("trash-outline", "Delete group", colors.danger, () => onDelete(group))}

					<TouchableOpacity
						style={[groupsStyles.dialogButton, groupsStyles.dialogCancelButton, { flex: 0, marginTop: 20 }]}
						activeOpacity={0.8}
						onPress={onClose}
					>
						<Text style={groupsStyles.dialogCancelText}>Cancel</Text>
					</TouchableOpacity>

				</Pressable>

			</Pressable>

		</Modal>
	);

}


export default GroupOptionsDialog;
