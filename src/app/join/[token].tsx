import { createGroupsStyles } from "@/assets/styles/groups.styles";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { groupEntryHref } from "../../../hooks/useGroup";
import { useAuth } from "../../../hooks/useAuth";
import useGroups from "../../../hooks/useGroups";
import { useTheme } from "../../../hooks/useTheme";


// US 06 — the screen the shared link opens in the app.
//
// The link carries the server's address, so the page it opens in a browser offers "Open in Qadhely", which
// hands the app qadhelyfrontend://join/<token>; expo-router routes that here. The join is sent once per link.
//
// AC-02: the person is signed in: the join adds them to the group and the app goes straight to the group's
// shopping list, the same screen Home opens, so the tabs and the back gesture work as they always do.
// AC-04: the person is signed out: the app goes to Login, which comes back here after signing in, so a link
// works for someone who has never signed in, which is the usual case for an invite.

function JoinGroup() {

	const { colors } = useTheme();
	const groupsStyles = createGroupsStyles(colors);

	const params = useLocalSearchParams<{ token?: string | string[] }>();
	const token = Array.isArray(params.token) ? params.token[0] : params.token ?? "";

	const { isAuthenticated, isLoading: sessionLoading } = useAuth();
	const { joinGroupByInvite } = useGroups();

	const [error, setError] = useState("");

	// "Try again" asks for one more attempt, and the same attempt must never be sent twice
	const [attempt, setAttempt] = useState(0);
	const ranFor = useRef(-1);

	// a link without its code cannot be joined, and that is known while rendering, not in the effect
	const missingToken = token === "";
	const problem = error !== "" ? error : missingToken ? "This invite link is missing its code." : "";

	useEffect(() => {

		// the session is read first: the join would answer 401 without it, and a signed-out
		// person is sent to Login by the render below instead
		if (sessionLoading || !isAuthenticated || missingToken) return;

		if (ranFor.current === attempt) return;

		ranFor.current = attempt;
		setError("");

		joinGroupByInvite(token).then((result) => {

			if (!result.success) {
				setError(result.error);
				return;
			}

			// AC-02: the person is in the group, so the app opens the group's shopping list.
			// Already a member is the same place to go, and no message is needed to get there.
			router.replace(groupEntryHref({
				id: result.data.group.id,
				name: result.data.group.name,
				myRole: result.data.group.myRole,
				memberCount: String(result.data.group.memberCount),
			}));
		});

	}, [sessionLoading, isAuthenticated, missingToken, token, attempt, joinGroupByInvite]);


	// AC-04: signed out, so the app goes to Login, which returns here with `next` after signing in.
	//
	// dismissTo rather than a redirect: the link usually opens over Login, which is already below this
	// screen, and a redirect would put a second Login on top of the first one. When Login is not below,
	// dismissTo replaces this screen with it instead, so the person is never left on the join screen.
	const sentToLogin = useRef(false);

	useEffect(() => {
		if (sessionLoading || isAuthenticated || sentToLogin.current) return;

		sentToLogin.current = true;
		router.dismissTo({ pathname: "/Login", params: { next: `/join/${token}` } });
	}, [sessionLoading, isAuthenticated, token]);


	// the app is leaving for Login: a spinner, not the join, and not a second Login
	if (sessionLoading || !isAuthenticated) {
		return (
			<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

				<StatusBar barStyle={colors.statusBarStyle} />

				<SafeAreaView edges={["top", "left", "right"]} style={groupsStyles.safeArea}>
					<View style={groupsStyles.centerState}>
						<ActivityIndicator color={colors.primary} />
					</View>
				</SafeAreaView>

			</LinearGradient>
		);
	}


	return (
		<LinearGradient colors={colors.gradients.background} style={groupsStyles.container}>

			<StatusBar barStyle={colors.statusBarStyle} />

			<SafeAreaView edges={["top", "left", "right"]} style={groupsStyles.safeArea}>

				{problem === "" ? (
					<View style={groupsStyles.centerState}>
						<ActivityIndicator color={colors.primary} />
						<Text style={[groupsStyles.fieldHint, { textAlign: "center" }]}>Joining the group…</Text>
					</View>
				) : (
					<View style={groupsStyles.centerState}>

						<Ionicons name="alert-circle-outline" size={36} color={colors.danger} />

						<Text style={[groupsStyles.sectionEmpty, { textAlign: "center" }]}>{problem}</Text>

						{/* a link with no code cannot succeed, so only the way out is offered */}
						{!missingToken && (
							<TouchableOpacity
								style={groupsStyles.retryButton}
								activeOpacity={0.8}
								onPress={() => setAttempt((current) => current + 1)}
								accessibilityRole="button"
							>
								<Text style={groupsStyles.retryButtonText}>Try again</Text>
							</TouchableOpacity>
						)}

						<TouchableOpacity activeOpacity={0.8} onPress={() => router.replace("/Home")}>
							<Text style={groupsStyles.fieldHint}>Go to my groups</Text>
						</TouchableOpacity>

					</View>
				)}

			</SafeAreaView>

		</LinearGradient>
	);

}


export default JoinGroup;
