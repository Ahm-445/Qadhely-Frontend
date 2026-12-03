import { router, useRootNavigationState, useSegments } from "expo-router";
import { useEffect } from "react";

import { useAuth } from "../hooks/useAuth";


// Sends the user to Login when the session ends while they are inside the app: it expired, or the
// backend rejected it (see services/session.ts). The start screen (src/app/index.tsx) handles launch.
// Renders nothing.

// screens that work without a session.
// US 06: the join screen is one of them: it sends the person to Login by itself, and it is the one that
// knows the invite has to come back with them after signing in. When it was missing here, this guard replaced
// it with a second Login that had no invite, so the invite was lost and two Logins were stacked.
const PUBLIC_SCREENS = ["Login", "Register", "join"];


export default function SessionGuard() {

	const { isAuthenticated, isLoading } = useAuth();
	const segments = useSegments();

	// the navigator has to exist before anything can be opened
	const navigationReady = Boolean(useRootNavigationState()?.key);

	useEffect(() => {

		if (!navigationReady || isLoading || isAuthenticated) return;

		const screen = segments[0] as string | undefined;

		// the start screen decides by itself, and Login and Register need no session
		if (screen === undefined || PUBLIC_SCREENS.includes(screen)) return;

		router.replace("/Login");

	}, [navigationReady, isLoading, isAuthenticated, segments]);

	return null;
}
