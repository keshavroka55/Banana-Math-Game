
import bcrypt from "bcryptjs";
import prisma from "../src/prisma.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

const fail = (message) => {
    console.error(`❌ ${message}`);
    process.exit(1);
};

async function main() {
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        fail("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
    }
    if (ADMIN_PASSWORD.length < 8) {
        fail("ADMIN_PASSWORD must be at least 8 characters.");
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing?.role === "admin") {
        console.log(`✅ ${email} is already an admin. Nothing to do.`);
        return;
    }

    if (existing) {
        // The account exists as a player: promote it and keep its current password.
        await prisma.user.update({ where: { id: existing.id }, data: { role: "admin" } });
        console.log(`✅ Existing user ${email} was promoted to admin.`);
        return;
    }

    const hashed = await bcrypt.hash(ADMIN_PASSWORD, 10); // same cost as auth.service.js
    await prisma.user.create({
        data: {
            name: ADMIN_NAME?.trim() || "Admin",
            email,
            password: hashed,
            role: "admin",
            emailVerified: true,
        },
    });
    console.log(`✅ Admin ${email} created. Remove ADMIN_PASSWORD from .env now.`);
}

main()
    .catch((error) => fail(`Could not create the admin: ${error.message}`))
    .finally(async () => {
        await prisma.$disconnect();
        process.exit(process.exitCode ?? 0); 
    });