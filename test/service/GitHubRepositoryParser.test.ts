import {describe, expect, it} from 'vitest';
import GitHubRepositoryParser from '@/service/GitHubRepositoryParser';

describe('GitHubRepositoryParser', () => {
    it.each([
        ['git+https://github.com/DasRed/esbuild-plugin-copy.git', 'DasRed/esbuild-plugin-copy'],
        ['https://github.com/DasRed/js-bbcode-parser', 'DasRed/js-bbcode-parser'],
        ['git@github.com:DasRed/komoot-client.git', 'DasRed/komoot-client'],
        ['github:DasRed/backrest-mcp', 'DasRed/backrest-mcp'],
        ['DasRed/hetzner-mcp', 'DasRed/hetzner-mcp'],
        ['https://github.com/DasRed/js-bbcode-parser/tree/main/packages/x', 'DasRed/js-bbcode-parser'],
    ])('parses %s', (value, expected) => {
        expect(GitHubRepositoryParser.parse(value)).toBe(expected);
    });

    it('reads the url of an object', () => {
        expect(GitHubRepositoryParser.parse({type: 'git', url: 'git+https://github.com/DasRed/discord-mcp.git'} as {url: string})).toBe('DasRed/discord-mcp');
    });

    it('returns null outside of GitHub', () => {
        expect(GitHubRepositoryParser.parse('https://gitlab.com/someone/project.git')).toBeNull();
        expect(GitHubRepositoryParser.parse(undefined)).toBeNull();
        expect(GitHubRepositoryParser.parse('')).toBeNull();
    });
});
