import {defineConfig} from 'tsdown';

export default defineConfig({
    clean:          true,
    // every dependency is a devDependency and ends up in the bundle, the Docker image needs no npm install
    deps:           {onlyBundle: false},
    dts:            false,
    entry:          ['./src/index.ts'],
    fixedExtension: false,
    format:         'esm',
    outDir:         'dist',
    platform:       'node',
    sourcemap:      false,
    target:         'node26',
});
