import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import crashAlertRouter from "./crash-alert";
import bystanderRouter from "./bystander";
import systemLogsRouter from "./system-logs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use("/users", usersRouter);
router.use(crashAlertRouter);
router.use(bystanderRouter);
router.use(systemLogsRouter);

export default router;
