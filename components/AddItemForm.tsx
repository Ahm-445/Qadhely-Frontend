import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	Animated,
	Modal,
	Pressable,
	ScrollView,
	StatusBar,
	Text,
	TextInput,
	TouchableOpacity,
	View
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import BackButton from "./BackButton";
import useSheetDrag from "../hooks/useSheetDrag";
import { showDialog } from "./AppDialog";
import { useGroup } from "../hooks/useGroup";
import useGroups, { type ListItem } from "../hooks/useGroups";
import { useTheme } from "../hooks/useTheme";
import { catalogItemSize, catalogItemTitle, getCatalogItem, listItemName } from "../services/catalog";
import {
	UNITS,
	UNIT_LABELS,
	allowsDecimal,
	parseQuantity,
	quantityForUnit,
	validateQuantity,
	type Unit
} from "../utils/quantity";


// US 12 — Add an item to the group's shopping list.
//
// The screen is opened with a catalog item id: the search bar (the "Add items" tab) will pass the
// item the user tapped, and this screen collects the quantity and the unit and sends the POST.
// The group comes from hooks/useGroup — the (tabs) layout handed it down, so the id is already here.

interface AddItemFormProps {
	/** The catalog item the user picked. */
	itemId: string
	/** The item is on the list — go back to the search. */
	onAdded: () => void
	/** The user backed out without adding. */
	onCancel: () => void
	/** US 22: replace this not-found item instead of adding a new one (quantity and unit start from it). */
	replacing?: ListItem
	/** US 23: start with this quantity and unit — the amount a suggestion says the group usually takes. */
	initialQuantity?: string
	initialUnit?: Unit
}


