import { StyleSheet } from "react-native";
import { ColorScheme } from "../../hooks/useTheme";

export const createTitleStyles = (colors: ColorScheme) => {
  const styles = StyleSheet.create({
		container: {
			flex: 1,
		},
		safeArea: {
			flex: 1,
		},
		header: {
			paddingHorizontal: 24,
			paddingVertical: 32,
			paddingBottom: 20,
		},
		titleContainer: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "center",
			marginBottom: 20,
			backgroundColor: colors.surface,
			borderRadius: 24,
			height: 70,
			borderWidth: 1,
			borderColor: colors.border,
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
			flexShrink: 1,
		},
		title: {
			fontSize: 32,
			fontWeight: "800",
			letterSpacing: -0.8,
			marginBottom: 4,
			color: colors.text,
		},
		
		
	});

	return styles;
};