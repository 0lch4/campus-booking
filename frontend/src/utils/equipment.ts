import type { EquipmentCategory } from "../api/types.ts";
import type { IconName } from "../components/Icon.tsx";

export const CATEGORIES: {
  value: EquipmentCategory;
  label: string;
  icon: IconName;
}[] = [
  { value: "laptop", label: "Laptops", icon: "laptop" },
  { value: "projector", label: "Projectors", icon: "projector" },
  { value: "camera", label: "Cameras", icon: "camera" },
  { value: "audio", label: "Audio", icon: "mic" },
  { value: "vr", label: "VR", icon: "vr" },
  { value: "3d_printer", label: "3D printers", icon: "printer" },
  { value: "electronics", label: "Electronics", icon: "cpu" },
  { value: "measurement", label: "Measurement", icon: "gauge" },
  { value: "other", label: "Other", icon: "box" },
];

export function category(value: EquipmentCategory) {
  return CATEGORIES.find((item) => item.value === value) ?? CATEGORIES[8];
}
