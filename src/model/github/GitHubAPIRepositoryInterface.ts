export default interface GitHubAPIRepositoryInterface {
    archived: boolean;
    fork: boolean;
    full_name: string;
    html_url: string;
    name: string;
    owner: {login: string};
    private: boolean;
    pushed_at: string | null;
}
