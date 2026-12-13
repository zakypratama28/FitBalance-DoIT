import type {
  ActivityLevel,
  BmiCategory,
  Goal,
  Sex,
} from "@/lib/engine";

export const SEX_LABELS: Record<Sex, string> = {
  male: "Laki-laki",
  female: "Perempuan",
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Jarang bergerak",
  light: "Aktivitas ringan",
  moderate: "Aktivitas sedang",
  active: "Aktif",
  very_active: "Sangat aktif",
};

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Turun pelan-pelan",
  maintain: "Jaga berat badan",
};

export const BMI_CATEGORY_LABELS: Record<BmiCategory, string> = {
  underweight: "Berat badan kurang",
  normal: "Normal",
  overweight: "Berat badan lebih",
  obese_1: "Obesitas I",
  obese_2: "Obesitas II",
};
