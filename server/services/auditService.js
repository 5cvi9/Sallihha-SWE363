import AuditLog from "../models/AuditLog.js";

export function sanitizeAuditLog(log) {
  return {
    id: log._id.toString(),
    actorId: log.actorId.toString(),
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId.toString(),
    at: log.at,
  };
}

export async function createAuditLog({
  actorId,
  action,
  targetType,
  targetId,
  session = null,
}) {
  const [log] = await AuditLog.create(
    [
      {
        actorId,
        action,
        targetType,
        targetId,
        at: new Date(),
      },
    ],
    session ? { session } : {}
  );

  return sanitizeAuditLog(log);
}

export async function getAuditLogs() {
  const logs = await AuditLog.find({})
    .sort({ at: -1 })
    .limit(200)
    .lean();

  return logs.map(sanitizeAuditLog);
}
