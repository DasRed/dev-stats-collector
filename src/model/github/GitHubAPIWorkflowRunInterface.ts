export default interface GitHubAPIWorkflowRunInterface {
    actor: {login: string} | null;
    conclusion: string | null;
    created_at: string;
    display_title: string;
    event: string;
    head_branch: string | null;
    head_commit: {message: string} | null;
    html_url: string;
    id: number;
    name: string | null;
    path: string;
    repository: {full_name: string; name: string};
    run_attempt: number;
    run_number: number;
    run_started_at: string | null;
    status: string | null;
    updated_at: string;
}
