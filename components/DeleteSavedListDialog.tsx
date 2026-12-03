import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

import useSavedLists, { type SavedListSummary } from "../hooks/useSavedLists";
import { useTheme } from "../hooks/useTheme";


// US 31 - deleting a saved list, from a long press on it.
// The long press is the first signal, so this is the confirmation: the list is a snapshot, and
// deleting it never touches the active list. The backend is asked with confirmed: true, and refuses
// without it, the same rule deleting a group has (US 08).

interface DeleteSavedListDialogProps {
	groupId: string
	savedList: SavedListSummary | null	// the list to delete; null keeps the dialog closed
	onClose: () => void
	onDeleted: (savedList: SavedListSummary) => void
}


function DeleteSavedListDialog({ groupId, savedList, onClose, onDeleted }: DeleteSavedListDialogProps) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { deleteSavedList } = useSavedLists();

	const [acknowledged, setAcknowledged] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [error, setError] = useState("");


	// closing resets the dialog, so the warning is read again for the next list
	const close = () => {
		if (deleting) return;
		setAcknowledged(false);
		setError("");
		onClose();
	};


	const handleDelete = async () => {

		if (!savedList) return;

		setDeleting(true);
		setError("");

		const result = await deleteSavedList(groupId, savedList.id);

		setDeleting(false);

		if (!result.success) {
			setError(result.error);
			return;
		}

		setAcknowledged(false);
		onDeleted(savedList);
	};


	const itemText = savedList
		? `${savedList.itemCount} ${savedList.itemCount === 1 ? "item" : "items"}`
		: "";


	return (
		<Modal visible={!!savedList} transparent animationType="fade" onRequestClose={close}>

			<Pressable style={groupsStyles.dialogBackdrop} onPress={close}>

				<Pressable style={[groupsStyles.dialogCard, { backgroundColor: colors.surface }]} onPress={() => {}}>

					<View style={groupsStyles.dialogIcon}>
						<Ionicons name="trash-outline" size={26} color={colors.danger} />
					</View>

					<Text style={groupsStyles.dialogTitle}>Delete saved list?</Text>

					<Text style={groupsStyles.dialogGroupName} numberOfLines={2}>{savedList?.name}</Text>

					<Text style={groupsStyles.dialogText}>
						Its {itemText} will be deleted for the whole group. The list you are shopping now stays as it is. This can&apos;t be undone.
					</Text>

					{/* the same rule as deleting a group (US 08 AC-02): the person says they know it cannot be undone */}
					<TouchableOpacity
						style={groupsStyles.dialogAckRow}
						activeOpacity={0.8}
						disabled={deleting}
						onPress={() => setAcknowledged((v) => !v)}
						accessibilityRole="checkbox"
						accessibilityState={{ checked: acknowledged }}
					>
						<Ionicons
							name={acknowledged ? "checkbox" : "square-outline"}
							size={22}
							color={acknowledged ? colors.danger : colors.textMuted}
						/>
						<Text style={groupsStyles.dialogAckText}>I understand this action is irreversible</Text>
					</TouchableOpacity>

					{!!error && <Text style={groupsStyles.dialogError}>{error}</Text>}

					<View style={groupsStyles.dialogButtons}>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, groupsStyles.dialogCancelButton]}
							activeOpacity={0.8}
							disabled={deleting}
							onPress={close}
						>
							<Text style={groupsStyles.dialogCancelText}>Cancel</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={[groupsStyles.dialogButton, groupsStyles.dialogDeleteButton, (!acknowledged || deleting) && groupsStyles.dialogButtonDisabled]}
							activeOpacity={0.8}
							disabled={!acknowledged || deleting}
							onPress={handleDelete}
						>
							{deleting
								? <ActivityIndicator color="#ffffff" />
								: <Text style={groupsStyles.dialogDeleteText}>Delete list</Text>}
						</TouchableOpacity>

					</View>

				</Pressable>

			</Pressable>

		</Modal>
	);

}


export default DeleteSavedListDialog;
