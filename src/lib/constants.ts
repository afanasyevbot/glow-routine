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
  "supp-am": { label: "AM Vitamins", icon: "💊", doneMsg: "AM vitamins done! 💊" },
  "supp-pm": { label: "PM Vitamins", icon: "💊", doneMsg: "PM vitamins done! Sleep well 🌙" },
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

export const MORNING_AFFIRMATIONS = [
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

export const EVENING_VERSES = [
  { icon: "📖", text: "\"I can do all things through Christ who strengthens me.\" — Philippians 4:13" },
  { icon: "🙏", text: "\"She is clothed with strength and dignity; she can laugh at the days to come.\" — Proverbs 31:25" },
  { icon: "✝️", text: "\"The Lord your God is with you, the Mighty Warrior who saves.\" — Zephaniah 3:17" },
  { icon: "🌟", text: "\"You are altogether beautiful, my darling; there is no flaw in you.\" — Song of Solomon 4:7" },
  { icon: "💛", text: "\"For you created my inmost being; you knit me together in my mother's womb. I praise you because I am fearfully and wonderfully made.\" — Psalm 139:13-14" },
  { icon: "🌄", text: "\"The Lord bless you and keep you; the Lord make his face shine on you and be gracious to you.\" — Numbers 6:24-25" },
  { icon: "🕊️", text: "\"Cast all your anxiety on him because he cares for you.\" — 1 Peter 5:7" },
  { icon: "🌿", text: "\"Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.\" — Joshua 1:9" },
  { icon: "💜", text: "\"Trust in the Lord with all your heart and lean not on your own understanding.\" — Proverbs 3:5" },
  { icon: "✨", text: "\"Your beauty should not come from outward adornment... Rather, it should be that of your inner self, the unfading beauty of a gentle and quiet spirit.\" — 1 Peter 3:3-4" },
  { icon: "🙌", text: "\"Thank you for making me so wonderfully complex! Your workmanship is marvelous—how well I know it.\" — Psalms 139:14 NLT" },
];

// Kept for any existing imports — combines both pools in original order
export const AFFIRMATIONS = [...MORNING_AFFIRMATIONS, ...EVENING_VERSES];
