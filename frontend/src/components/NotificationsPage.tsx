import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../api/client';
import type { NotificationPage } from '../types/api';
import { formatDateTime } from '../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from './StatusBadge';

export const NotificationsPage: React.FC = () => {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get<NotificationPage>('/notifications?page=0&size=50')).data,
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-badge'] });
    },
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="subtitle">Booking, schedule, leave, and payment updates</p>
        </div>
        {data && <span className="badge badge-lavender">{data.unreadCount} unread</span>}
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.items.length === 0 && (
        <EmptyState title="No notifications yet" description="Updates for your appointments and requests will appear here." />
      )}
      {data && data.items.length > 0 && (
        <div className="stack">
          {data.items.map((n) => (
            <div
              key={n.id}
              className={`card ${n.readAt ? '' : 'card-ice'}`}
              style={{ padding: 16 }}
            >
              <div className="row-between">
                <div className="stack" style={{ gap: 6 }}>
                  <div className="row">
                    <StatusBadge status={n.type} />
                    {!n.readAt && <span className="badge badge-warning">NEW</span>}
                    <span className="small muted">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p>{n.message}</p>
                </div>
                {!n.readAt && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={markRead.isPending}
                    onClick={() => markRead.mutate(n.id)}
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
