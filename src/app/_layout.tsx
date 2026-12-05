import { Stack } from "expo-router";
import { Platform } from "react-native";
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppDialogHost } from "../../components/AppDialog";
import NotificationObserver from "../../components/NotificationObserver";
import SessionGuard from "../../components/SessionGuard";
import { AuthProvider } from "../../hooks/useAuth";
import { ThemeProvider } from "../../hooks/useTheme";

export default function RootLayout() {

  	return (

		<AuthProvider>
		
			<ThemeProvider>

				<SafeAreaProvider>

					{/* US 18: opens the right group when a notification is tapped (no push on web) */}
					{Platform.OS !== "web" && <NotificationObserver />}

					{/* back to Login when the session expires or the backend rejects it */}
					<SessionGuard />

					<Stack screenOptions={{headerShown: false}}>

						<Stack.Screen name="Login" />
						<Stack.Screen name="Register" />
						<Stack.Screen name="Home" />
						<Stack.Screen name="CreateGroup" />
						<Stack.Screen name="group/(tabs)" />
						<Stack.Screen name="GroupMembers" />
						{/* US 06 / US 08 / US 09: everything a member can do to the group, opened from its header */}
						<Stack.Screen name="GroupActions" />
						{/* US 24: keep the active list under a name, and put a saved one back on it */}
						<Stack.Screen name="SavedLists" />
						<Stack.Screen name="SavedListReview" />
						{/* US 06: the screen the shared link opens in the app */}
						<Stack.Screen name="join/[token]" />

					</Stack>

					{/* the app's own dialogs (components/AppDialog.tsx), shown over every screen */}
					<AppDialogHost />

				</SafeAreaProvider>
				
			</ThemeProvider>

		</AuthProvider>
  		
	);
}
