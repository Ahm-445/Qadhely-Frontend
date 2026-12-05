import { createAuthStyles } from "@/assets/styles/auth.styles";
import { KeyboardAvoidingView, ScrollView, StatusBar } from "react-native";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";

import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import Header from "../../components/Header";
import { showDialog } from "../../components/AppDialog";
import LoginHeader from "../../components/LoginHeader";
import LoginInput from "../../components/LoginInput";
import LoginToReg from "../../components/LoginToReg";
import OtpScreen from "../../components/OTPScreen";

import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";

function Login() {
	
	const {colors} = useTheme();
	const {checkPhoneLogin, login} = useAuth();

	// US 06: where to go after signing in, when a shared invite link sent the person here
	const params = useLocalSearchParams<{ next?: string | string[] }>();
	const next = Array.isArray(params.next) ? params.next[0] : params.next;

	const loginStyles = createAuthStyles(colors);

	const [isOtpSent, setIsOtpSent] = useState(false);
  	const [phoneNumber, setPhoneNumber] = useState("");
	

  	// Ask the backend to send an OTP; open the code sheet only if it worked.
  	const handleSendOtp = async (phone: string) => {
		setPhoneNumber(phone);

		const result = await checkPhoneLogin(phone);

		if (result?.success) {
			setIsOtpSent(true);
		} else {
			showDialog("Could not log in", result?.error ?? "Could not send the verification code.", undefined, { tone: "danger" });
		}
  	};

	// Resend from inside the OTP sheet. Throwing shows the error there.
	const handleResendOtp = async () => {
		const result = await checkPhoneLogin(phoneNumber);

		if (!result?.success) {
			throw new Error(result?.error ?? "Could not resend the code.");
		}
	};

	// Check the code with the backend. Throwing makes OtpScreen show the error and shake.
  	const handleVerifyOtp = async (otp: string) => {
		const result = await login(phoneNumber, otp);

		if (!result?.success) {
			throw new Error(result?.error ?? "Invalid code. Please try again.");
		}

		setIsOtpSent(false);

		// US 06: a shared invite link sends a person here first, so sign in and go back to it.
		// Only a path is followed, which is the real check: anything else would send the app to
		// another site. The cast is for the generated route list, which cannot know a path from a URL.
		router.replace((next && next.startsWith("/") ? next : "/Home") as Href);
  	};


	return (
		<LinearGradient 
			colors={colors.gradients.background} 
			style={loginStyles.container}
		>

			<StatusBar barStyle={colors.statusBarStyle}/>

			<SafeAreaView style={loginStyles.safeArea}>

				{/* scrolls, so Register is never cut off on a short screen or under the keyboard */}
				<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
					<ScrollView contentContainerStyle={loginStyles.scrollContent} keyboardShouldPersistTaps="handled">

						<Header />

						<LoginHeader />

						<LoginInput setFinalPhone={setPhoneNumber}  sendOtp={handleSendOtp}/>

						<LoginToReg />

					</ScrollView>
				</KeyboardAvoidingView>

				<OtpScreen
					visible={isOtpSent}
					destination={phoneNumber}
					onClose={() => setIsOtpSent(false)}
					onResend={handleResendOtp} // enabled only after 60s
					onVerify={handleVerifyOtp}
				/>


			</SafeAreaView>

		</LinearGradient>
		
		
	)

}



export default Login;