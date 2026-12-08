import { createBrowserRouter } from 'react-router';
import { StatusPage } from '../features/status/StatusPage.tsx';
import App from './App.tsx';

/** The route list. One placeholder route now; feature pages arrive from M2. */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: App,
    children: [{ index: true, Component: StatusPage }],
  },
]);
