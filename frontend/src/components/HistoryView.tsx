import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  Search,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Eye,
  FileSpreadsheet,
} from 'lucide-react';

import type { RecognitionListItem, RecognitionResult } from '../types';
import { api } from '../services/api';
import {
  GlowBorderCard,
  CursorCard,
  Button,
  Badge,
  Input,
  StatsCounter,
} from './ui';

interface HistoryViewProps {
  onInspectRecognition: (rec: RecognitionResult) => void;
  isAdmin: boolean;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  onInspectRecognition,
  isAdmin,
}) => {
  const [items, setItems] = useState<RecognitionListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getRecognitions(page, 15, statusFilter, searchTerm);
      setItems(res.data);
      if (res.meta) {
        setTotalPages(res.meta.total_pages || 1);
        setTotalCount(res.meta.total || 0);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchTerm]);

  useEffect(() => {
    let active = true;
    api.getRecognitions(page, 15, statusFilter, searchTerm)
      .then((res) => {
        if (!active) return;
        setItems(res.data);
        if (res.meta) {
          setTotalPages(res.meta.total_pages || 1);
          setTotalCount(res.meta.total || 0);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch history:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, statusFilter, searchTerm]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  const handleInspect = async (id: string) => {
    try {
      setLoading(true);
      const full = await api.getRecognition(id);
      onInspectRecognition(full);
    } catch (e: any) {
      alert(e.message || 'Failed to fetch details');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this recognition record?')) return;
    try {
      await api.deleteRecognition(id);
      fetchHistory();
    } catch (e: any) {
      alert(e.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <GlowBorderCard glowColor="teal">
        <div className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="accent" dot>
                AUDIT LOG ARCHIVE
              </Badge>
              <span className="text-xs font-mono text-zinc-400 inline-flex items-center gap-1">
                <StatsCounter value={totalCount} duration={0.8} /> Total Records
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-teal-400" />
              <span>Historical Vehicle Ingestion Logs</span>
            </h1>
            <p className="text-xs text-zinc-400 mt-1 max-w-xl leading-relaxed">
              Persistent audit records of vehicle recognition events with filter queries, spreadsheet CSV exports, and 19-stage pipeline forensics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={api.getCsvExportUrl(statusFilter, searchTerm)}
              download
              className="inline-flex"
            >
              <Button variant="secondary" size="sm" icon={<FileSpreadsheet className="w-3.5 h-3.5 text-teal-400" />}>
                Export CSV
              </Button>
            </a>
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchHistory}
              disabled={loading}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>
      </GlowBorderCard>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-zinc-900/60 border border-white/[0.08] backdrop-blur-md">
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by license plate or state..."
            icon={<Search className="w-4 h-4" />}
          />
        </form>

        <div className="flex items-center gap-1.5 p-1 bg-zinc-950/80 rounded-xl border border-white/[0.06] overflow-x-auto">
          {['ALL', 'SUCCESS', 'LOW_CONFIDENCE', 'INVALID_FORMAT', 'OCR_FAILED', 'NO_PLATE'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {st === 'ALL' ? 'All Status' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900/60 backdrop-blur-md shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/[0.08] bg-zinc-950/70 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <th className="py-4 px-6">Plate Number</th>
                <th className="py-4 px-6">State / RTO</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Confidence</th>
                <th className="py-4 px-6">Latency</th>
                <th className="py-4 px-6">Timestamp</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-zinc-400 text-xs">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-teal-400" />
                      <span>Loading historical audit logs...</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-zinc-400 text-xs">
                    No recognition logs found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="py-4 px-6">
                      <CursorCard
                        content={
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-1.5">
                              <span className="font-mono font-bold text-white text-sm tracking-wider">{item.plate_text_normalized || 'UNKNOWN'}</span>
                              <Badge
                                variant={
                                  item.processing_status === 'SUCCESS'
                                    ? 'success'
                                    : item.processing_status === 'LOW_CONFIDENCE'
                                    ? 'warning'
                                    : 'error'
                                }
                              >
                                {item.processing_status}
                              </Badge>
                            </div>
                            {item.state_name && (
                              <div className="text-zinc-400 flex items-center justify-between">
                                <span>Jurisdiction:</span>
                                <span className="text-teal-300 font-medium">{item.state_name}</span>
                              </div>
                            )}
                            <div className="text-zinc-400 flex items-center justify-between">
                              <span>OCR Confidence:</span>
                              <span className="text-white font-mono font-bold">{Math.round((item.overall_confidence || 0) * 100)}%</span>
                            </div>
                            <div className="text-zinc-400 flex items-center justify-between">
                              <span>Latency:</span>
                              <span className="text-zinc-300 font-mono">{item.processing_duration_ms || 120} ms</span>
                            </div>
                          </div>
                        }
                      >
                        <span className="font-mono font-bold text-sm tracking-wider text-white bg-zinc-950 px-3 py-1.5 rounded-lg border border-white/[0.12] inline-block shadow-sm cursor-pointer hover:border-teal-500/50 hover:bg-zinc-900 transition-all">
                          {item.plate_text_normalized || 'UNKNOWN'}
                        </span>
                      </CursorCard>
                    </td>

                    <td className="py-4 px-6 text-xs font-medium text-zinc-300">
                      {item.state_name ? (
                        <span className="text-zinc-200 font-medium">{item.state_name}</span>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      <Badge
                        variant={
                          item.processing_status === 'SUCCESS'
                            ? 'success'
                            : item.processing_status === 'LOW_CONFIDENCE'
                            ? 'warning'
                            : 'error'
                        }
                        dot
                      >
                        {item.processing_status}
                      </Badge>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full bg-teal-400 rounded-full"
                            style={{ width: `${Math.round((item.overall_confidence || 0) * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-zinc-300 font-semibold">
                          {Math.round((item.overall_confidence || 0) * 100)}%
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6 font-mono text-xs text-zinc-400">
                      {item.processing_duration_ms || 120} ms
                    </td>


                    <td className="py-4 px-6 text-xs text-zinc-400">
                      {new Date(item.created_at).toLocaleString()}
                    </td>

                    <td className="py-4 px-6 text-right space-x-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleInspect(item.id)}
                        icon={<Eye className="w-3.5 h-3.5 text-teal-400" />}
                      >
                        Inspect
                      </Button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.08] bg-zinc-950/60 text-xs text-zinc-400">
          <span>
            Showing Page <strong className="text-white">{page}</strong> of <strong className="text-white">{totalPages}</strong> ({totalCount} total)
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              icon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
            >
              Next
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryView;
