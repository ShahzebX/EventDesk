import { parse } from "../utils/validate.js";
import { listAuditLogsQuerySchema } from "./audit.schema.js";
import * as auditService from "./audit.service.js";

export async function list(req, res) {
  const query = parse(listAuditLogsQuerySchema, req.query);
  res.json(await auditService.listAuditLogs(query));
}
