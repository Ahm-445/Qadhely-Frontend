// US 12 AC-03 — a quantity is a whole number, 0 or more; a decimal point is allowed only by
// weight. These are plain functions so the rules can be reasoned about (and changed) apart
// from the screen that shows them. The backend validates the same rules again.

export const UNITS = ["piece", "kg", "box"] as const;

export type Unit = (typeof UNITS)[number];


/** What the unit dropdown shows. */ 
export const UNIT_LABELS: Record<Unit, string> = {
	piece: "Piece",
	kg: "Kg",
	box: "Box",
};


// Units measured by weight, where a decimal point makes sense.
const WEIGHT_UNITS: Unit[] = ["kg"];


export function allowsDecimal(unit: Unit): boolean {
	return WEIGHT_UNITS.includes(unit);
}


/**
 * An Arabic keyboard types ٣ and ٫, which the rules below would drop: the field would look
 * dead while the user typed. Every quantity passes through here before it is checked.
 */
export function toLatinDigits(text: string): string {
	return text.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660)).replace(/[,٫]/g, ".");
}


/**
 * Turns raw keystrokes into a quantity the user is allowed to type: digits, and a decimal
 * point only by weight. Everything else is dropped, so the field can never hold text that
 * could not be sent.
 */
export function sanitizeQuantityInput(text: string, unit: Unit): string {

	const latin = toLatinDigits(text);

	if (!allowsDecimal(unit)) return latin.replace(/[^0-9]/g, "");

	// one decimal point at most, digits either side
	const cleaned = latin.replace(/[^0-9.]/g, "");
	const [whole, ...rest] = cleaned.split(".");

	return rest.length === 0 ? whole : `${whole}.${rest.join("")}`;
}


/**
 * A quantity typed or suggested for one unit, made valid for another one.
 *
 * A decimal point only exists by weight, and dropping it must drop the fraction with it:
 * keeping the digits turns "0.5" into "05", which is 5 — ten times what the user had.
 * A fraction with nothing whole left ("0.5") empties the field instead, so the hint under it
 * can ask for a whole number.
 */
export function quantityForUnit(text: string, unit: Unit): string {

	const latin = toLatinDigits(text);

	if (allowsDecimal(unit)) return sanitizeQuantityInput(latin, unit);

	const [whole = "", ...rest] = latin.split(".");
	const digits = whole.replace(/[^0-9]/g, "");

	// a point with nothing after it is a stray keypress: the whole part stands
	if (rest.join("") === "") return digits;

	// a fraction with nothing whole to keep ("0.5") empties the field instead, so the hint
	// under it can ask for a whole number
	return Number(digits) === 0 ? "" : digits;
}


/** null when the field is valid, otherwise the message to show under it. */
export function validateQuantity(text: string, unit: Unit): string | null {

	const trimmed = text.trim();

	if (trimmed === "") return "Enter a quantity.";

	const value = Number(trimmed);

	if (!Number.isFinite(value)) return "Enter a quantity as a number.";
	// an item with nothing to buy is not an item, so a quantity is above 0
	if (value <= 0) return "Enter a quantity above 0.";
	if (!allowsDecimal(unit) && !Number.isInteger(value)) return `Use a whole number for ${UNIT_LABELS[unit]}.`;

	return null;
}


/** The number to send, or null while the field is not valid. */
export function parseQuantity(text: string, unit: Unit): number | null {

	if (validateQuantity(text, unit) !== null) return null;

	return Number(text.trim());
}
