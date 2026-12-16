import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { DashboardView } from '@/components/DashboardView';
import { api } from '@/services/api';
import type { RecognitionResult } from '@/types';
import { Eye } from 'lucide-react';

export function DashboardPage() {
  const navigate = useNavigate();
  const [recentLogs, setRecentLogs] = useState<RecognitionResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.getHistory(1, 6)
      .then((res) => {
        if (active && res && res.items) {
          setRecentLogs(res.items);
        }
      })
      .catch((e) => {
        console.error('Failed to load recent activity:', e);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const columns = [
    {
      header: 'Plate Number',
      accessor: (row: RecognitionResult) => (
        <span className="font-mono font-bold text-white bg-zinc-800/80 px-2.5 py-1 rounded-lg border border-white/[0.08]">
          {row.plate_number || 'UNKNOWN'}
        </span>
      ),
    },
    {
      header: 'Confidence',
      accessor: (row: RecognitionResult) => {
        const conf = Math.round((row.confidence || 0) * 100);
        let variant: 'success' | 'warning' | 'error' = 'success';
        if (conf < 60) variant = 'error';
        else if (conf < 80) variant = 'warning';
        return <Badge variant={variant}>{conf}%</Badge>;
      },
    },
    {
      header: 'Source Mode',
      accessor: (row: RecognitionResult) => (
        <span className="capitalize text-xs text-zinc-400 font-medium">{row.source_type || 'image'}</span>
      ),
    },
    {
      header: 'Inference Latency',
      accessor: (row: RecognitionResult) => (
        <span className="font-mono text-xs text-teal-400 font-semibold">{Math.round(row.processing_time_ms || 0)} ms</span>
      ),
    },
    {
      header: 'Detected At',
      accessor: (row: RecognitionResult) => (
        <span className="text-xs text-zinc-400">
          {row.created_at ? new Date(row.created_at).toLocaleTimeString() : 'Just now'}
        </span>
      ),
    },
    {
      header: 'Action',
      accessor: (row: RecognitionResult) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            sessionStorage.setItem('current_recognition', JSON.stringify(row));
            navigate('/pipeline-visualizer');
          }}
          icon={<Eye className="w-3.5 h-3.5 text-teal-400" />}
        >
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6 sm:p-8 lg:p-12 max-w-7xl mx-auto space-y-10 lg:space-y-12 animate-fade-in">
      {/* Vengeance Telemetry & Performance Dashboard */}
      <DashboardView
        onNavigateScanner={() => navigate('/recognize')}
        onNavigateHistory={() => navigate('/history')}
      />

      {/* Recent Detections Vengeance Table Card */}
      <SpotlightCard className="p-8 sm:p-10 space-y-6 rounded-2xl shadow-2xl bg-gradient-to-b from-zinc-900/80 via-zinc-900/60 to-zinc-950/90 border border-white/[0.09]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="accent">LIVE AUDIT</Badge>
              <span className="text-xs text-zinc-400 font-mono">Recent Pipeline Logs</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">Recent Vehicle Plate Detections</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Real-time audit log of plates identified across image, live camera, and surveillance streams.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/history')}>
            View All History Logs
          </Button>
        </div>

        <Table
          columns={columns}
          data={recentLogs}
          keyExtractor={(r) => r.id}
          onRowClick={(r) => {
            sessionStorage.setItem('current_recognition', JSON.stringify(r));
            navigate('/pipeline-visualizer');
          }}
          emptyMessage="No vehicle plates detected yet. Run your first recognition to populate real-time activity."
          loading={loading}
        />
      </SpotlightCard>
    </div>
  );
}

export default DashboardPage;
