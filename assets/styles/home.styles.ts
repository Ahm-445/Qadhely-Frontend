import { StyleSheet } from "react-native";
import { ColorScheme } from "../../hooks/useTheme";

export const createHomeStyles = (colors: ColorScheme) => {
  const styles = StyleSheet.create({
		container: {
			flex: 1,
		},
		safeArea: {
			flex: 1,
		},
		loadingContainer: {
			flex: 1,
			justifyContent: "center",
			alignItems: "center",
		},
		loadingText: {
			marginTop: 20,
			fontSize: 18,
			fontWeight: "500",
			color: colors.text,
		},
		header: {
			paddingHorizontal: 24,
			paddingVertical: 32,
			paddingBottom: 24,
		},
		titleContainer: {
			flexDirection: "row",
			alignItems: "center",
			marginBottom: 20,
		},
		iconContainer: {
			width: 56,
			height: 56,
			borderRadius: 18,
			justifyContent: "center",
			alignItems: "center",
			marginRight: 16,
		},
		titleTextContainer: {
			flex: 1,
		},
		title: {
			fontSize: 32,
			fontWeight: "800",
			letterSpacing: -0.8,
			marginBottom: 4,
			color: colors.text,
		},
		subtitle: {
			fontSize: 17,
			fontWeight: "500",
			color: colors.textMuted,
		},
		progressContainer: {
			marginTop: 8,
		},
		progressBarContainer: {
			flexDirection: "row",
			alignItems: "center",
			gap: 16,
		},
		progressBar: {
			flex: 1,
			height: 12,
			borderRadius: 6,
			overflow: "hidden",
			backgroundColor: colors.border,
		},
		progressFill: {
			height: "100%",
			borderRadius: 6,
		},
		progressText: {
			fontSize: 16,
			fontWeight: "700",
			minWidth: 40,
			textAlign: "right",
			color: colors.success,
		},
		inputSection: {
			paddingHorizontal: 24,
			paddingBottom: 12,
		},
		inputWrapper: {
			flexDirection: "row",
			alignItems: "flex-end",
			gap: 16,
		},
		input: {
			flex: 1,
			borderWidth: 1.5,
			borderRadius: 18,
			paddingHorizontal: 20,
			paddingVertical: 16,
			fontSize: 17,
			maxHeight: 120,
			fontWeight: "500",
			backgroundColor: colors.backgrounds.input,
			borderColor: colors.border,
			color: colors.text,
		},
		inputFocused: {
			borderColor: colors.primary,
		},
		addButton: {
			width: 56,
			height: 56,
			borderRadius: 28,
			justifyContent: "center",
			alignItems: "center",
		},
		addButtonDisabled: {
			opacity: 0.5,
		},
		todoList: {
			flex: 1,
		},
		todoListContent: {
			paddingHorizontal: 24,
			paddingBottom: 100,
		},
		emptyListContainer: {
			flexGrow: 1,
			justifyContent: "center",
		},
		todoItemWrapper: {
			marginVertical: 12,
		},
		todoItem: {
			flexDirection: "row",
			alignItems: "flex-start",
			padding: 20,
			borderRadius: 24,
			shadowColor: colors.shadow,
			shadowOpacity: 0.08,
			shadowRadius: 14,
			elevation: 2,
			shadowOffset: { width: 0, height: 6 },
		},
		checkbox: {
			marginRight: 16,
			marginTop: 2,
		},
		checkboxInner: {
			width: 32,
			height: 32,
			borderRadius: 16,
			borderWidth: 2,
			justifyContent: "center",
			alignItems: "center",
		},
		todoTextContainer: {
			flex: 1,
		},
		todoText: {
			fontSize: 17,
			lineHeight: 24,
			fontWeight: "500",
			marginBottom: 16,
			color: colors.text,
		},
		todoActions: {
			flexDirection: "row",
			gap: 12,
		},
		actionButton: {
			width: 40,
			height: 40,
			borderRadius: 20,
			justifyContent: "center",
			alignItems: "center",
		},
		editContainer: {
			flex: 1,
		},
		editInput: {
			borderWidth: 1.5,
			borderRadius: 18,
			paddingHorizontal: 16,
			paddingVertical: 12,
			fontSize: 17,
			fontWeight: "500",
			marginBottom: 16,
			backgroundColor: colors.backgrounds.editInput,
			borderColor: colors.primary,
			color: colors.text,
		},
		editButtons: {
			flexDirection: "row",
			gap: 12,
		},
		editButton: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingHorizontal: 16,
			paddingVertical: 10,
			borderRadius: 999,
		},
		editButtonText: {
			color: "#ffffff",
			fontSize: 14,
			fontWeight: "600",
		},
		emptyContainer: {
			alignItems: "center",
			justifyContent: "center",
			paddingVertical: 80,
		},
		emptyIconContainer: {
			width: 120,
			height: 120,
			borderRadius: 60,
			justifyContent: "center",
			alignItems: "center",
			marginBottom: 24,
		},
		emptyText: {
			fontSize: 24,
			fontWeight: "700",
			marginBottom: 8,
			color: colors.text,
		},
		emptySubtext: {
			fontSize: 17,
			textAlign: "center",
			paddingHorizontal: 40,
			lineHeight: 24,
			color: colors.textMuted,
		},

		backButtonContainer: {
			paddingLeft: 10,
			flexDirection: "row"
		},
		backButton: {
			padding: 8,
			backgroundColor: colors.surface,
			borderRadius: 20,
			flexDirection: "row",
			// the arrow sits level with "Back", not at the top of the row
			alignItems: "center"
		},
		backButtonText: {
			fontSize: 20,
			fontWeight: "500",
			color: colors.text,
		},
		/* ------------------------ home header (greeting + options) ------------------------ */
		homeHeader: {
			flexDirection: "row",
			justifyContent: "space-between",
			alignItems: "center",
			paddingHorizontal: 24,
			paddingVertical: 32,
			paddingBottom: 20,
			zIndex: 10,
		},
		greetingContainer: {
			flexShrink: 1,
		},
		greetingText: {
			fontSize: 15,
			fontWeight: "500",
			color: colors.textMuted,
		},
		handleNameText: {
			fontSize: 30,
			fontWeight: "800",
			letterSpacing: -0.6,
			marginTop: 2,
			color: colors.text,
		},
		optionsWrapper: {
			position: "relative",
			zIndex: 10,
		},
		optionsButton: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingVertical: 8,
			paddingHorizontal: 14,
			borderRadius: 999,
			backgroundColor: colors.primary,
		},
		optionsButtonText: {
			fontSize: 16,
			fontWeight: "600",
			color: "#ffffff",
		},
		optionsDropdown: {
			position: "absolute",
			top: 46,
			right: 0,
			minWidth: 160,
			paddingVertical: 6,
			borderRadius: 18,
			borderWidth: 1,
			backgroundColor: colors.surface,
			borderColor: colors.border,
			shadowColor: colors.shadow,
			shadowOffset: { width: 0, height: 4 },
			shadowOpacity: 0.12,
			shadowRadius: 16,
			elevation: 4,
		},
		optionRow: {
			flexDirection: "row",
			alignItems: "center",
			gap: 10,
			paddingVertical: 12,
			paddingHorizontal: 16,
		},
		logoutText: {
			fontSize: 16,
			fontWeight: "600",
			color: colors.danger,
		},

		/* ----------------------- delete account (US 04) ----------------------- */
		deleteBackdrop: {
			flex: 1,
			justifyContent: "center",
			padding: 24,
			backgroundColor: "rgba(28, 36, 32, 0.5)",
		},
		deleteCard: {
			borderRadius: 28,
			padding: 24,
			backgroundColor: colors.surface,
		},
		deleteIcon: {
			alignSelf: "center",
			width: 60,
			height: 60,
			borderRadius: 30,
			justifyContent: "center",
			alignItems: "center",
			marginBottom: 12,
			borderWidth: 2,
			borderColor: colors.danger,
		},
		deleteTitle: {
			fontSize: 21,
			fontWeight: "800",
			textAlign: "center",
			color: colors.text,
			letterSpacing: -0.3,
		},
		deleteText: {
			fontSize: 15,
			fontWeight: "500",
			lineHeight: 22,
			textAlign: "center",
			marginTop: 10,
			color: colors.textMuted,
		},
		deleteAckRow: {
			flexDirection: "row",
			alignItems: "center",
			gap: 10,
			marginTop: 20,
			paddingVertical: 12,
			paddingHorizontal: 14,
			borderRadius: 16,
			borderWidth: 1.5,
			borderColor: colors.border,
		},
		deleteAckText: {
			flex: 1,
			fontSize: 15,
			fontWeight: "600",
			color: colors.text,
		},
		deleteError: {
			fontSize: 14,
			fontWeight: "500",
			textAlign: "center",
			marginTop: 12,
			color: colors.danger,
		},
		deleteButtons: {
			flexDirection: "row",
			gap: 12,
			marginTop: 20,
		},
		deleteButton: {
			flex: 1,
			height: 52,
			borderRadius: 26,
			justifyContent: "center",
			alignItems: "center",
			paddingHorizontal: 12,
		},
		deleteCancelButton: {
			borderWidth: 0,
			borderColor: colors.border,
			backgroundColor: colors.border,
		},
		deleteConfirmButton: {
			backgroundColor: colors.danger,
		},
		deleteButtonDisabled: {
			opacity: 0.45,
		},
		deleteCancelText: {
			fontSize: 16,
			fontWeight: "600",
			color: colors.text,
		},
		deleteConfirmText: {
			fontSize: 16,
			fontWeight: "700",
			color: "#ffffff",
		},


	});

	return styles;
};