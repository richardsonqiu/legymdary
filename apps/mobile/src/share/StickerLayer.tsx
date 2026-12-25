import { stickerGesture, type Place, type ShareDesign, type ShareLayout } from "@legymdary/shared";
import { useRef } from "react";
import { PanResponder, View, type GestureResponderEvent } from "react-native";

type Props = {
  layout: ShareLayout;
  design: ShareDesign;
  /** Points on the screen per pixel of the finished image. */
  k: number;
  picked: string | null;
  /** The background photo can be moved now. */
  background: boolean;
  onPick: (id: string | null) => void;
  onPlace: (id: string, to: Place) => void;
  onBackground: (to: Pick<ShareDesign, "zoom" | "panX" | "panY">) => void;
  onSwipe: (by: 1 | -1) => void;
  /** True while a finger is on something: the designs stay still. */
  onHold: (on: boolean) => void;
};

/** Handles over your images and texts. Drag to move, pull a corner or pinch to resize, turn two fingers to tilt. */
export function StickerLayer(props: Props) {
  const { layout, design, k, picked, onPick, onPlace } = props;
  const live = useRef(props);
  live.current = props;
  const pan = useRef<ReturnType<typeof PanResponder.create> | null>(null);
  if (!pan.current) {
    // Where the picture is on the screen. A second finger may land beside it, so all fingers are measured from here.
    let left = 0;
    let top = 0;
    const g = stickerGesture(() => ({ ...live.current, scale: 1 / live.current.k }), {
      pick: (id) => live.current.onPick(id),
      item: (id, to) => live.current.onPlace(id, to),
      background: (to) => live.current.onBackground(to),
      swipe: (by) => live.current.onSwipe(by),
    });
    const points = (e: GestureResponderEvent) =>
      [...e.nativeEvent.touches].sort((a, b) => Number(a.identifier) - Number(b.identifier)).map((f) => ({ x: (f.pageX - left) / live.current.k, y: (f.pageY - top) / live.current.k }));
    const end = () => {
      g.down([]);
      live.current.onHold(false);
    };
    pan.current = PanResponder.create({
      onStartShouldSetPanResponder: (e) => {
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        left = pageX - locationX;
        top = pageY - locationY;
        return g.wants({ x: locationX / live.current.k, y: locationY / live.current.k });
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => live.current.onHold(true),
      onPanResponderStart: (e) => g.down(points(e)),
      onPanResponderMove: (e) => g.move(points(e)),
      onPanResponderEnd: (e) => g.down(points(e)),
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }
  return (
    <>
      {layout.boxes.map((b) => {
        const n = design.images.findIndex((x) => x.id === b.id);
        const item = n >= 0 ? design.images[n] : design.texts.find((x) => x.id === b.id);
        if (!item) return null;
        const on = picked === b.id;
        return (
          <View
            key={b.id}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={"text" in item ? `Edit text: ${item.text}` : `Edit image ${n + 1}`}
            accessibilityHint="Swipe up or down to resize"
            accessibilityActions={[{ name: "increment" }, { name: "decrement" }, { name: "activate" }]}
            onAccessibilityAction={({ nativeEvent: { actionName } }) => (actionName === "activate" ? onPick(b.id) : onPlace(b.id, { size: actionName === "increment" ? item.size * 1.1 : item.size / 1.1 }))}
            style={{ position: "absolute", left: b.x * k, top: b.y * k, width: b.w * k, height: b.h * k, borderWidth: on ? 2 : 0, borderColor: "#ffffff", transform: b.tilt ? [{ rotate: `${b.tilt}deg` }] : undefined }}
          >
            {on
              ? [
                  { left: -10, top: -10 },
                  { right: -10, top: -10 },
                  { left: -10, bottom: -10 },
                  { right: -10, bottom: -10 },
                ].map((at, i) => <View key={i} style={{ position: "absolute", width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: "rgba(0,0,0,0.4)", backgroundColor: "#ffffff", ...at }} />)
              : null}
          </View>
        );
      })}
      {/* On top, so every touch is measured from the same corner. */}
      <View {...pan.current.panHandlers} accessible={false} importantForAccessibility="no" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} />
    </>
  );
}
