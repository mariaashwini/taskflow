import { Alert, Spin } from 'antd';
import { useGetHealthQuery } from '../../api/baseApi.ts';

/**
 * Placeholder page (replaced in M2): a technical check that the frontend,
 * the /api proxy, the backend and the database are connected.
 */
export function StatusPage() {
  const { data, error, isLoading } = useGetHealthQuery();

  if (isLoading) {
    return <Spin description="Checking API…" />;
  }
  if (data?.status === 'ok') {
    return <Alert type="success" title="API reachable" />;
  }
  // The backend answers 503 when it runs but cannot reach the database.
  if (error && 'status' in error && error.status === 503) {
    return (
      <Alert type="warning" title="API reachable, but the database is down" />
    );
  }
  return <Alert type="error" title="API not reachable" />;
}
