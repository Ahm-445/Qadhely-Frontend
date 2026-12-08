import { useEffect, useMemo, useRef } from "react";
import { Animated, PanResponder } from "react-native";


// Lets the user drag a bottom sheet down by its handle to close it.
// Spread `dragHandlers` on the handle and title area (not the whole sheet, so lists inside still
// scroll) and put `sheetStyle` on an Animated.View around the sheet.

const CLOSE_DISTANCE = 100;	// dragged further than this → close
const CLOSE_SPEED = 1;		// or flicked down faster than this

function useSheetDrag(visible: boolean, onClose: () => void, enabled = true) {

	const translateY = useRef(new Animated.Value(0)).current;

	const onCloseRef = useRef(onClose);
	const enabledRef = useRef(enabled);

	useEffect(() => {
		onCloseRef.current = onClose;
		enabledRef.current = enabled;
	}, [onClose, enabled]);

	// every time the sheet opens it starts in place
	useEffect(() => {
		if (visible) translateY.setValue(0);
	}, [visible, translateY]);

	const dragHandlers = useMemo(() => {
		const settle = () => Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();

		return PanResponder.create({
			onStartShouldSetPanResponder: () => enabledRef.current,
			onMoveShouldSetPanResponder: (_, g) => enabledRef.current && g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
			onPanResponderMove: (_, g) => translateY.setValue(Math.max(0, g.dy)),
			onPanResponderRelease: (_, g) => {
				if (g.dy > CLOSE_DISTANCE || g.vy > CLOSE_SPEED) {
					Animated.timing(translateY, { toValue: 800, duration: 180, useNativeDriver: true })
						.start(() => onCloseRef.current());
				}
				else settle();
			},
			onPanResponderTerminate: settle,
		}).panHandlers;
	}, [translateY]);

	return { dragHandlers, sheetStyle: { transform: [{ translateY }] } };
}

export default useSheetDrag;
