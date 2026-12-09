import {describe, expect, it} from 'vitest';
import ListParser from '@/service/ListParser';

describe('ListParser', () => {
    it('splits by comma and newline and drops empty entries', () => {
        expect(ListParser.parse(' a, b ,\nc,, ')).toEqual(['a', 'b', 'c']);
        expect(ListParser.parse('')).toEqual([]);
    });

    it('parses key value pairs', () => {
        const map = ListParser.parseMap('com.marco.starker.coocader=Coocader, com.marco.starker.colorpong = Color Pong, invalid');

        expect([...map]).toEqual([['com.marco.starker.coocader', 'Coocader'], ['com.marco.starker.colorpong', 'Color Pong']]);
    });
});
