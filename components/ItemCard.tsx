import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Text, TouchableOpacity, View } from "react-native";

import type { ListItem } from "../hooks/useGroups";
import { useTheme } from "../hooks/useTheme";
import { listItemName } from "../services/catalog";


// US 15 — one item of the shopping list: name, image, quantity, unit and store (AC-01).
// The row stores a catalog id; the backend sends that product with it (or the custom request's own fields).
// The pencil and trash buttons are for the Group Creator and admins only.
// US 16 — the X / ✓ buttons show the item's shared status; any member can tap them.
// A not-found item shows the replacement the member suggested, if any.
// US 22 — a replaced item stays at the end of the list, crossed out and faded, for everyone;
// it can no longer be marked or edited (admins can still remove it).

export type ItemStatus = "found" | "notFound";

// US 24: the fields this card draws, so a row of a saved list (which is not on the active
// list yet) is shown with the same card as the list rows are
export type ItemCardItem = Pick<ListItem,
	"catalogItem" | "catalogItemId" | "customName" | "customImage" | "customStore" |
	"quantity" | "unit" | "status"
> & {
	replacementText?: string | null	// only a row of the active list can have one
};

type ItemCardProps = {
	item: ItemCardItem
	canManage: boolean
	showStatus?: boolean	// US 24: a row being reviewed has no status to mark yet
	onStatusChange: (status: ItemStatus) => void
	onEdit: () => void
	onRemove: () => void
}


function ItemCard({ item, canManage, showStatus = true, onStatusChange, onEdit, onRemove }: ItemCardProps) {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const name = listItemName(item);
	const image = item.catalogItem?.image ?? item.customImage;
	const store = item.catalogItem?.store ?? item.customStore;
	const status = item.status;
	const replaced = status === "replaced";
	const crossed = replaced ? groupsStyles.listItemReplacedText : null;


	return (
		<LinearGradient colors={colors.gradients.surface} style={[groupsStyles.listItemCard, replaced && groupsStyles.listItemReplaced]}>

			<View style={groupsStyles.listItemImage}>
				{!!image && <Image source={image} style={groupsStyles.listItemImageFill} contentFit="contain" />}
			</View>

			<View style={groupsStyles.listItemInfo}>

				<Text style={[groupsStyles.listItemName, crossed]} numberOfLines={2}>{name}</Text>
				<Text style={[groupsStyles.listItemMeta, crossed]}>Qty: {item.quantity} {item.unit}</Text>
				{!!store && <Text style={[groupsStyles.listItemMeta, crossed]} numberOfLines={1}>{store}</Text>}

				{replaced && <Text style={groupsStyles.listItemMeta}>Replaced</Text>}

				{status === "notFound" && (
					<Text style={groupsStyles.listItemNotFoundText} numberOfLines={2}>
						{item.replacementText ? `Not found · Suggested: ${item.replacementText}` : "Not found"}
					</Text>
				)}

				{canManage && (
					<View style={groupsStyles.listItemAdminActions}>

						{!replaced && <TouchableOpacity
							style={groupsStyles.listItemAdminButton}
							activeOpacity={0.8}
							onPress={onEdit}
							hitSlop={4}
							accessibilityRole="button"
							accessibilityLabel={`Edit ${name}`}
						>
							<Ionicons name="pencil-outline" size={18} color={colors.primary} />
						</TouchableOpacity>}

						<TouchableOpacity
							style={groupsStyles.listItemAdminButton}
							activeOpacity={0.8}
							onPress={onRemove}
							hitSlop={4}
							accessibilityRole="button"
							accessibilityLabel={`Remove ${name}`}
						>
							<Ionicons name="trash-outline" size={18} color={colors.danger} />
						</TouchableOpacity>

					</View>
				)}

			</View>

			{!replaced && showStatus && <View style={groupsStyles.listItemStatusActions}>

				<TouchableOpacity
					style={[groupsStyles.listItemStatusButton, status === "notFound" && { borderColor: colors.danger, backgroundColor: colors.danger }]}
					activeOpacity={0.8}
					onPress={() => onStatusChange("notFound")}
					accessibilityRole="button"
					accessibilityLabel={`Mark ${name} as not found`}
					accessibilityState={{ selected: status === "notFound" }}
				>
					<Ionicons name="close" size={22} color={status === "notFound" ? "#ffffff" : colors.danger} />
				</TouchableOpacity>

				<TouchableOpacity
					style={[groupsStyles.listItemStatusButton, status === "found" && { borderColor: colors.success, backgroundColor: colors.success }]}
					activeOpacity={0.8}
					onPress={() => onStatusChange("found")}
					accessibilityRole="button"
					accessibilityLabel={`Mark ${name} as found`}
					accessibilityState={{ selected: status === "found" }}
				>
					<Ionicons name="checkmark" size={22} color={status === "found" ? "#ffffff" : colors.success} />
				</TouchableOpacity>

			</View>}

		</LinearGradient>
	);

}


export default ItemCard;
