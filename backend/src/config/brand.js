import { config } from "./config.js";

// One place for every repeated email value. 
export const BRAND = {
    name: "Banana Math Game",
    emoji: "🍌",
    clientUrl: config.CLIENT_URL || "http://localhost:3000",
    from: config.EMAIL_FROM,
    resetExpiry: "1 hour",     // keep in sync with auth.service.js (3600000 ms)
    verifyExpiry: "24 hours",
    colors: {
        primary: "#f5b800",    // banana yellow (buttons, header)
        primaryDark: "#d99a00",
        onPrimary: "#1f2933",  // dark text that stays readable on yellow
        ink: "#1f2933",        // headings
        text: "#4a4a4a",       // body text
        muted: "#888888",      // small print
        bg: "#f6f7f9",         // page background
        card: "#ffffff",
        footerBg: "#fafafa",
    },
};
