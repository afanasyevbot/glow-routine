export const CATEGORIES = {
  cleanser: { icon: "🫧", bg: "bg-cat-cleanser", label: "Cleanser" },
  toner: { icon: "💧", bg: "bg-cat-toner", label: "Toner" },
  serum: { icon: "✨", bg: "bg-cat-serum", label: "Serum" },
  treatment: { icon: "🌿", bg: "bg-cat-treatment", label: "Treatment" },
  moisturizer: { icon: "🧴", bg: "bg-cat-moisturizer", label: "Moisturizer" },
  spf: { icon: "☀️", bg: "bg-cat-spf", label: "SPF" },
  vitamin: { icon: "💊", bg: "bg-cat-vitamin", label: "Supplement" },
  other: { icon: "➕", bg: "bg-cat-other", label: "Other" },
} as const;

export type Category = keyof typeof CATEGORIES;

export const TABS = {
  am: { label: "AM Skin", icon: "🌅", doneMsg: "AM routine complete! You're glowing ☀️" },
  "supp-am": { label: "AM Supps", icon: "💊", doneMsg: "AM supplements done! 💊" },
  "supp-pm": { label: "PM Supps", icon: "💊", doneMsg: "PM supplements done! Sleep well 🌙" },
  pm: { label: "PM Skin", icon: "🌙", doneMsg: "PM routine complete! Rest & restore 🌙" },
} as const;

export type Tab = keyof typeof TABS;
export const TAB_KEYS = Object.keys(TABS) as Tab[];

export const SKIN_TYPES = ["oily", "dry", "combination", "sensitive", "normal"] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

export const SKIN_CONCERNS = [
  "acne", "hyperpigmentation", "dryness", "oiliness", "redness",
  "fine-lines", "dark-circles", "texture", "sensitivity", "scarring",
] as const;

export const AFFIRMATIONS = [
  { icon: "🌸", text: "You are absolutely gorgeous, inside and out." },
  { icon: "✨", text: "You are glowing — your skin and your energy." },
  { icon: "💜", text: "You are doing all the right things. Keep going." },
  { icon: "🌿", text: "Every step of your routine is an act of self-love." },
  { icon: "💫", text: "Your consistency is your superpower." },
  { icon: "🌺", text: "You deserve to feel as beautiful as you are." },
  { icon: "🪷", text: "Taking care of yourself is never selfish — it's essential." },
  { icon: "☀️", text: "You show up for yourself every single day. That matters." },
  { icon: "🌙", text: "Rest, restore, glow. You've got this." },
  { icon: "💖", text: "Your skin is healing and thriving because of you." },
  { icon: "🦋", text: "Progress over perfection — you are exactly where you need to be." },
  { icon: "🌻", text: "You are radiant. Don't let anyone dim your light." },
  { icon: "💎", text: "The effort you put into yourself always comes back to you." },
  { icon: "🌈", text: "Good things are coming — your glow-up is already in progress." },
  { icon: "🕊️", text: "You are worthy of every beautiful thing you are working toward." },
  { icon: "🍃", text: "Your body is doing incredible things. Trust the process." },
  { icon: "⭐", text: "You are the main character of your own story. Act like it." },
  { icon: "🌷", text: "Showing up for your routine is showing up for yourself." },
  { icon: "💝", text: "You are loved, you are enough, you are more than enough." },
  { icon: "🔮", text: "Your future self is so proud of what you're doing right now." },
];
