import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, StatusBar, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { showDialog } from "../../components/AppDialog";
import GroupHeader from "../../components/GroupHeader";
import ItemCard from "../../components/ItemCard";
import { groupEntryHref } from "../../hooks/useGroup";
import useSavedLists, { type ReorderEntry, type SavedListItem } from "../../hooks/useSavedLists";
import { useTheme } from "../../hooks/useTheme";
import { listItemName } from "../../services/catalog";
import { UNITS, UNIT_LABELS, allowsDecimal, quantityForUnit, sanitizeQuantityInput, validateQuantity, type Unit } from "../../utils/quantity";


// US 24 AC-5 - the saved list as it will be put back, before anything reaches the active list.
// The admin can change an item's quantity or take it off; what the button sends is this list, not the
// saved one. The rows are drawn with the same card the active list uses, without the found / not found
// buttons: an item coming back is pending (AC-4), so there is nothing to mark yet.
// AC-2: one button puts the whole list back.

type ReviewParams = {
	id: string
	name: string
	myRole: "creator" | "admin" | "member"
	memberCount: string
	savedListId: string
	savedListName: string
}

// one row of the review: the saved item, and a key that survives an edit or a removal
type ReviewRow = SavedListItem & { key: string };


const itemCountText = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;


function SavedListReview() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const { id, name, myRole, memberCount, savedListId, savedListName } = useLocalSearchParams<ReviewParams>();
	const { getSavedList, reorderSavedList } = useSavedLists();

	const [rows, setRows] = useState<ReviewRow[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [reordering, setReordering] = useState(false);

	// the row whose quantity is being changed, and what is typed for it
	const [editing, setEditing] = useState<ReviewRow | null>(null);
	const [quantity, setQuantity] = useState("");
	const [unit, setUnit] = useState<Unit>(UNITS[0]);
	const [quantityError, setQuantityError] = useState("");


	const load = useCallback(async () => {

		if (!id || !savedListId) {
			setError("Saved list not found.");
			setLoading(false);
			return;
		}

		const result = await getSavedList(id, savedListId);

		if (result.success) {
			setRows(result.data.items.map((item, index) => ({ ...item, key: `${item.catalogItemId ?? item.customName ?? "item"}-${index}` })));
			setError("");
		}
		else {
			setError(result.error);
		}

		setLoading(false);

	}, [id, savedListId, getSavedList]);

	// reloaded each time the screen is shown, so a list saved a moment ago is here
	useFocusEffect(
		useCallback(() => {
			load();
		}, [load])
	);


	const openQuantity = (row: ReviewRow) => {
		setEditing(row);
		setQuantity(String(row.quantity));
		setUnit(row.unit);
		setQuantityError("");
	};


	const saveQuantity = () => {

		if (!editing) return;

		const message = validateQuantity(quantity, unit);

		if (message) {
			setQuantityError(message);
			return;
		}

		const changed = { quantity: Number(quantity), unit };

		setRows((current) => current.map((row) => (row.key === editing.key ? { ...row, ...changed } : row)));
		setEditing(null);
	};


	const removeRow = (row: ReviewRow) => {
		setRows((current) => current.filter((other) => other.key !== row.key));
	};


	// AC-2 to AC-5: one button, and it sends the list as it was reviewed
	const handleReorder = async () => {

		if (!id || !savedListId) return;

		const entries: ReorderEntry[] = rows.map((row) => ({
			catalogItemId: row.catalogItemId ?? undefined,
			customName: row.customName ?? undefined,
			customImage: row.customImage ?? undefined,
			customStore: row.customStore ?? undefined,
			quantity: row.quantity,
			unit: row.unit,
		}));

		setReordering(true);
		const result = await reorderSavedList(id, savedListId, entries);
		setReordering(false);

		if (!result.success) {
			setError(result.error);
			return;
		}

		const { added, merged, kept } = result.data;

		// every count is said, as a count: it is what the reorder did, and the names of the items
		// whose quantity went up could be far too long to read
		const parts = [added > 0 ? `Added ${itemCountText(added)} to the list.` : "Nothing new was added."];

		if (merged > 0) {
			parts.push(merged === 1
				? "1 item was already on the list, so its quantity went up and it is pending again."
				: `${merged} items were already on the list, so their quantities went up and they are pending again.`);
		}

		// the units cannot be added up, so these were left alone: the app names them, so the
		// admin knows which ones to check on the list itself
		if (kept.length > 0) {
			const names = kept.map((catalogItemId) => {
				const row = rows.find((other) => other.catalogItemId === catalogItemId);
				return row ? listItemName(row) : catalogItemId;
			});

			parts.push(`Left out, already on the list in another unit: ${names.join(", ")}.`);
		}

		showDialog("List reordered", parts.join("\n"), [
			{ text: "OK", onPress: () => router.dismissTo(groupEntryHref({ id, name, myRole, memberCount })) },
		], { tone: "success" });
	};


	const renderRow = ({ item }: { item: ReviewRow }) => (
		<ItemCard
			item={item}
			canManage
			// AC-4: nothing here has a status to mark yet
			showStatus={false}
			onStatusChange={() => {}}
			onEdit={() => openQuantity(item)}
			onRemove={() => removeRow(item)}
		/>
	);


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView edges={["top", "left", "right", "bottom"]} style={groupsStyles.safeArea}>

				<GroupHeader
					name={name || "Group"}
					title={savedListName || "Saved list"}
					subtitle="Review before reordering"
					onActionsPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
				/>

				{loading ? (
					<View style={groupsStyles.centerState}>
						<ActivityIndicator color={colors.primary} />
					</View>
				) : error && rows.length === 0 ? (
					<View style={groupsStyles.centerState}>
						<Ionicons name="alert-circle-outline" size={36} color={colors.danger} />
						<Text style={[groupsStyles.sectionEmpty, { textAlign: "center" }]}>{error}</Text>
						<TouchableOpacity style={groupsStyles.retryButton} activeOpacity={0.8} onPress={() => { setLoading(true); load(); }}>
							<Text style={groupsStyles.retryButtonText}>Try again</Text>
						</TouchableOpacity>
					</View>
				) : (
					<>

						<FlatList
							data={rows}
							keyExtractor={(row) => row.key}
							renderItem={renderRow}
							contentContainerStyle={groupsStyles.listContent}
							ListHeaderComponent={
								<Text style={groupsStyles.reviewHint}>
									{itemCountText(rows.length)} will be added as pending. Change a quantity or take an item off before you reorder.
								</Text>
							}
							ListEmptyComponent={
								<Text style={[groupsStyles.sectionEmpty, { textAlign: "center" }]}>
									Nothing left to reorder. Go back to keep the list as it was.
								</Text>
							}
						/>

						{/* AC-2: the single button that puts the list back */}
						<View style={groupsStyles.reviewFooter}>

							{!!error && <Text style={groupsStyles.modalError}>{error}</Text>}

							<TouchableOpacity
								style={[
									groupsStyles.completeListButton,
									{ backgroundColor: colors.primary },
									(rows.length === 0 || reordering) && groupsStyles.createButtonDisabled,
								]}
								activeOpacity={0.8}
								onPress={handleReorder}
								disabled={rows.length === 0 || reordering}
								accessibilityRole="button"
								accessibilityState={{ disabled: rows.length === 0 || reordering }}
							>
								{reordering
									? <ActivityIndicator color="#ffffff" />
									: <Text style={groupsStyles.completeListButtonText}>Reorder List</Text>}
							</TouchableOpacity>

						</View>

					</>
				)}

			</SafeAreaView>

			{/* changing one row's quantity, kept on this phone: nothing is sent until the list is reordered */}
			<Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)} statusBarTranslucent>

				<KeyboardAvoidingView style={groupsStyles.modalBackdrop} behavior="padding">

					<View style={groupsStyles.modalCard}>

						<Text style={groupsStyles.label} numberOfLines={2}>
							{editing ? `Edit ${listItemName(editing)}` : ""}
						</Text>

						<TextInput
							style={groupsStyles.input}
							value={quantity}
							onChangeText={(text) => { setQuantity(sanitizeQuantityInput(text, unit)); setQuantityError(""); }}
							keyboardType={allowsDecimal(unit) ? "decimal-pad" : "number-pad"}
							accessibilityLabel="Quantity"
							placeholder="Quantity"
							placeholderTextColor={colors.textMuted}
							autoFocus
						/>

						<View style={groupsStyles.unitOptions}>
							{UNITS.map((option) => (
								<TouchableOpacity
									key={option}
									style={[groupsStyles.unitOption, unit === option && groupsStyles.unitOptionSelected]}
									activeOpacity={0.8}
									// the unit decides whether a decimal point is allowed, so the amount
									// already typed is re-checked against the new unit
									onPress={() => { setUnit(option); setQuantity((current) => quantityForUnit(current, option)); setQuantityError(""); }}
									accessibilityRole="button"
									accessibilityState={{ selected: unit === option }}
								>
									<Text style={[groupsStyles.unitOptionText, unit === option && groupsStyles.unitOptionTextSelected]}>
										{UNIT_LABELS[option]}
									</Text>
								</TouchableOpacity>
							))}
						</View>

						{!!quantityError && <Text style={groupsStyles.modalError}>{quantityError}</Text>}

						<View style={groupsStyles.modalActions}>

							<TouchableOpacity style={groupsStyles.modalButton} activeOpacity={0.8} onPress={() => setEditing(null)} accessibilityRole="button">
								<Text style={groupsStyles.modalButtonText}>Cancel</Text>
							</TouchableOpacity>

							<TouchableOpacity
								style={[groupsStyles.modalButton, groupsStyles.modalButtonPrimary, validateQuantity(quantity, unit) !== null && groupsStyles.createButtonDisabled]}
								activeOpacity={0.8}
								onPress={saveQuantity}
								disabled={validateQuantity(quantity, unit) !== null}
								accessibilityState={{ disabled: validateQuantity(quantity, unit) !== null }}
								accessibilityRole="button"
							>
								<Text style={[groupsStyles.modalButtonText, groupsStyles.modalButtonPrimaryText]}>Done</Text>
							</TouchableOpacity>

						</View>

					</View>

				</KeyboardAvoidingView>

			</Modal>

		</LinearGradient>
	);

}


export default SavedListReview;
