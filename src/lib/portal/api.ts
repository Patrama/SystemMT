import { portalConfig, type AttendanceType } from "@/config/portal";
import { asRecord, readMessage } from "@/lib/portal/messages";
import type { Coords, PortalUser, TaskRecord } from "@/lib/portal/types";
import { normalizeUser } from "@/lib/portal/user";

export type GatewayResult = {
  ok: boolean;
  status: number;
  data: unknown;
};

export async function postGateway(path: string, body: unknown, timeoutMs: number): Promise<GatewayResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${portalConfig.gatewayUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => null)) as unknown;
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === "AbortError";
    return {
      ok: false,
      status: 0,
      data: {
        message: aborted ? portalConfig.copy.timedOut : portalConfig.copy.connectionFailed,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function loginRequest(
  userId: string,
  pin: string,
): Promise<{ ok: true; user: PortalUser; token: string } | { ok: false; message: string }> {
  const result = await postGateway(
    portalConfig.routes.login,
    { action: portalConfig.actions.login, userId, pin },
    portalConfig.timeouts.login,
  );
  const data = asRecord(result.data);
  if (result.ok && data?.success === true) {
    const user = normalizeUser(data.user);
    if (!user) return { ok: false, message: portalConfig.copy.authIncomplete };
    const token = typeof data.token === "string" ? data.token : portalConfig.placeholderToken;
    return { ok: true, user, token };
  }
  return { ok: false, message: readMessage(result.data, portalConfig.copy.authFailed) };
}

export type SessionVerdict =
  | { kind: "in"; user: PortalUser | null }
  | { kind: "out" }
  | { kind: "unknown" };

export async function checkSession(userId: string): Promise<SessionVerdict> {
  const result = await postGateway(
    portalConfig.routes.session,
    { userId },
    portalConfig.timeouts.session,
  );
  const flag = asRecord(result.data)?.isLoggedIn;
  if (flag === true) return { kind: "in", user: normalizeUser(asRecord(result.data)?.user) };
  if (flag === false) return { kind: "out" };
  return { kind: "unknown" };
}

export async function logoutRequest(userId: string) {
  await postGateway(portalConfig.routes.logout, { userId }, portalConfig.timeouts.logout);
}

export async function fetchTasks(
  user: PortalUser,
): Promise<{ ok: true; tasks: TaskRecord[] } | { ok: false; message: string }> {
  const result = await postGateway(
    portalConfig.routes.tasks,
    { userName: user.name, userTeam: user.team },
    portalConfig.timeouts.tasks,
  );
  const data = asRecord(result.data);
  if (!result.ok || !data || !Array.isArray(data.tasks)) {
    return { ok: false, message: readMessage(result.data, portalConfig.copy.tasksFailed) };
  }
  const tasks = data.tasks.filter(
    (item): item is TaskRecord => Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
  return { ok: true, tasks };
}

export async function submitAttendance(input: {
  type: AttendanceType;
  userName: string;
  date: string;
  time: string;
  coordinates: Coords | null;
}): Promise<{ ok: boolean; message: string }> {
  const result = await postGateway(
    portalConfig.routes.absence,
    { action: portalConfig.actions.checkInOrOut, ...input },
    portalConfig.timeouts.attendance,
  );
  const data = asRecord(result.data);
  const ok = result.ok && data?.success === true;
  return {
    ok,
    message: readMessage(result.data, ok ? "Attendance recorded." : portalConfig.copy.attendanceFailed),
  };
}

export async function uploadProof(input: {
  userName: string;
  clientName: string;
  employeeNotes: string;
  fileData: string;
}): Promise<{ ok: boolean; message: string }> {
  const result = await postGateway(
    portalConfig.routes.upload,
    { action: portalConfig.actions.uploadProof, ...input },
    portalConfig.timeouts.upload,
  );
  const success = asRecord(result.data)?.success;
  const ok = result.ok && success !== false;
  return {
    ok,
    message: readMessage(result.data, ok ? portalConfig.copy.uploadOk : portalConfig.copy.uploadFailed),
  };
}
