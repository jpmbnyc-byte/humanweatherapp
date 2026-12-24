import { createFileRoute } from '@tanstack/react-router';
import { latestPressEssay } from '@/lib/pressEssay.server';

export const Route = createFileRoute('/api/essay/latest')({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          { essay: await latestPressEssay() },
          { headers: { 'cache-control': 'public, max-age=600' } },
        ),
    },
  },
});
