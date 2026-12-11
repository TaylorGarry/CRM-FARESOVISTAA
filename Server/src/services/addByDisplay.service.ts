import { User } from '../models/Auth/User.model';
import type { Request } from 'express';
import type { Model } from 'mongoose';

/** Format audit creator values consistently, including legacy ID-only records. */
export const formatAddedBy = async <T>(
  records: T[],
  field = 'add_by',
): Promise<T[]> => {
  const rows = records.map((record) => {
    const value = typeof (record as any).toObject === 'function'
      ? (record as any).toObject()
      : record;
    return { ...value } as T;
  });
  const rawValues = Array.from(new Set(rows
    .map(row => String((row as any)[field] ?? '').trim())
    .filter(Boolean)));
  if (!rawValues.length) return rows;

  const ids = rawValues.filter(value => /^\d+$/.test(value)).map(Number);
  const users = await User.find({
    $or: [
      ...(ids.length ? [{ user_id: { $in: ids } }] : []),
      { user_login: { $in: rawValues } },
      { user_name: { $in: rawValues } },
    ],
  }).select('user_id user_login user_name').lean();
  const byId = new Map(users.map(user => [String(user.user_id), user]));
  const byLogin = new Map(users.map(user => [user.user_login.toLowerCase(), user]));
  const byName = new Map(users.map(user => [user.user_name.toLowerCase(), user]));

  return rows.map(row => {
    const raw = String((row as any)[field] ?? '').trim();
    if (!raw) return row;
    const loginFromLegacyDisplay = raw.match(/\(([^()]+)\)\s*$/)?.[1]?.trim();
    if (loginFromLegacyDisplay) {
      (row as any)[field] = loginFromLegacyDisplay;
      return row;
    }
    const user = byId.get(raw) || byLogin.get(raw.toLowerCase()) || byName.get(raw.toLowerCase());
    if (user) (row as any)[field] = user.user_login;
    return row;
  });
};

export const findPagedRecords = async (
  model: Model<any>,
  request: Request,
  filter: Record<string, unknown>,
  sort: Record<string, 1 | -1>,
  populate?: { path: string; select?: string },
) => {
  const requestedPage = request.query.page !== undefined;
  const page = Math.max(1, Number(request.query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(request.query.limit) || 10));
  let query = model.find(filter).sort(sort);
  if (populate) query = query.populate(populate.path, populate.select);
  if (requestedPage) query = query.skip((page - 1) * limit).limit(limit);
  const [records, total] = await Promise.all([query, model.countDocuments(filter)]);
  return {
    data: await formatAddedBy(records),
    ...(requestedPage ? { total, page, limit } : {}),
  };
};
