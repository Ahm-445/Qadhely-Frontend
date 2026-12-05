import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useEffect, useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

import { useTheme } from "../hooks/useTheme";


// The app's own dialog, in place of Alert.alert: the system dialog looks different on Android, iOS and the
// web (where Alert.alert does nothing at all), and this one matches the app's other dialogs everywhere.
//
// showDialog takes the same arguments as Alert.alert, so it can be called from anywhere, a hook or a
// plain function included:
//
//   showDialog("Remove item", "Remove Milk from the list?", [
//       { text: "Cancel", style: "cancel" },
//       { text: "Remove", style: "destructive", onPress: () => remove() },
//   ], { tone: "danger" });
//
// <AppDialogHost /> is mounted once, in the root layout, and shows the dialogs one at a time.

export type DialogButton = {
	text: string
	style?: "default" | "cancel" | "destructive"
	onPress?: () => void
};

// the icon and its colour: information, a finished action, or a problem / something that cannot be undone
export type DialogTone = "info" | "success" | "danger";

type Dialog = {
	title: string
	message?: string
	buttons: DialogButton[]
	tone: DialogTone
};


// dialogs asked for before the host is mounted, or while another one is open, wait here
const queue: Dialog[] = [];
let notifyHost: (() => void) | null = null;

export function showDialog(title: string, message?: string, buttons?: DialogButton[], options?: { tone?: DialogTone }) {
	queue.push({
		title,
		message,
		buttons: buttons?.length ? buttons : [{ text: "OK" }],
		tone: options?.tone ?? "info",
	});
	notifyHost?.();
}


const ICONS: Record<DialogTone, "information-circle-outline" | "checkmark-circle-outline" | "alert-circle-outline"> = {
	info: "information-circle-outline",
	success: "checkmark-circle-outline",
	danger: "alert-circle-outline",
};


export function AppDialogHost() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const [dialog, setDialog] = useState<Dialog | null>(null);

	// take the next dialog when one is waiting and none is open
	useEffect(() => {
		const next = () => setDialog((current) => current ?? queue.shift() ?? null);
		notifyHost = next;
		next();
		return () => { notifyHost = null; };
	}, []);

	const toneColor = dialog?.tone === "danger" ? colors.danger : dialog?.tone === "success" ? colors.success : colors.primary;

	// a button closes the dialog first, then runs its action, so the action may open the next dialog
	const press = (button: DialogButton) => {
		setDialog(queue.shift() ?? null);
		button.onPress?.();
	};

	// the back button and a tap outside count as the cancel button, or as the only button there is
	const dismiss = () => {
		if (!dialog) return;
		const cancel = dialog.buttons.find((button) => button.style === "cancel")
			?? (dialog.buttons.length === 1 ? dialog.buttons[0] : undefined);
		if (cancel) press(cancel);
	};

	const buttonStyle = (button: DialogButton) =>
		button.style === "cancel"
			? groupsStyles.dialogCancelButton
			: { backgroundColor: button.style === "destructive" ? colors.danger : colors.primary };

	return (
		<Modal visible={!!dialog} transparent animationType="fade" onRequestClose={dismiss}>

			<Pressable style={groupsStyles.dialogBackdrop} onPress={dismiss}>

				<Pressable style={[groupsStyles.dialogCard, { backgroundColor: colors.surface }]} onPress={() => {}}>

					<View style={[groupsStyles.dialogIcon, { borderColor: toneColor }]}>
						<Ionicons name={ICONS[dialog?.tone ?? "info"]} size={28} color={toneColor} />
					</View>

					<Text style={groupsStyles.dialogTitle}>{dialog?.title}</Text>

					{!!dialog?.message && <Text style={groupsStyles.dialogText}>{dialog.message}</Text>}

					<View style={groupsStyles.dialogButtons}>
						{dialog?.buttons.map((button) => (
							<TouchableOpacity
								key={button.text}
								style={[groupsStyles.dialogButton, buttonStyle(button)]}
								activeOpacity={0.8}
								onPress={() => press(button)}
								accessibilityRole="button"
							>
								<Text style={button.style === "cancel" ? groupsStyles.dialogCancelText : groupsStyles.dialogDeleteText}>
									{button.text}
								</Text>
							</TouchableOpacity>
						))}
					</View>

				</Pressable>

			</Pressable>

		</Modal>
	);

}
