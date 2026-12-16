import type { CSSProperties, ReactNode } from "react";

export type AnimationName =
  | "heroArcs"
  | "heroEllipse"
  | "house"
  | "online"
  | "planOutline"
  | "planLiving"
  | "planGarage"
  | "planHall"
  | "planEntry"
  | "planCameraCone"
  | "planGarageCone"
  | "planCamera"
  | "planGarageSensor"
  | "planDoorSensor"
  | "planControl"
  | "planControlLight"
  | "planKeypad"
  | "planKeypadSignal"
  | "roomLiving"
  | "roomBedroom"
  | "roomKitchen"
  | "roomGarage"
  | "roomEntry"
  | "eventDoor"
  | "eventLiving"
  | "eventCentral"
  | "eventStatus"
  | "ticker"
  | "monitorAlert"
  | "monitorStepOne"
  | "monitorTextOne"
  | "monitorStepTwo"
  | "monitorTextTwo"
  | "monitorStepThree"
  | "monitorTextThree"
  | "monitorStepFour"
  | "monitorTextFour"
  | "rating"
  | "starOne"
  | "starTwo"
  | "starThree"
  | "starFour"
  | "starFive"
  | "reasonOne"
  | "reasonTwo"
  | "reasonThree"
  | "reasonFour"
  | "reviewOne"
  | "reviewTwo"
  | "reviewThree"
  | "briefOne"
  | "briefTwo"
  | "briefThree"
  | "productFloat"
  | "productFloatReverse"
  | "closingArcs"
  | "whatsapp";

export function Animated({
  animation,
  as: Element = "div",
  children,
  className,
  style,
}: {
  animation: AnimationName;
  as?: "div" | "span";
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Element className={className} style={style} data-animation={animation}>
      {children}
    </Element>
  );
}
