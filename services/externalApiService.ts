
import { Opportunity, OpportunityType } from '../types';

const FINDWORK_API_KEY = "ba4dff57f98a2fd439c695cc5b49b8edb687be53";

/**
 * Fetches from Findwork API
 */
export async function fetchFindworkJobs(searchQuery: string = 'internship'): Promise<Opportunity[]> {
  try {
    const url = `https://findwork.dev/api/jobs/?search=${encodeURIComponent(searchQuery)}&token=${FINDWORK_API_KEY}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    const data = await response.json();
    
    return (data.results || []).map((job: any) => ({
      id: `find-${job.id}`,
      title: job.role || 'Untitled Role',
      organization: job.company_name || 'Unknown',
      type: (job.role || '').toLowerCase().includes('intern') ? OpportunityType.INTERNSHIP : OpportunityType.JOB,
      summary: job.text || 'No description provided.',
      eligibility: `Based in: ${job.location || 'Remote'}`,
      deadline: job.date_posted ? `Posted: ${new Date(job.date_posted).toLocaleDateString()}` : 'Active',
      link: job.url?.startsWith('http') ? job.url : `https://findwork.dev${job.url}`,
      location: job.location || 'Remote',
      tags: [job.employment_type, 'Findwork'].filter(Boolean),
      isScouted: true,
      sourceUrl: job.url,
      sourceTitle: 'Findwork API'
    }));
  } catch (error: any) {
    if (error instanceof TypeError) throw new Error("CORS_BLOCK");
    return [];
  }
}

/**
 * Fetches from Remotive API (Public API)
 */
export async function fetchRemotiveJobs(searchQuery: string = ''): Promise<Opportunity[]> {
  try {
    const url = `https://remotive.com/api/remote-jobs?limit=30${searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) throw new Error(`Remotive API Error: ${response.status}`);
    const data = await response.json();
    
    return (data.jobs || []).map((job: any) => {
      let type = OpportunityType.JOB;
      if (job.job_type?.includes('internship')) type = OpportunityType.INTERNSHIP;
      
      const postDate = job.publication_date ? new Date(job.publication_date).toLocaleDateString() : 'Recent';

      return {
        id: `rem-${job.id}`,
        title: job.title,
        organization: job.company_name,
        type: type,
        summary: job.description, 
        eligibility: `Requirements: ${job.candidate_required_location || "Worldwide Access"}`,
        deadline: `Posted: ${postDate}`,
        link: job.url,
        location: job.candidate_required_location || 'Remote',
        tags: [job.category, 'Remotive', job.job_type].filter(Boolean),
        isScouted: true,
        sourceUrl: job.url,
        sourceTitle: 'Remotive.com'
      };
    });
  } catch (error: any) {
    if (error instanceof TypeError) throw new Error("CORS_BLOCK");
    return [];
  }
}
