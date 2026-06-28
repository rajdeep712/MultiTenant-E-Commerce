// bullBoard.ts

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";

import { documentVerificationQueue } from "./src/queues/documentVerification.queue.js";

const serverAdapter = new ExpressAdapter();

serverAdapter.setBasePath("/admin/queues");

createBullBoard({
    queues: [
        new BullMQAdapter(documentVerificationQueue),
    ],
    serverAdapter,
});

export { serverAdapter };