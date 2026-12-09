export default class Concurrency {
    /** Like Promise.all over `items`, but with at most `limit` calls of `handler` at the same time. */
    static async map<TItem, TResult>(items: TItem[], limit: number, handler: (item: TItem) => Promise<TResult>): Promise<TResult[]> {
        const results: TResult[] = new Array(items.length);
        let next                 = 0;

        const worker = async (): Promise<void> => {
            while (next < items.length) {
                const index    = next++;
                results[index] = await handler(items[index] as TItem);
            }
        };

        await Promise.all(Array.from({length: Math.min(limit, items.length)}, () => worker()));

        return results;
    }
}
