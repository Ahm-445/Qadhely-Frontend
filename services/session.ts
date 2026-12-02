// The login session: when it has expired, and telling the app when the backend rejected it.
//
// A login is a JWT that the backend signs with an expiry date (JWT_EXPIRE, 60 days). The app reads
// that date to sign out by itself at launch and when it comes back to the foreground. A request the
// backend rejects with 401 also signs out: once a request carries the token, the backend only
// answers 401 when the token is missing, invalid or expired (middleware/protected.js).


type Listener = () => void;

const listeners = new Set<Listener>();


/** Runs `listener` each time a request finds the session rejected. Returns the unsubscribe function. */
export function onSessionExpired(listener: Listener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}


/** Call when the backend answered 401 to a request that carried the session token. */
export function reportSessionExpired(): void {
	for (const listener of [...listeners]) listener();
}


const BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// The JWT payload is base64url-encoded JSON. Bytes come back one character each: an Arabic name
// reads garbled, but it stays valid JSON, and only the numeric "exp" is used.
function decodeBase64Url(text: string): string {
	let bits = 0;
	let value = 0;
	let output = "";

	for (const char of text.replace(/=+$/, "")) {
		const index = BASE64URL.indexOf(char === "+" ? "-" : char === "/" ? "_" : char);
		if (index < 0) throw new Error("not base64url");

		value = (value << 6) | index;
		bits += 6;

		if (bits >= 8) {
			bits -= 8;
			output += String.fromCharCode((value >> bits) & 0xff);
		}
	}

	return output;
}


/**
 * True when the token's expiry date ("exp", in seconds) has passed. A token whose date cannot be
 * read is not treated as expired: the backend then decides, and a 401 still signs out.
 */
export function isTokenExpired(token: string, now: number = Date.now()): boolean {
	try {
		const payload = JSON.parse(decodeBase64Url(token.split(".")[1] ?? ""));
		return typeof payload?.exp === "number" && payload.exp * 1000 <= now;
	}
	catch {
		return false;
	}
}
