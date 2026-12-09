/** Compact workflow run as it is kept in the store. */
export default interface GitHubRunModelInterface {
    actor: string | null;
    branch: string | null;
    commit: string | null;
    conclusion: string | null;
    createdAt: string;
    event: string;
    id: number;
    repository: string;
    runNumber: number;
    startedAt: string | null;
    status: string | null;
    title: string;
    updatedAt: string;
    url: string;
    workflow: string;
}
