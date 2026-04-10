import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { TestRun } from '../../types';
import { Clock } from 'lucide-react';

export function RunLatest() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ['runs-latest'],
    queryFn: () => api.runs.list(1),
  });

  const latestRun = (data?.runs?.[0] as TestRun) || null;

  useEffect(() => {
    if (latestRun) {
      navigate(`/runs/${latestRun.id}`, { replace: true });
    }
  }, [latestRun, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-600" />
      </div>
    );
  }

  if (!latestRun) {
    return (
      <div className="text-center py-20">
        <Clock className="mx-auto h-12 w-12 text-gray-300" />
        <h2 className="mt-4 text-lg font-semibold text-gray-900">No test runs yet</h2>
        <p className="mt-1 text-sm text-gray-500">Run tests from the Test Runner to see results here.</p>
        <Link to="/runner" className="mt-4 inline-block text-sm text-brand-600 hover:underline">
          Go to Test Runner
        </Link>
      </div>
    );
  }

  return null;
}
