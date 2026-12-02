/** Ready-made class lists for madrasahs, so a new institute doesn't type each stage by hand. */
export interface ClassPreset {
  key: string;
  title: string;
  /** Institute types this list is offered to ("unified" sees all of them). */
  types: string[];
  classes: { name: string; nameBn: string }[];
}

export const CLASS_PRESETS: ClassPreset[] = [
  {
    key: "dars-e-nizami",
    title: "Dars-e-Nizami (Qawmi)",
    types: ["qawmi"],
    classes: [
      { name: "Ibtidaiyah", nameBn: "ইবতেদায়ী" },
      { name: "Mutawassitah", nameBn: "মুতাওয়াসসিতাহ" },
      { name: "Sanawiyah Amma", nameBn: "সানাবিয়া আম্মাহ" },
      { name: "Sanawiyah Khassa", nameBn: "সানাবিয়া খাসসাহ" },
      { name: "Fazilat", nameBn: "ফযীলত" },
      { name: "Takmil (Dawra-e-Hadith)", nameBn: "তাকমিল (দাওরায়ে হাদীস)" },
    ],
  },
  {
    key: "alia",
    title: "Dakhil and Alim (Alia)",
    types: ["alia"],
    classes: [
      { name: "Class 6", nameBn: "ষষ্ঠ শ্রেণি" },
      { name: "Class 7", nameBn: "সপ্তম শ্রেণি" },
      { name: "Class 8", nameBn: "অষ্টম শ্রেণি" },
      { name: "Dakhil 9th", nameBn: "নবম শ্রেণি (দাখিল)" },
      { name: "Dakhil 10th", nameBn: "দশম শ্রেণি (দাখিল)" },
      { name: "Alim 1st Year", nameBn: "আলিম ১ম বর্ষ" },
      { name: "Alim 2nd Year", nameBn: "আলিম ২য় বর্ষ" },
    ],
  },
  {
    key: "hifz",
    title: "Noorani, Nazira and Hifz",
    types: ["hifz", "qawmi"],
    classes: [
      { name: "Noorani", nameBn: "নূরানী" },
      { name: "Nazira", nameBn: "নাজেরা" },
      { name: "Hifz", nameBn: "হিফজ" },
    ],
  },
];

export const presetsFor = (type: string) => CLASS_PRESETS.filter((p) => type === "unified" || p.types.includes(type));
