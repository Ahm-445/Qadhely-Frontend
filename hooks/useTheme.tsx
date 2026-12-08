import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

/* 
 AsyncStorage is React Native’s simple, promise-based API for persisting small bits of data
 on a user’s device. Think of it as the mobile-app equivalent of the browser’s localStorage, 
 but asynchronous and cross-platform. 
*/


export interface ColorScheme {
	bg: string;
	surface: string;
	text: string;
	textMuted: string;
	border: string;
	primary: string;
	// the blue from before the restyle, kept for Reorder saved list and Share invite
	blue: string;
	success: string;
	warning: string;
	danger: string;
	shadow: string;
	gradients: {
		background: [string, string];
		surface: [string, string];
		blue: [string, string];
		primary: [string, string];
		// the bright green from before the restyle, kept for the app logo (components/Header.tsx)
		logo: [string, string];
		success: [string, string];
		warning: [string, string];
		danger: [string, string];
		muted: [string, string];
		empty: [string, string];
	};
	backgrounds: {
		input: string;
		editInput: string;
	};
	statusBarStyle: "light-content" | "dark-content";
}


// Fresh Market — warm and friendly, like a neighbourhood grocery: a cream background, deep green for
// actions, a tomato-orange accent, soft rounded cards. The gradients keep their two stops so every
// screen still works, but most are flat (or nearly) for a calmer, flatter look.
// White text sits on primary, success and danger, so those stay dark enough for it; in dark mode
// primary is also link text on the dark cards, so it sits between the two.
const lightColors: ColorScheme = {
	bg: "#f6f1e7",
	surface: "#fffdf8",
	text: "#1c2420",
	textMuted: "#6f6a5e",
	border: "#e8dfcd",
	primary: "#1f5b45",
	blue: "#3b82f6",
	success: "#1f7a4f",
	warning: "#c2571d",
	danger: "#c93c3c",
	shadow: "#3c2d14",
	gradients: {
		background: ["#f6f1e7", "#f1eadc"],
		surface: ["#fffdf8", "#fffbf3"],
		blue: ["#4f74a3", "#43668f"],
		primary: ["#256b51", "#1f5b45"],
		logo: ["#02fa1f", "#006c1e"],
		success: ["#248559", "#1f7a4f"],
		warning: ["#ee7a3b", "#d9662a"],
		danger: ["#d64545", "#c93c3c"],
		muted: ["#857e70", "#766f62"],
		empty: ["#efe8da", "#e6ddcb"],
	},
	backgrounds: {
		input: "#fffdf8",
		editInput: "#fffdf8",
	},
	statusBarStyle: "dark-content" as const,
};


const darkColors: ColorScheme = {
	bg: "#121a16",
	surface: "#1c2723",
	text: "#eef1ea",
	textMuted: "#9aa59e",
	border: "#2c3933",
	primary: "#33906b",
	blue: "#60a5fa",
	success: "#2a8457",
	warning: "#f08a4b",
	danger: "#d24c47",
	shadow: "#000000",
	gradients: {
		background: ["#121a16", "#16201b"],
		surface: ["#1c2723", "#1a241f"],
		blue: ["#4f74a3", "#43668f"],
		primary: ["#33906b", "#2c7f5e"],
		logo: ["#02fa1f", "#006c1e"],
		success: ["#2a8457", "#247349"],
		warning: ["#ee7a3b", "#d9662a"],
		danger: ["#d24c47", "#c44542"],
		muted: ["#4a5751", "#3d4943"],
		empty: ["#1f2b26", "#1a2420"],
	},
	backgrounds: {
		input: "#1c2723",
		editInput: "#121a16",
	},
	statusBarStyle: "light-content" as const,
};


interface ThemeContextType {
	isDarkMode: boolean;
	toggleDarkMode: ()=> void;
	colors: ColorScheme;
}


const ThemeContext = createContext<undefined | ThemeContextType>(undefined);


function ThemeProvider({ children }: { children: ReactNode }) {
	
	// light (Fresh Market cream) until the user picks dark; their choice is saved and restored below
	const [isDarkMode, setIsDarkMode] = useState(false);

  	useEffect(() => {
		AsyncStorage.getItem("darkMode").then((value) => {
	  	if (value) setIsDarkMode(JSON.parse(value));
		});
	}, []);

	const toggleDarkMode = async () => {
		const newMode = !isDarkMode;
		setIsDarkMode(newMode);
		await AsyncStorage.setItem("darkMode", JSON.stringify(newMode));
  	};

  	const colors = isDarkMode ? darkColors : lightColors;

  	return (
		<ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, colors }}>
	  		{children}
		</ThemeContext.Provider>
	);
};


function useTheme() {

	const context = useContext(ThemeContext);

	if (context === undefined) {
		throw new Error("useTheme must be used within ThemeProvider.")
	}

	return context;
}

export { ThemeProvider, useTheme };

