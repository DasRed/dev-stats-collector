export default class SecretDecoder {
    /**
     * Multi-line secrets (PEM keys, JSON key files) are passed base64 encoded through the environment.
     * A value that already starts with the expected marker is taken as it is.
     */
    static decode(value: string, plainPrefix: string): string {
        if (value === '' || value.startsWith(plainPrefix)) {
            return value;
        }

        return Buffer.from(value, 'base64').toString('utf8');
    }
}
