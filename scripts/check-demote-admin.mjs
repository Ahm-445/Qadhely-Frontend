// Demote an admin — checks who gets "Remove admin" on the members screen, and the request it sends.
//
//   node scripts/check-demote-admin.mjs
//
// Uses Node's built-in test runner and the TypeScript compiler the project already has, so it
// needs no extra test framework: .ts/.tsx files are compiled on the fly, in memory. The app's
// native modules (storage, contacts, the API address) are swapped for small stand-ins, and fetch
// is recorded instead of sent.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const ts = require(resolve(root, "node_modules/typescript"));

for (const extension of [".ts", ".tsx"]) {
	require.extensions[extension] = (module, filename) => {
		const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
			fileName: filename,
			compilerOptions: {
				module: ts.ModuleKind.CommonJS,
				target: ts.ScriptTarget.ES2020,
				jsx: ts.JsxEmit.ReactJSX,
				esModuleInterop: true,
			},
		});

		module._compile(outputText, filename);
	};
}


const API_BASE_URL = "http://test.local:3000";
const TOKEN = "test-jwt";

// stand-ins for what hooks/useGroups.tsx imports; useGroups is called outside React, so its
// hooks only need to hand the callbacks back
const stubs = {
	"react": { useCallback: (fn) => fn, useState: (value) => [value, () => {}] },
	"@react-native-async-storage/async-storage": { __esModule: true, default: { getItem: async () => JSON.stringify({ token: TOKEN }) } },
	"expo-contacts": {},
	"../config/api": { API_BASE_URL },
};

const load = Module._load;
Module._load = function (request, ...rest) {
	return request in stubs ? stubs[request] : load.call(this, request, ...rest);
};

const { canDemote, canPromote } = require(resolve(root, "utils/memberRoles.ts"));
const useGroups = require(resolve(root, "hooks/useGroups.tsx")).default;


const creator = { role: "creator", isMe: false };
const admin = { role: "admin", isMe: false };
const member = { role: "member", isMe: false };
const me = (role) => ({ role, isMe: true });


test("AC-01: an admin sees Remove admin on another admin", () => {
	assert.equal(canDemote(me("admin"), admin), true);
});

test("AC-01: the Group Creator sees Remove admin on an admin", () => {
	assert.equal(canDemote(me("creator"), admin), true);
});

test("AC-03: nobody sees Remove admin on the Group Creator", () => {
	assert.equal(canDemote(me("admin"), creator), false);
	assert.equal(canDemote(me("creator"), { ...creator, isMe: true }), false);
});

test("no Remove admin on your own row, so a lone admin never sees it", () => {
	assert.equal(canDemote(me("admin"), me("admin")), false);
});

test("no Remove admin on a regular member: they get Make admin instead", () => {
	assert.equal(canDemote(me("admin"), member), false);
	assert.equal(canPromote(me("admin"), member), true);
});

test("a regular member, or a screen still loading, sees no role buttons", () => {
	for (const viewer of [me("member"), undefined]) {
		assert.equal(canDemote(viewer, admin), false);
		assert.equal(canPromote(viewer, member), false);
	}
});

test("an admin row never shows both buttons", () => {
	for (const row of [creator, admin, member]) {
		assert.ok(!(canDemote(me("admin"), row) && canPromote(me("admin"), row)));
	}
});


// records each fetch and answers with the given status and body
function recordFetch(status, body) {
	const calls = [];
	globalThis.fetch = async (url, init) => {
		calls.push({ url, init });
		return { ok: status >= 200 && status < 300, status, json: async () => body };
	};
	return calls;
}

test("AC-02: demoteMember sends the confirmation the backend requires", async () => {
	const calls = recordFetch(200, { message: "The admin is now a regular member", groupId: "g1", memberId: "u2", role: "member" });

	const result = await useGroups().demoteMember("g1", "u2");

	assert.equal(calls.length, 1);
	assert.equal(calls[0].url, `${API_BASE_URL}/api/groups/g1/members/u2/demote`);
	assert.equal(calls[0].init.method, "POST");
	assert.deepEqual(JSON.parse(calls[0].init.body), { confirmed: true });
	assert.equal(calls[0].init.headers.Authorization, `Bearer ${TOKEN}`);
	assert.deepEqual(result, { success: true, data: { message: "The admin is now a regular member", groupId: "g1", memberId: "u2", role: "member" } });
});

test("AC-03: the backend's refusal reaches the screen as the error to show", async () => {
	recordFetch(403, { error: "The group creator cannot be demoted.", code: "CANNOT_DEMOTE_CREATOR" });

	const original = console.error;
	console.error = () => {};
	const result = await useGroups().demoteMember("g1", "creator-id");
	console.error = original;

	assert.equal(result.success, false);
	assert.equal(result.error, "The group creator cannot be demoted.");
});
