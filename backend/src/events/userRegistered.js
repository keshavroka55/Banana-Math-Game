import { getRabbitChannel, QUEUE_NAME } from "../config/rabbitmq.js";

export const publishUserRegisteredEvent = async (user) => {
    const event = {
        event: "USER_REGISTERED",
        data: {
            userId: user.id,
            name: user.name,
            email: user.email,
        },
        createdAt: new Date().toISOString(),
    };

    try {
        const channel = getRabbitChannel();
        const ok = channel.sendToQueue(QUEUE_NAME, Buffer.from(JSON.stringify(event)), { persistent: true });
        console.log("[publish] sendToQueue returned:", ok, "queue:", QUEUE_NAME);

        console.log("USER_REGISTERED event published:", event);
        return true;
    } catch (error) {
        console.error(
            `Could not publish USER_REGISTERED for ${user.email}. User was still created:`,
            error.message
        );
        return false;
    }
};
