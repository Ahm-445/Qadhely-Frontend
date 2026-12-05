import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from "react-native";
import { showDialog } from "../components/AppDialog";
import { API_BASE_URL } from "../config/api";
import { registerPushToken, unregisterPushToken } from "../services/pushNotifications";
import { isTokenExpired, onSessionExpired } from "../services/session";
import { requestRegistrationOtp, verifyRegistrationOtp } from "../services/registrationApi";



// the session the backend returns on login/registration: the JWT is the `token` field
// (`jwt` is only kept so sessions saved by older builds still work)
interface Session {
	message?:		string
	id?:			string
	handleName:		string
	phoneNumber:	string
	token:			string
	jwt?:			string
}

interface AuthContextType {
	user:					(Session | null)
	isAuthenticated: 		boolean
	// true until the session saved on the phone has been read; until then, "logged out" is not known yet
	isLoading:				boolean
	checkPhoneLogin: 		(phoneNumber: string) => Promise<{ success: boolean; error?: undefined; } | { success: boolean; error: string; } | undefined>
	checkPhoneRegister: 	(handleName: string, phoneNumber: string) => Promise<{ success: boolean; error?: undefined; } | { success: boolean; error: string; } | undefined>
	login: 					(phoneNumber: string, otp: string) => Promise<{ success: boolean; error?: undefined; } | { success: boolean; error: string; } | undefined>
	register: 				(phoneNumber: string, otp: string) => Promise<{ success: boolean; error?: undefined; } | { success: boolean; error: string; } | undefined>
	logout:					() => Promise<void>
}



const AuthContext = createContext<null | AuthContextType>(null);


export function AuthProvider({ children }: {children: ReactNode}) {

	const [user, setUser] = useState<Session | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	// the signed-in session, for the listeners below that are registered only once
	const userRef = useRef<Session | null>(null);

	useEffect(() => {
		userRef.current = user;
	}, [user]);

	useEffect(() => {

		AsyncStorage.getItem("user").then((value) => {
	  	
			if (value) {
				const session = JSON.parse(value);
				const sessionToken = session?.token ?? session?.jwt;

				// a login that expired while the app was closed: back to the login screen
				if (typeof sessionToken === "string" && isTokenExpired(sessionToken)) {
					void AsyncStorage.removeItem("user");
					showSessionExpired();
					return;
				}

				setUser(session);

				// the push token can change between launches, so link this phone again
				if (sessionToken) void registerPushToken(sessionToken);
			}
		
		})
		// unreadable storage or a damaged session: start logged out
		.catch(() => setUser(null))
		.finally(() => setIsLoading(false));

	}, []);


	// The session ended without the user logging out: its date passed while the app was in the
	// background, or the backend rejected it (services/session.ts). Forget it locally; the start
	// screen then goes to Login. The push token is not unlinked, because that request needs a
	// valid session too: the next login moves this phone to that account.
	useEffect(() => {

		const expire = () => {
			if (!userRef.current) return;
			userRef.current = null;
			setUser(null);
			void AsyncStorage.removeItem("user");
			showSessionExpired();
		};

		const stopListening = onSessionExpired(expire);

		const appState = AppState.addEventListener("change", (state) => {
			const token = userRef.current?.token ?? userRef.current?.jwt;
			if (state === "active" && token && isTokenExpired(token)) expire();
		});

		return () => {
			stopListening();
			appState.remove();
		};

	}, []);

	
	// check if phone is valid and send otp if it is valid
	const checkPhoneLogin = async (phoneNumber: string) => {

		try {
			const response = await fetch(`${API_BASE_URL}/api/auth/loginSendOTP`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({phoneNumber:phoneNumber}),
			});

			if (!response.ok) {
				const err = await response.json();
				throw new Error(err.error || `HTTP ${response.status}`);
			}



			return { success: true };
    	} 
		catch (error) {
			if (error instanceof Error) {
    
    			console.error(error.message); 
      			return { success: false, error: error.message };
			}
			else {
				// Handle cases where something else was thrown (e.g., a string or undefined)
				console.error("An unexpected error occurred:", String(error));
				return { success: false,  error: String(error) };
			}
    	}
		
	}
	

	// send the registration OTP (POST /api/auth/register); fails if the phone is already registered
	const checkPhoneRegister = async (handleName: string, phoneNumber: string) => {
		try {
			await requestRegistrationOtp(handleName, phoneNumber);

			return { success: true };
		}
		catch (error) {
			const message = error instanceof Error ? error.message : String(error);

			console.error(message);
			return { success: false, error: message };
		}
	}


  	const login = async (phoneNumber: string, otp: string) => {
		try {
			const response = await fetch(`${API_BASE_URL}/api/auth/loginRecieveOTP`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({phoneNumber: phoneNumber, otp: otp}),
			});

			if (!response.ok) {
				const err = await response.json();
				throw new Error(err.error || `HTTP ${response.status}`);
			}

			const data = await response.json();
			setUser(data);
			await AsyncStorage.setItem("user", JSON.stringify(data));

			// best effort: link this phone so it can receive notifications. Not awaited:
			// a permission prompt or an offline request must not hold up the login.
			const sessionToken = data?.token ?? data?.jwt;
			if (sessionToken) void registerPushToken(sessionToken);

			return { success: true };
    	} 
		catch (error) {
			if (error instanceof Error) {
    
    			console.error(error.message); 
      			return { success: false, error: error.message };
			}
			else {
				// Handle cases where something else was thrown (e.g., a string or undefined)
				console.error("An unexpected error occurred:", String(error));
				return { success: false,  error: String(error) };
			}
    	}
  	};

  	// verify the OTP (POST /api/auth/verify-otp); the backend creates the account and returns
	// the same session shape as login, which is stored the same way
  	const register = async (phoneNumber: string, otp: string) => {
		try {
			const data = await verifyRegistrationOtp(phoneNumber, otp);

			setUser(data);

			try {
				await AsyncStorage.setItem("user", JSON.stringify(data));
			}
			catch {
				return { success: false, error: "Your account was created, but we could not save your session. Please log in." };
			}

			// same as logging in: link this phone so the new account can receive notifications
			const sessionToken = data.token;
			if (sessionToken) void registerPushToken(sessionToken);

			return { success: true };
    	}
		catch (error) {
			const message = error instanceof Error ? error.message : String(error);

			console.error(message);
			return { success: false, error: message };
    	}
  	};

 	const logout = async () => {
		// unlink this phone from the user first: the request needs the JWT, which is
		// cleared right after. unregisterPushToken never throws, so logging out while
		// offline still clears the session locally.
		const sessionToken = user?.token ?? user?.jwt;
		if (sessionToken) await unregisterPushToken(sessionToken);

    	setUser(null);
    	await AsyncStorage.removeItem("user");
  	};

  	const isAuthenticated = (user !== null);

  	return (
    	<AuthContext.Provider value={{ user, checkPhoneLogin, checkPhoneRegister, login, register, logout, isAuthenticated, isLoading }}>
      	{children}
    	</AuthContext.Provider>
  );
}


function showSessionExpired() {
	showDialog("Session expired", "Please log in again.");
}


export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) throw new Error('useAuth must be used within an AuthProvider');
	return context;
}
