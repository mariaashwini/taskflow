import { Layout, Typography } from 'antd';
import { Outlet } from 'react-router';

/** Layout shell: the header, with the current page underneath. */
function App() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header>
        <Typography.Title level={3} style={{ color: '#fff', margin: '14px 0' }}>
          TaskFlow
        </Typography.Title>
      </Layout.Header>
      <Layout.Content style={{ padding: 24 }}>
        <Outlet />
      </Layout.Content>
    </Layout>
  );
}

export default App;
