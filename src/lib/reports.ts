import type { Report, ReportStatus } from '../data/types';
import { authErrorCode } from './authErrors';
import { rowToReport, type DbReportRow } from './rows';
import { supabase } from './supabase';

/** Files a report. Returns null on success or an error code ('already_reported' when this user reported the post before). */
export async function submitReport(promptId: string, reporterId: string, reason: string, details: string): Promise<string | null> {
  if (!supabase) return 'disabled';
  const { error } = await supabase
    .from('reports')
    .insert({ prompt_id: promptId, reporter_id: reporterId, reason, details });
  if (!error) return null;
  if (error.code === '23505') return 'already_reported';
  return authErrorCode(error);
}

/** Admin only (RLS returns just the caller's own reports to everyone else). */
export async function loadReports(): Promise<{ reports: Report[] } | { error: string }> {
  if (!supabase) return { error: 'disabled' };
  const { data, error } = await supabase
    .from('reports')
    .select('id, prompt_id, reason, details, status, created_at, profiles!reports_reporter_id_fkey(username)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return { error: authErrorCode(error) };
  return { reports: (data ?? []).map((r: DbReportRow) => rowToReport(r)) };
}

export async function setReportStatus(id: string, status: ReportStatus): Promise<string | null> {
  if (!supabase) return 'disabled';
  const { data, error } = await supabase.from('reports').update({ status }).eq('id', id).select('id');
  if (error) return authErrorCode(error);
  return data && data.length > 0 ? null : 'forbidden';
}
