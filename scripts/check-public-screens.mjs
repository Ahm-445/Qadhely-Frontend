// US 06 — checks that every screen which sends a signed-out person to Login by itself is in
// SessionGuard's PUBLIC_SCREENS.
//
//   node scripts/check-public-screens.mjs
//
// The bug this catches, found on a phone and not by any test: the join screen sends the person to
// Login by itself, and it is the one that knows the invite has to come back with them after signing in.
// It was missing from that list, so SessionGuard replaced it with its own Login, which had no invite: two
// Logins were stacked and the invite was lost. A new screen that does the same is caught here.
//
// Uses Node's built-in test runner, so it needs no extra test framework.

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appDir = join(root, "src/app");
const guardFile = join(root, "components/SessionGuard.tsx");


// the guard's list, read from the guard itself so this check cannot drift from it
function publicScreens() {
	const text = readFileSync(guardFile, "utf8");
	const list = text.match(/PUBLIC_SCREENS\s*=\s*\[([^\]]*)\]/);

	assert.ok(list, "components/SessionGuard.tsx must define PUBLIC_SCREENS");

	return [...list[1].matchAll(/"([^"]+)"/g)].map((entry) => entry[1]);
}


// every screen file under src/app
function screenFiles(directory = appDir, found = []) {
	for (const entry of readdirSync(directory)) {
		const path = join(directory, entry);

		if (statSync(path).isDirectory()) screenFiles(path, found);
		else if (entry.endsWith(".tsx")) found.push(path);
	}

	return found;
}


// the first part of the route, which is what useSegments() gives: "join" for join/[token].tsx
function segmentOf(file) {
	const parts = relative(appDir, file).split(/[\\/]/).filter((part) => !part.startsWith("("));

	return parts[0].replace(/\.tsx$/, "");
}


// a screen that sends the person to Login by itself, rather than offering it as a fallback
function sendsToLogin(text) {
	return /(replace|push|dismissTo|navigate)\(\s*["'`]\/Login["'`]/.test(text)
		|| /pathname:\s*["']\/Login["']/.test(text);
}


const screens = publicScreens();
const files = screenFiles();


test("the guard's list names a screen that exists", () => {
	const segments = files.map(segmentOf);

	for (const name of screens) {
		assert.ok(segments.includes(name), `PUBLIC_SCREENS lists "${name}", which no screen under src/app has`);
	}
});


test("every screen that sends a signed-out person to Login is in PUBLIC_SCREENS", () => {
	const missing = [];

	for (const file of files) {
		const name = segmentOf(file);

		// the start screen decides by itself, and the layout is not a screen
		if (name === "index" || name === "_layout") continue;

		if (sendsToLogin(readFileSync(file, "utf8")) && !screens.includes(name)) {
			missing.push(`${relative(root, file).replaceAll("\\", "/")} sends the person to Login itself, so "${name}" must be in PUBLIC_SCREENS in components/SessionGuard.tsx`);
		}
	}

	assert.deepEqual(missing, [], `\n  ${missing.join("\n  ")}\n`);
});


test("the join screen is in PUBLIC_SCREENS, which is what this check was added for", () => {
	assert.ok(screens.includes("join"), "the join screen sends the person to Login itself and must be in PUBLIC_SCREENS");
});
