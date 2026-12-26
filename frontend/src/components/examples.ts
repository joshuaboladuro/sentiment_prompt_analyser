import type { Beside } from "@/analysis/beside";

/** Two sentences that pull in opposite directions, so one tap shows every part of a result. */
export const MIXED_EXAMPLE = "Delivery was a week late. The jacket itself is lovely though.";

export interface Example {
  name: string;
  text: string;
}

/** One message for each kind of reading, named by what it shows. */
export const EXAMPLES: Example[] = [
  { name: "Happy", text: "Honestly, the food was incredible." },
  { name: "Angry", text: "The update broke everything again and support never replied." },
  { name: "Plain", text: "The meeting has moved to 3pm on Thursday." },
  { name: "Understated", text: "Not bad at all, I would actually go back." },
  { name: "Sarcastic", text: "Great. Another delay. Just what I needed today." },
  { name: "Mixed", text: MIXED_EXAMPLE },
];

/** The same feedback written bluntly and kindly, for trying the compare view. */
export const EXAMPLE_PAIR = {
  first: "This draft is not good enough. Rewrite it.",
  second: "This draft is a good start. A rewrite of the opening would make it even better.",
};

/** Made up customer messages for trying search without a file to hand. */
export const EXAMPLE_MESSAGES = [
  "My parcel was meant to arrive on Monday and it still has not turned up.",
  "The courier left the box in the rain and everything inside is soaked.",
  "Checkout keeps failing when I try to pay with my card.",
  "I was charged twice for the same order and need one payment refunded.",
  "The app crashes every time I open the settings page.",
  "Since the last update the app takes ages to load.",
  "Your support team sorted my problem in five minutes, thank you.",
  "Lovely quality, it looks even better than the photos.",
  "The jacket is too small, how do I swap it for a larger size?",
  "Can I change the delivery address after placing an order?",
  "The price went up a week after I subscribed, which feels unfair.",
  "I have been waiting on hold for forty minutes and nobody has answered.",
];

/** Descriptions to search for that share few or no words with the messages they should find. */
export const EXAMPLE_SEARCHES: Example[] = [
  { name: "Late", text: "late delivery" },
  { name: "Billing", text: "billing problem" },
  { name: "Bugs", text: "the software is buggy" },
  { name: "Happy", text: "happy customer" },
];

/** Made up reviews for trying batch mode. Several share a subject so themes have something to find. */
export const EXAMPLE_REVIEWS = [
  ...EXAMPLE_MESSAGES,
  "Delivery took nearly three weeks and nobody told me why.",
  "The parcel arrived a day early, which was a nice surprise.",
  "Tracking said delivered but there was nothing on the doorstep.",
  "I asked for a refund ten days ago and the money has still not come back.",
  "The refund landed in my account the next morning, brilliant.",
  "Why was I billed for a subscription I cancelled last month?",
  "The app froze halfway through my order and I lost the basket.",
  "Love the new design of the app, it is so much easier to find things.",
  "The app logs me out every time I close it.",
  "Thank you to Sam on the help desk, who could not have been kinder.",
  "Support replied within the hour and fixed it first time.",
  "The trainers fit perfectly and feel great to run in.",
  "The shoes came up a full size too big, so they are going back.",
  "Good fabric, but the sleeves are far too long for a medium.",
  "It is fine. Does what it says and nothing more.",
  "The colour is nothing like the picture on the website.",
  "Beautifully packaged, it felt like opening a present.",
  "The box was crushed and the mug inside was in pieces.",
];

const FIRST_EXAMPLE_DAY = Date.UTC(2026, 9, 5);
const MS_IN_DAY = 86_400_000;

/** A made up day for each example review, busiest in the first of six weeks, so there is a trend to chart. */
const EXAMPLE_REVIEW_DAYS = EXAMPLE_REVIEWS.map((_, position) =>
  new Date(FIRST_EXAMPLE_DAY + Math.floor(position ** 2 / 21) * MS_IN_DAY)
    .toISOString()
    .slice(0, 10),
);

/** Which made up team each example review is for, so there is a column to split them by. */
const EXAMPLE_REVIEW_TEAMS = [
  "Delivery",
  "Delivery",
  "Payments",
  "Payments",
  "App",
  "App",
  "Support",
  "Products",
  "Products",
  "Delivery",
  "Payments",
  "Support",
  "Delivery",
  "Delivery",
  "Delivery",
  "Payments",
  "Payments",
  "Payments",
  "App",
  "App",
  "App",
  "Support",
  "Support",
  "Products",
  "Products",
  "Products",
  "Products",
  "Products",
  "Products",
  "Delivery",
];

export const EXAMPLE_REVIEWS_BESIDE: Beside = {
  days: EXAMPLE_REVIEW_DAYS,
  columns: [{ column: "team", values: EXAMPLE_REVIEW_TEAMS }],
};
