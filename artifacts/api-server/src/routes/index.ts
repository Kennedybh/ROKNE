import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import crashAlertRouter from "./crash-alert";
import bystanderRouter from "./bystander";
import systemLogsRouter from "./system-logs";
import { chatRouter } from "./chat";
import adminRouter from "./admin";
import broadcastRouter from "./broadcast";
import confidentialRouter from "./confidential";
import scanImagesRouter from "./scan-images";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use("/users", usersRouter);
router.use(crashAlertRouter);
router.use(bystanderRouter);
router.use(systemLogsRouter);
router.use(chatRouter);
router.use(adminRouter);
router.use(broadcastRouter);
router.use(confidentialRouter);
router.use(scanImagesRouter);

export default router;
