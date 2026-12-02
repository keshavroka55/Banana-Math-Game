import amqp from "amqplib";
import "dotenv/config";
import { sendWelcomeEmail } from "./src/services/email/welcomeEmail.js";
import {
    QUEUE_NAME,
    DEAD_QUEUE_NAME,
    MAX_ATTEMPTS,
    RETRY_DELAY_MS,
    RECONNECT_BASE_MS,
} from "./src/config/rabbitmq.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


console.log("EMAIL_HOST:", process.env.EMAIL_HOST);
console.log("EMAIL_PORT:", process.env.EMAIL_PORT);
console.log("EMAIL_SECURE:", process.env.EMAIL_SECURE);


const handleFailure = async (channel, message, error) => {
    const headers = message.properties.headers ?? {};
    const attemptsDone = (headers["x-retries"] ?? 0) + 1;

    if (attemptsDone >= MAX_ATTEMPTS) {
        console.error(`Giving up after ${attemptsDone} attempts. Moving to "${DEAD_QUEUE_NAME}".`);
        channel.sendToQueue(DEAD_QUEUE_NAME, message.content, {
            persistent: true,
            headers: { ...headers, "x-retries": attemptsDone, "x-last-error": String(error.message) },
        });
    } else {
        console.warn(`Attempt ${attemptsDone} failed (${error.message}). Retrying...`);
        await sleep(RETRY_DELAY_MS * attemptsDone);
        channel.sendToQueue(QUEUE_NAME, message.content, {
            persistent: true,
            headers: { ...headers, "x-retries": attemptsDone },
        });
    }

    channel.ack(message);
};

const handleMessage = (channel) => async (message) => {
    if (!message) return; // RabbitMQ cancelled this consumer

    console.log("[worker] GOT MESSAGE:", message.content.toString(), "redelivered:", message.fields.redelivered);

    try {
        const event = JSON.parse(message.content.toString());
        console.log("Received event:", event.event);

        await sendWelcomeEmail(event.data);

        channel.ack(message); // only acknowledge once the email was really sent
        console.log(`Welcome email sent to ${event.data.email}`);
    } catch (error) {
        await handleFailure(channel, message, error);
    }
};

const startWorker = async () => {
    let connection;

    try {
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        const channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME, { durable: true });
        await channel.assertQueue(DEAD_QUEUE_NAME, { durable: true });
        channel.prefetch(5);

        // If RabbitMQ goes away, start again instead of staying dead.
        connection.on("error", (err) => console.error("RabbitMQ connection error:", err.message));
        connection.on("close", () => {
            console.warn("Connection closed. Reconnecting...");
            setTimeout(startWorker, RECONNECT_BASE_MS);
        });

        const { consumerTag } = await channel.consume(QUEUE_NAME, handleMessage(channel));
        console.log("[worker] consuming", QUEUE_NAME, "as", consumerTag, "on", process.env.RABBITMQ_URL?.replace(/\/\/.*@/, "//***@"));

        console.log("RabbitMQ worker connected");
        console.log(`Waiting for messages from "${QUEUE_NAME}"`);
    } catch (error) {
        console.error("RabbitMQ worker failed to start:", error.message);
        connection?.close().catch(() => { });
        setTimeout(startWorker, RECONNECT_BASE_MS);
    }
};

startWorker();

