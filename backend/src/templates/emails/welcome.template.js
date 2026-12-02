import { BRAND } from "../../config/brand.js";
import { emailLayout, heading, paragraph, checklist, button, emailText, escapeHtml } from "./layout.js";

export const welcomeEmailHtml = ({ name, ctaUrl }) =>
    emailLayout({
        title: `Welcome to ${BRAND.name}`,
        body: [
            heading(`Welcome, ${escapeHtml(name)}! 🍌`),
            paragraph(`Thanks for joining <strong>${BRAND.name}</strong>. Your account is ready.`),
            paragraph("Here's what you can do:"),
            checklist([
                "Solve banana math puzzles and build your score",
                "Challenge a friend in a Versus tug of war",
                "Climb the leaderboard",
            ]),
            button(ctaUrl, "Start Playing"),
        ].join(""),
        footer: paragraph(`Have fun!<br/><strong style="color:${BRAND.colors.ink};">The ${BRAND.name} Team</strong>`, { small: true }),
    });

export const welcomeEmailText = ({ name, ctaUrl }) =>
    emailText(
        `Welcome to ${BRAND.name}, ${name}!`,
        `Your account is ready. Start playing: ${ctaUrl}`,
    );
