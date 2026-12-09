export default class GitHubRepositoryParser {
    /**
     * "owner/repo" from the repository field of a package.json: "git+https://github.com/o/r.git", "github:o/r",
     * "o/r" or {url}. Null for repositories outside of GitHub.
     */
    static parse(repository: string | {url?: string} | undefined): string | null {
        const value = typeof repository === 'string' ? repository : repository?.url;
        if (value === undefined || value === '') {
            return null;
        }

        const shortcut = /^(?:github:)?([\w.-]+)\/([\w.-]+?)(?:\.git)?$/.exec(value);
        if (shortcut !== null) {
            return `${shortcut[1]}/${shortcut[2]}`;
        }

        const url = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?].*)?$/.exec(value);
        if (url !== null) {
            return `${url[1]}/${url[2]}`;
        }

        return null;
    }
}
