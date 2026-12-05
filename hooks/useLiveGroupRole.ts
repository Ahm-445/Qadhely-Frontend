import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";

import { showDialog } from "../components/AppDialog";
import { request, type Group, type MyGroups } from "./useGroups";


// The group screens get the user's role from the link that opened them, so a role that changes while the
// group is open (an admin demoted, a member promoted, someone removed) would stay as it was until the group
// is opened again. This hook asks the server again while the screen is in front: when it comes into view,
// every CHECK_EVERY_MS, and when the app comes back from the background. onChange gets the new role, or
// null when the user is no longer in the group.
//
// The backend checks every request anyway, so a stale role could never do anything; this only keeps the
// screen honest about what the user may do.

type Role = Group["myRole"];

const CHECK_EVERY_MS = 10_000;

// the role last told to the user, per group, so two screens of the same group do not both announce it
const announced = new Map<string, Role | null>();


export function useLiveGroupRole(groupId: string | undefined, role: Role | undefined, onChange: (role: Role | null) => void) {

	// read inside the timer, so the latest values are used without restarting it
	const roleRef = useRef(role);
	const onChangeRef = useRef(onChange);
	const focusedRef = useRef(false);

	useEffect(() => {
		roleRef.current = role;
		onChangeRef.current = onChange;
	});


	const check = useCallback(async () => {
		if (!groupId || !roleRef.current) return;

		const result = await request<MyGroups>("/api/groups", "GET");

		// offline or the server is busy: try again on the next check; a 401 is handled by the session guard
		if (!result.success || !focusedRef.current) return;

		const group = [...result.data.created, ...result.data.shared].find((g) => g.id === groupId);
		const latest = group ? group.myRole : null;

		if (latest === roleRef.current) return;

		if (announced.get(groupId) !== latest) {
			announced.set(groupId, latest);

			if (latest === null) {
				showDialog("You are no longer in this group", "You were removed from it, or it was deleted.");
			}
			else if (latest === "member") {
				showDialog("Your role changed", "You are now a regular member of this group, so you can no longer manage its list or members.");
			}
			else {
				showDialog("Your role changed", `You are now ${latest === "creator" ? "the Group Creator" : "an admin"} of this group, so you can manage its list and members.`, undefined, { tone: "success" });
			}
		}

		roleRef.current = latest ?? roleRef.current;
		onChangeRef.current(latest);
	}, [groupId]);


	// while the screen is in front: now, then every few seconds
	useFocusEffect(
		useCallback(() => {
			focusedRef.current = true;
			check();
			const timer = setInterval(check, CHECK_EVERY_MS);

			return () => {
				focusedRef.current = false;
				clearInterval(timer);
			};
		}, [check])
	);

	// back from the background, where the timer does not run
	useEffect(() => {
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active" && focusedRef.current) check();
		});

		return () => subscription.remove();
	}, [check]);

}
