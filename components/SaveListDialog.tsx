import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Text, TextInput, TouchableOpacity, View } from "react-native";

import useSavedLists, { SAVED_LIST_NAME_MAX, type SavedListSummary } from "../hooks/useSavedLists";
import { useTheme } from "../hooks/useTheme";


// US 31 AC-1 - the admin names the list they are saving.
// The name is the group's own: the backend refuses one it already holds (NAME_TAKEN), capitals and
// spaces ignored, and that answer is shown here so the admin can pick another name.

interface SaveListDialogProps {
	groupId: string
	visible: boolean
	onClose: () => void
	onSaved: (savedList: SavedListSummary) => void
}


function SaveListDialog({ groupId, visible, onClose, onSaved }: SaveListDialogProps) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { saveList } = useSavedLists();

	const [name, setName] = useState("");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");


	// closing clears the field, so the next list starts with an empty name
	const close = () => {
		if (saving) return;
		setName("");
		setError("");
		onClose();
	};


	const handleSave = async () => {

		const trimmed = name.trim();

		if (trimmed === "") {
			setError("Give the list a name.");
			return;
		}

		setSaving(true);
		const result = await saveList(groupId, trimmed);
		setSaving(false);

		if (!result.success) {
			setError(result.error);
			return;
		}

		setName("");
		setError("");
		onSaved(result.data.savedList);
	};


	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>

			{/* "padding" on Android too: the app draws edge to edge, so the window no longer shrinks for the keyboard */}
			<KeyboardAvoidingView style={groupsStyles.modalBackdrop} behavior="padding">

				<View style={groupsStyles.modalCard}>

					<View style={groupsStyles.dialogIcon}>
						<Ionicons name="save-outline" size={26} color={colors.success} />
					</View>

					<Text style={groupsStyles.dialogTitle}>Save this list</Text>

					<Text style={groupsStyles.dialogText}>
						Every item on the list, with its quantity, is kept under this name, so it can be put back later.
					</Text>

					<TextInput
						style={groupsStyles.input}
						value={name}
						onChangeText={(text) => { setName(text); setError(""); }}
						maxLength={SAVED_LIST_NAME_MAX}
						placeholder="For example: Weekly shop"
						placeholderTextColor={colors.textMuted}
						autoFocus
						returnKeyType="done"
						onSubmitEditing={handleSave}
						accessibilityLabel="Saved list name"
					/>

					{!!error && <Text style={groupsStyles.modalError}>{error}</Text>}

					<View style={groupsStyles.modalActions}>

						<TouchableOpacity style={groupsStyles.modalButton} activeOpacity={0.8} onPress={close} accessibilityRole="button">
							<Text style={groupsStyles.modalButtonText}>Cancel</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={[groupsStyles.modalButton, groupsStyles.modalButtonPrimary, saving && groupsStyles.createButtonDisabled]}
							activeOpacity={0.8}
							onPress={handleSave}
							disabled={saving}
							accessibilityRole="button"
							accessibilityState={{ disabled: saving }}
						>
							{saving
								? <ActivityIndicator color="#ffffff" />
								: <Text style={[groupsStyles.modalButtonText, groupsStyles.modalButtonPrimaryText]}>Save list</Text>}
						</TouchableOpacity>

					</View>

				</View>

			</KeyboardAvoidingView>

		</Modal>
	);

}


export default SaveListDialog;
