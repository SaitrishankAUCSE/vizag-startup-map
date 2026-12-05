import { NextRequest, NextResponse } from 'next/server';
import { getActiveJobs, createJob, toggleJobStatus, deleteJob } from '@/lib/firebase/service';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { canPostJobDuringProbation } from '@/lib/verification/earlyStage';
import type { Listing } from '@/types';
import { z } from 'zod';

const createJobSchema = z.object({
  listingId: z.string().min(1, 'Listing ID is required'),
  title: z.string().min(2, 'Job title must be at least 2 characters'),
  location: z.string().min(2, 'Location is required'),
  applyUrl: z.string().url('A valid URL is required'),
});

export async function GET() {
  try {
    const jobs = await getActiveJobs();
    return NextResponse.json({ jobs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch jobs';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createJobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { listingId, title, location, applyUrl } = parsed.data;

    // Enforce 3-job limit during 30-day early-stage probation
    const db = getAdminFirestore();
    if (db) {
      const listingSnap = await db.collection('listings').doc(listingId).get();
      if (listingSnap.exists) {
        const listing = listingSnap.data() as Listing;
        const activeJobsSnap = await db
          .collection('jobs')
          .where('listing_id', '==', listingId)
          .where('is_active', '==', true)
          .get();
        const probationCheck = canPostJobDuringProbation(listing, activeJobsSnap.size);
        if (!probationCheck.allowed) {
          return NextResponse.json(
            {
              error:
                probationCheck.reason ||
                'Early-stage listings in their 30-day probation period can have at most 3 active jobs.',
            },
            { status: 400 }
          );
        }
      }
    }

    const result = await createJob(listingId, title, location, applyUrl);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, job: result.job }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to post job';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { jobId, isActive, action } = body;

    if (!jobId) {
      return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
    }

    if (action === 'renew') {
      const { renewJob } = await import('@/lib/firebase/service');
      const ok = await renewJob(jobId);
      return NextResponse.json({ success: ok, message: 'Job renewed for another 30 days!' });
    }

    if (typeof isActive !== 'boolean') {
      return NextResponse.json({ error: 'isActive boolean or action="renew" required' }, { status: 400 });
    }

    const ok = await toggleJobStatus(jobId, isActive);
    return NextResponse.json({ success: ok });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update job';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json({ error: 'jobId parameter required' }, { status: 400 });
    }

    const ok = await deleteJob(jobId);
    return NextResponse.json({ success: ok });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete job';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
