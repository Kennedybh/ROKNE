import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import crashAlertRouter from "./crash-alert";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/users", usersRouter);
router.use(crashAlertRouter);

export default router;