function AddItemForm({ itemId, onAdded, onCancel, replacing, initialQuantity = "", initialUnit }: AddItemFormProps) {

	const { colors } = useTheme();
	// the app draws edge to edge: keep the sheet's content clear of Android's navigation bar
	const insets = useSafeAreaInsets();
	const groupsStyles = createGroupsStyles(colors);

	const { id: groupId, name: groupName } = useGroup();
	const { addListItem, replaceListItem } = useGroups();

	// the catalog lookup is the one place that knows an item's details
	const item = useMemo(() => getCatalogItem(itemId), [itemId]);

	// US 22 / US 23: the form starts from the item being replaced, else from the suggested amount, else empty
	const startUnit: Unit = replacing?.unit ?? initialUnit ?? "piece";

	const [quantity, setQuantity] = useState(() => quantityForUnit(replacing ? String(replacing.quantity) : initialQuantity, startUnit));
	const [unit, setUnit] = useState<Unit>(startUnit);
	const [unitPickerOpen, setUnitPickerOpen] = useState(false);
	const closeUnitPicker = useCallback(() => setUnitPickerOpen(false), []);
	const unitSheetDrag = useSheetDrag(unitPickerOpen, closeUnitPicker);
	const [quantityFocused, setQuantityFocused] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// `saving` only reaches the button on the next render, and two taps can land before that:
	// the ref is what stops the second POST, which the server would accept as a second row
	const savingRef = useRef(false);

	const quantityError = validateQuantity(quantity, unit);
	const canAdd = item !== null && quantityError === null && !saving;


	const handleQuantityChange = (text: string) => {
		setQuantity(quantityForUnit(text, unit));
		setError(null);
	};


	// AC-03: the unit decides whether a decimal point is allowed, so a quantity already typed or
	// suggested is re-checked against the new unit instead of being sent as it stands.
	const handleUnitChange = (next: Unit) => {
		setUnitPickerOpen(false);
		setQuantity((current) => quantityForUnit(current, next));
		setUnit(next);
		setError(null);
	};


	const handleAdd = async () => {
		if (savingRef.current || !canAdd) return;

		const value = parseQuantity(quantity, unit);
		if (value === null) return;

		savingRef.current = true;
		setSaving(true);
		setError(null);

		const change = { catalogItemId: item.id, quantity: value, unit };
		const result = replacing
			? await replaceListItem(groupId, replacing.id, change)
			: await addListItem(groupId, change);

		savingRef.current = false;
		setSaving(false);

		if (!result.success) {
			setError(result.error);
			return;
		}

		if (!replacing) showDialog("Added to the list", catalogItemTitle(item), undefined, { tone: "success" });
		onAdded();
	};


	// The catalog has no such item (possible once the real lookup replaces the fixture).
	if (!item) {

		return (
			<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

				<StatusBar barStyle={colors.statusBarStyle} />

				<SafeAreaView edges={["top", "left", "right", "bottom"]} style={groupsStyles.safeArea}>

					<BackButton onPress={onCancel} />

					<View style={groupsStyles.formSection}>

						<LinearGradient colors={colors.gradients.surface} style={groupsStyles.missingCard}>
							<Text style={groupsStyles.missingTitle}>Item not found</Text>
							<Text style={groupsStyles.missingText}>
								The catalog has no item with the id {itemId}. Pick another item and try again.
							</Text>
						</LinearGradient>

					</View>

				</SafeAreaView>

			</LinearGradient>
		);
	}


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			{/* "bottom" adds space only where the screen reaches Android's navigation bar: in the full-screen
			    Replace view; in the Add items tab the tab bar is below it, so nothing is added */}
			<SafeAreaView edges={["top", "left", "right", "bottom"]} style={groupsStyles.safeArea}>

				<BackButton onPress={onCancel} />

				<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={groupsStyles.formSection}>

					<Text style={groupsStyles.sectionTitle} numberOfLines={2}>
						{replacing ? `Replace ${listItemName(replacing)}` : `Add item${groupName ? ` · ${groupName}` : ""}`}
					</Text>

					<LinearGradient colors={colors.gradients.surface} style={groupsStyles.itemCard}>

						<View style={[groupsStyles.itemImageWrap, { backgroundColor: colors.backgrounds.editInput }]}>
							{item.image ? (
								<Image
									source={{ uri: item.image }}
									style={groupsStyles.itemImage}
									contentFit="cover"
									transition={200}
									accessibilityLabel={catalogItemTitle(item)}
								/>
							) : (
								<Ionicons name="image-outline" size={32} color={colors.textMuted} />
							)}
						</View>

						<View style={groupsStyles.itemTextContainer}>

							{item.brand_en ? <Text style={groupsStyles.itemBrand} numberOfLines={1}>{item.brand_en}</Text> : null}

							<Text style={groupsStyles.itemName} numberOfLines={3}>{item.name_en}</Text>

							{catalogItemSize(item) !== "" ? <Text style={groupsStyles.itemSize}>{catalogItemSize(item)}</Text> : null}

							{item.store ? (
								<View style={groupsStyles.itemStore}>
									<Ionicons name="storefront-outline" size={14} color={colors.textMuted} />
									<Text style={groupsStyles.itemStoreText} numberOfLines={1}>{item.store}</Text>
								</View>
							) : null}

						</View>

					</LinearGradient>

					<View style={[groupsStyles.quantityRow, { marginTop: 24 }]}>

						<View style={groupsStyles.quantityField}>

							<Text style={groupsStyles.label}>Quantity</Text>

							<TextInput
								style={[
									groupsStyles.input,
									groupsStyles.quantityInput,
									quantityFocused && groupsStyles.inputFocused,
									quantityError !== null && quantity !== "" && groupsStyles.quantityInputInvalid
								]}
								value={quantity}
								onChangeText={handleQuantityChange}
								onFocus={() => setQuantityFocused(true)}
								onBlur={() => setQuantityFocused(false)}
								placeholder="0"
								placeholderTextColor={colors.textMuted}
								keyboardType={allowsDecimal(unit) ? "decimal-pad" : "number-pad"}
								inputMode={allowsDecimal(unit) ? "decimal" : "numeric"}
								returnKeyType="done"
								editable={!saving}
								accessibilityLabel={`Quantity in ${UNIT_LABELS[unit].toLowerCase()}`}
							/>

						</View>

						<View>

							<Text style={groupsStyles.label}>Unit</Text>

							<TouchableOpacity
								style={groupsStyles.unitSelect}
								activeOpacity={0.8}
								onPress={() => setUnitPickerOpen(true)}
								disabled={saving}
								accessibilityRole="button"
								accessibilityLabel={`Unit: ${UNIT_LABELS[unit]}. Opens the unit list.`}
							>
								<Text style={groupsStyles.unitSelectText}>{UNIT_LABELS[unit]}</Text>
								<Ionicons name="chevron-down" size={18} color={colors.textMuted} />
							</TouchableOpacity>

						</View>

					</View>

					{quantity !== "" && quantityError !== null ? (
						<Text style={groupsStyles.fieldError}>{quantityError}</Text>
					) : (
						<Text style={groupsStyles.fieldHint}>
							{allowsDecimal(unit)
								? "Weight can have a decimal point, e.g. 1.5"
								: "Whole numbers only, 0 and up"}
						</Text>
					)}

					{error !== null && <Text style={groupsStyles.fieldError}>{error}</Text>}

				</ScrollView>

				<View style={groupsStyles.footer}>

					<TouchableOpacity
						activeOpacity={0.8}
						onPress={handleAdd}
						disabled={!canAdd}
						accessibilityRole="button"
						accessibilityState={{ disabled: !canAdd }}
					>
						<LinearGradient
							colors={canAdd ? colors.gradients.primary : colors.gradients.muted}
							style={groupsStyles.createButton}
							start={{ x: 0, y: 0 }}
							end={{ x: 1, y: 1 }}
						>

							{saving ? (
								<ActivityIndicator color="#ffffff" />
							) : (
								<>
									<Ionicons name="add-circle-outline" size={24} color="#ffffff" />
									<Text style={groupsStyles.createButtonText}>{replacing ? "Replace item" : "Add to list"}</Text>
								</>
							)}

						</LinearGradient>
					</TouchableOpacity>

				</View>

				<Modal
					visible={unitPickerOpen}
					transparent
					animationType="fade"
					onRequestClose={() => setUnitPickerOpen(false)}
				>

					<Pressable style={groupsStyles.sheetBackdrop} onPress={() => setUnitPickerOpen(false)}>

						<Animated.View style={[groupsStyles.sheet, { backgroundColor: colors.surface, paddingBottom: groupsStyles.sheet.paddingBottom + insets.bottom }, unitSheetDrag.sheetStyle]}>

							<View {...unitSheetDrag.dragHandlers}>
								<View style={groupsStyles.sheetHandle} />
								<Text style={groupsStyles.sheetTitle}>Unit</Text>
							</View>

							{UNITS.map((option) => (
								<TouchableOpacity
									key={option}
									style={groupsStyles.sheetOption}
									activeOpacity={0.8}
									onPress={() => handleUnitChange(option)}
									accessibilityRole="button"
									accessibilityState={{ selected: option === unit }}
								>
									<Text
										style={[
											groupsStyles.sheetOptionText,
											option === unit && groupsStyles.sheetOptionTextSelected
										]}
									>
										{UNIT_LABELS[option]}
									</Text>

									{option === unit && <Ionicons name="checkmark" size={20} color={colors.primary} />}
								</TouchableOpacity>
							))}

						</Animated.View>

					</Pressable>

				</Modal>

			</SafeAreaView>

		</LinearGradient>
	);

}


export default AddItemForm;
