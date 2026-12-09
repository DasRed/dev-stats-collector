// npm start provides the version of the package.json, which semantic-release sets on every release
const version = process.env.npm_package_version ?? '0.0.0';

export default version;
