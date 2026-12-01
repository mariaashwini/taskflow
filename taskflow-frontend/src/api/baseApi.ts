import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_PREFIX, type HealthResponse } from '@taskflow/shared';

/**
 * The one RTK Query API for the whole app. Features add their endpoints with
 * `baseApi.injectEndpoints`, so there is one cache and, later, one place for
 * the CSRF header and 401 handling.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: API_PREFIX }),
  endpoints: (build) => ({
    getHealth: build.query<HealthResponse, void>({
      query: () => '/health',
    }),
  }),
});

export const { useGetHealthQuery } = baseApi;
